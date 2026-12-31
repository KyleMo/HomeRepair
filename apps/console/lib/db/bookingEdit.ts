import {
    SCHEDULE_WARNING,
    type BookingCreate,
    type BookingFields,
    type BookingPatch,
    type BulkBookingPatch,
} from "@/types/booking";
import { CompanyId } from "@/types/organization";
import { prisma } from "@firstfix/data";
import type { BookingStatus, Prisma } from "@firstfix/data/types";
import {
    SLOT_FREEING_STATUSES,
    bookingDateKey,
    formatBookingDate,
    formatClockTime,
    getDayOfWeekByInt,
    toE164,
} from "@firstfix/utility";
import { NextResponse } from "next/server";
import dayts, { zonedInstant } from "../dayjs";

type Tx = Prisma.TransactionClient;

/** Thrown inside the transaction so that nothing is half-saved. */
class BookingEditError extends Error {
    constructor(
        public status: number,
        message: string,
        public code?: string,
        public warnings?: string[],
    ) {
        super(message);
    }
}

export const bookingEditErrorResponse = (error: unknown, tag: string) => {
    if (error instanceof BookingEditError)
        return NextResponse.json(
            {
                error: error.message,
                code: error.code,
                warnings: error.warnings,
            },
            { status: error.status },
        );
    // request.json() throws SyntaxError on a malformed body.
    if (error instanceof SyntaxError)
        return NextResponse.json(
            { error: "Request body must be valid JSON" },
            { status: 400 },
        );

    console.error(tag, error);
    return NextResponse.json(
        { error: "Failed to save the booking" },
        { status: 500 },
    );
};

/** Still to be done, so it can be moved and is checked for clashes. */
const isActive = (status: BookingStatus) =>
    status === "Scheduled" || status === "InProgress";

/**
 * The same per-company lock the portal's book route takes. Without it a
 * customer could be given an opening while the shop is moving a job into it.
 */
const lockCompany = (tx: Tx, companyId: CompanyId) =>
    tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${companyId}::text))`;

/** A status together with the timestamps that have to agree with it. */
const statusData = (status: BookingStatus) => ({
    status,
    completed_at: status === "Completed" ? new Date() : null,
    cancelled_at: status === "Cancelled" ? new Date() : null,
});

type Placement = {
    id: string;
    /** Names the job in a warning. */
    customer: string;
    start: Date;
    end: Date;
};

/**
 * What the shop should know before putting these jobs at these times: outside
 * opening hours, or more jobs at once than the company takes. These are the
 * limits the portal enforces on customers; staff are only told about them.
 */
const findScheduleWarnings = async (
    tx: Tx,
    companyId: CompanyId,
    placements: Placement[],
): Promise<string[]> => {
    // Correcting the record of a past job can't clash with anything.
    const now = new Date();
    const upcoming = placements.filter((p) => p.end > now);
    if (upcoming.length === 0) return [];

    const company = await tx.company.findUniqueOrThrow({
        where: { id: companyId },
        select: {
            timezone: true,
            booking_setting: { include: { days_of_the_week: true } },
        },
    });
    const { timezone, booking_setting: setting } = company;
    if (!setting) return [];

    const others = await tx.companyBooking.findMany({
        where: {
            company_id: companyId,
            id: { notIn: placements.map((p) => p.id) },
            status: { notIn: SLOT_FREEING_STATUSES },
            start_time: {
                lt: new Date(Math.max(...upcoming.map((p) => +p.end))),
            },
            end_time: {
                gt: new Date(Math.min(...upcoming.map((p) => +p.start))),
            },
        },
        select: { start_time: true, end_time: true },
    });
    const jobs = [
        ...others.map((o) => ({ start: o.start_time, end: o.end_time })),
        ...upcoming,
    ];

    return upcoming.flatMap((placement) => {
        const { customer, start, end } = placement;
        const warnings: string[] = [];
        const date = bookingDateKey(start, timezone);
        const day = formatBookingDate(date);

        const weekday = getDayOfWeekByInt(dayts(start).tz(timezone).day());
        const hours = setting.days_of_the_week.find(
            (d) => d.week_day === weekday.label,
        );

        if (!hours?.is_open)
            warnings.push(`${customer}: you're closed on ${day}.`);
        else if (
            start < zonedInstant(date, hours.open_at, timezone) ||
            end > zonedInstant(date, hours.close_at, timezone)
        )
            warnings.push(
                `${customer}: outside your ${day} hours, ${formatClockTime(hours.open_at)} to ${formatClockTime(hours.close_at)}.`,
            );

        // The number of overlapping jobs only rises when one starts, so the
        // busiest moment is this job's start or another's start during it.
        const overlapping = jobs.filter((j) => j.start < end && j.end > start);
        const busiest = Math.max(
            ...overlapping.map((j) => {
                const at = j.start > start ? j.start : start;
                return overlapping.filter((o) => o.start <= at && o.end > at)
                    .length;
            }),
        );
        if (busiest > setting.allowed_jobs_per_window)
            warnings.push(
                `${customer}: makes ${busiest} jobs at once on ${day}. Your limit is ${setting.allowed_jobs_per_window}.`,
            );

        return warnings;
    });
};

/** Stops the save and hands the warnings back for the user to confirm. */
const assertNoWarnings = (warnings: string[]) => {
    if (warnings.length > 0)
        throw new BookingEditError(
            409,
            "Check this before saving",
            SCHEDULE_WARNING,
            warnings,
        );
};

const fullName = (customer: { first_name: string; last_name: string }) =>
    `${customer.first_name} ${customer.last_name}`.trim();

/** Every id in the patch has to be one this company can use. */
const assertRepairsValid = async (
    tx: Tx,
    companyId: CompanyId,
    existingIds: string[],
    repairs: BookingFields["repairs"],
) => {
    const keptIds = repairs.flatMap((r) => r.id ?? []);
    if (
        new Set(keptIds).size !== keptIds.length ||
        keptIds.some((id) => !existingIds.includes(id))
    )
        throw new BookingEditError(
            409,
            "The appliances on this booking have changed. Close it and try again.",
        );

    const brandIds = repairs.flatMap((r) => r.appliance_brand_id ?? []);
    const symptomIds = repairs.flatMap((r) => r.symptom_ids);
    const systemOrOwn = {
        OR: [{ company_id: null }, { company_id: companyId }],
    };

    const [services, brands, symptoms] = await Promise.all([
        tx.companyService.findMany({
            where: {
                company_id: companyId,
                id: { in: repairs.map((r) => r.company_service_id) },
            },
            select: { id: true, appliance_type_id: true },
        }),
        tx.brand.findMany({
            where: { id: { in: brandIds }, ...systemOrOwn },
            select: { id: true },
        }),
        tx.symptom.findMany({
            where: { id: { in: symptomIds }, ...systemOrOwn },
            select: { id: true, appliance_type_id: true, brand_id: true },
        }),
    ]);

    for (const repair of repairs) {
        const service = services.find(
            (s) => s.id === repair.company_service_id,
        );
        if (!service)
            throw new BookingEditError(400, "That appliance isn't available");

        const brandId = repair.appliance_brand_id;
        if (brandId && !brands.some((b) => b.id === brandId))
            throw new BookingEditError(400, "That brand isn't available");

        for (const symptomId of repair.symptom_ids) {
            const symptom = symptoms.find((s) => s.id === symptomId);
            if (
                !symptom ||
                symptom.appliance_type_id !== service.appliance_type_id ||
                (symptom.brand_id !== null && symptom.brand_id !== brandId)
            )
                throw new BookingEditError(
                    400,
                    "A symptom doesn't match its appliance or brand",
                );
        }
    }
};

/**
 * Updates repairs in place rather than recreating them, because the
 * customer's photos hang off the repair row and would go with it.
 */
const saveRepairs = async (
    tx: Tx,
    bookingId: string,
    repairs: BookingFields["repairs"],
) => {
    const removed = {
        company_booking_id: bookingId,
        id: { notIn: repairs.flatMap((r) => r.id ?? []) },
    };
    await tx.repairSymptom.deleteMany({ where: { booking_repair: removed } });
    await tx.bookingRepair.deleteMany({ where: removed });

    for (const { id, symptom_ids, ...fields } of repairs) {
        const symptoms = {
            create: [...new Set(symptom_ids)].map((symptom_id) => ({
                symptom_id,
            })),
        };

        if (id)
            await tx.bookingRepair.update({
                where: { id },
                data: { ...fields, symptoms: { deleteMany: {}, ...symptoms } },
            });
        else
            await tx.bookingRepair.create({
                data: { ...fields, company_booking_id: bookingId, symptoms },
            });
    }
};

const sameText = (a: string, b: string) =>
    a.trim().localeCompare(b.trim(), undefined, { sensitivity: "accent" }) ===
    0;

/**
 * Creates a booking taken by the shop, e.g. over the phone. Follows the
 * portal's book route, except that staff can confirm past a warning.
 * Throws BookingEditError.
 */
export const createBooking = async (
    companyId: CompanyId,
    { status, schedule, address, customer, repairs, ...input }: BookingCreate,
): Promise<{ id: string }> =>
    prisma.$transaction(async (tx) => {
        await lockCompany(tx, companyId);

        const { timezone } = await tx.company.findUniqueOrThrow({
            where: { id: companyId },
            select: { timezone: true },
        });
        await assertRepairsValid(tx, companyId, [], repairs);

        const start = zonedInstant(schedule.date, schedule.time, timezone);
        const minutes = repairs.reduce((sum, r) => sum + r.duration_minutes, 0);
        const end = new Date(+start + minutes * 60_000);

        // Phone is the customer's identity within a company, so a number
        // that's already known means this is that customer.
        const phone = toE164(customer.phone);
        const existing = await tx.customer.findUnique({
            where: { company_id_phone: { company_id: companyId, phone } },
            include: { addresses: true },
        });
        const nameMatches =
            !existing || sameText(fullName(existing), fullName(customer));

        if (!input.ignoreWarnings) {
            const warnings: string[] = [];
            if (existing && !nameMatches)
                warnings.push(
                    `That phone number belongs to ${fullName(existing)}. The booking will be saved under that name.`,
                );
            if (isActive(status)) {
                if (start < new Date())
                    warnings.push("That start time has already passed.");
                warnings.push(
                    ...(await findScheduleWarnings(tx, companyId, [
                        { id: "", customer: fullName(customer), start, end },
                    ])),
                );
            }
            assertNoWarnings(warnings);
        }

        const { id: customerId } =
            existing ??
            (await tx.customer.create({
                data: { ...customer, phone, company_id: companyId },
            }));
        // Someone else's name on the number means the email may be theirs too,
        // so it only fills a gap then.
        if (
            existing &&
            customer.email &&
            customer.email !== existing.email &&
            (nameMatches || !existing.email)
        )
            await tx.customer.update({
                where: { id: customerId },
                data: { email: customer.email },
            });

        const visitAddress = { ...address, line2: address.line2 || null };
        const addresses = existing?.addresses ?? [];
        const knownAddress = addresses.some(
            (a) =>
                sameText(a.line1, address.line1) &&
                sameText(a.line2 ?? "", address.line2 ?? "") &&
                sameText(a.city, address.city) &&
                sameText(a.state, address.state) &&
                a.postal_code === address.postal_code,
        );
        if (!knownAddress)
            await tx.customerAddress.create({
                data: {
                    ...visitAddress,
                    customer_id: customerId,
                    is_primary: addresses.length === 0,
                },
            });

        const booking = await tx.companyBooking.create({
            data: {
                ...visitAddress,
                ...statusData(status),
                company_id: companyId,
                customer_id: customerId,
                start_time: start,
                end_time: end,
                booked_timezone: timezone,
            },
            select: { id: true },
        });
        await saveRepairs(tx, booking.id, repairs);

        return booking;
    });

/** Applies a partial edit to one booking. Throws BookingEditError. */
export const updateBooking = async (
    companyId: CompanyId,
    bookingId: string,
    patch: BookingPatch,
): Promise<void> => {
    await prisma.$transaction(async (tx) => {
        await lockCompany(tx, companyId);

        const booking = await tx.companyBooking.findFirst({
            where: { id: bookingId, company_id: companyId },
            include: {
                customer: true,
                company: { select: { timezone: true } },
                repairs: { select: { id: true } },
            },
        });
        if (!booking) throw new BookingEditError(404, "Booking not found");

        const { schedule, repairs } = patch;
        const status = patch.status ?? booking.status;

        if (repairs)
            await assertRepairsValid(
                tx,
                companyId,
                booking.repairs.map((r) => r.id),
                repairs,
            );

        // One visit, so repair durations add up to its length, as when the
        // portal books it. Untouched repairs leave the length as it was.
        const start = schedule
            ? zonedInstant(
                  schedule.date,
                  schedule.time,
                  booking.company.timezone,
              )
            : booking.start_time;
        // A finished visit keeps its length whatever is corrected afterwards.
        const lengthMs =
            repairs && status !== "Completed"
                ? repairs.reduce((sum, r) => sum + r.duration_minutes, 0) *
                  60_000
                : +booking.end_time - +booking.start_time;
        const end = new Date(+start + lengthMs);

        if (status === "Completed" && +start !== +booking.start_time)
            throw new BookingEditError(
                409,
                "A finished job can't be moved. Change its status first.",
            );

        const moved =
            +start !== +booking.start_time || +end !== +booking.end_time;
        const reactivated = !isActive(booking.status) && isActive(status);

        if (!patch.ignoreWarnings && isActive(status) && (moved || reactivated))
            assertNoWarnings(
                await findScheduleWarnings(tx, companyId, [
                    {
                        id: booking.id,
                        customer: fullName(patch.customer ?? booking.customer),
                        start,
                        end,
                    },
                ]),
            );

        if (patch.customer) {
            const phone = toE164(patch.customer.phone);
            // Phone is the customer's identity within a company.
            const owner = await tx.customer.findUnique({
                where: { company_id_phone: { company_id: companyId, phone } },
            });
            if (owner && owner.id !== booking.customer_id)
                throw new BookingEditError(
                    409,
                    `That phone number already belongs to ${fullName(owner)}`,
                );
            await tx.customer.update({
                where: { id: booking.customer_id },
                data: { ...patch.customer, phone },
            });
        }

        if (repairs) await saveRepairs(tx, booking.id, repairs);

        await tx.companyBooking.update({
            where: { id: booking.id },
            data: {
                start_time: start,
                end_time: end,
                // Only on a real change, so re-saving a finished job doesn't
                // move the time it was finished.
                ...(status !== booking.status && statusData(status)),
                // The old coordinates belong to the old address.
                ...(patch.address && {
                    ...patch.address,
                    line2: patch.address.line2 || null,
                    latitude: null,
                    longitude: null,
                }),
            },
        });
    });
};

/**
 * Applies one change to many bookings, all or nothing. Bookings the change
 * doesn't apply to (already in that status, or finished jobs being moved) are
 * left alone and not counted.
 */
export const updateBookings = async (
    companyIds: CompanyId[],
    { ids, status, date, ignoreWarnings }: BulkBookingPatch,
): Promise<{ updated: number }> =>
    prisma.$transaction(
        async (tx) => {
            // Same order every time, so two bulk edits can't deadlock.
            for (const companyId of [...new Set(companyIds)].sort())
                await lockCompany(tx, companyId);

            const uniqueIds = [...new Set(ids)];
            const bookings = await tx.companyBooking.findMany({
                where: {
                    id: { in: uniqueIds },
                    company_id: { in: companyIds },
                },
                include: {
                    customer: true,
                    company: { select: { timezone: true } },
                },
            });
            if (bookings.length !== uniqueIds.length)
                throw new BookingEditError(
                    404,
                    "Some of these bookings no longer exist",
                );

            const changes = bookings
                .filter((b) =>
                    status ? b.status !== status : isActive(b.status),
                )
                .map((b) => {
                    if (!date)
                        return { b, start: b.start_time, end: b.end_time };
                    const { timezone } = b.company;
                    const time = dayts(b.start_time)
                        .tz(timezone)
                        .format("HH:mm");
                    const start = zonedInstant(date, time, timezone);
                    const lengthMs = +b.end_time - +b.start_time;
                    return { b, start, end: new Date(+start + lengthMs) };
                })
                .filter(({ b, start }) => status || +start !== +b.start_time);

            if (!ignoreWarnings) {
                // Moves always need checking; a status change only does when
                // it puts a finished or cancelled job back on the schedule.
                const placed = changes.filter(
                    ({ b }) =>
                        !status || (isActive(status) && !isActive(b.status)),
                );
                const warnings: string[] = [];
                for (const companyId of new Set(
                    placed.map(({ b }) => b.company_id),
                ))
                    warnings.push(
                        ...(await findScheduleWarnings(
                            tx,
                            companyId,
                            placed
                                .filter(({ b }) => b.company_id === companyId)
                                .map(({ b, start, end }) => ({
                                    id: b.id,
                                    customer: fullName(b.customer),
                                    start,
                                    end,
                                })),
                        )),
                    );
                assertNoWarnings(warnings);
            }

            if (status)
                await tx.companyBooking.updateMany({
                    where: { id: { in: changes.map(({ b }) => b.id) } },
                    data: statusData(status),
                });
            else
                for (const { b, start, end } of changes)
                    await tx.companyBooking.update({
                        where: { id: b.id },
                        data: { start_time: start, end_time: end },
                    });

            return { updated: changes.length };
        },
        // A full page of moves is one update each.
        { timeout: 20_000 },
    );
