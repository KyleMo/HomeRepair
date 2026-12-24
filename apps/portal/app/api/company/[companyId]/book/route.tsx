import {
    MAX_REPAIRS_PER_BOOKING,
    buildStartTimes,
    resolveRepairDuration,
} from "@/lib/booking";
import { SLOT_UNAVAILABLE } from "@/lib/submitBooking";
import {
    type BookingConfirmation,
    apiBrandId,
    type FormState,
    formStateSchema,
    isValidEmail,
    isValidUsPhone,
} from "@/models/Form";
import { MAX_ID_LENGTH } from "@/models/Session";
import { prisma } from "@homerepair/data";
import { buildAvailabilityForDay, dayjs } from "@homerepair/utility";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

const bookRequestSchema = formStateSchema.extend({
    // Booking-attempt token from localStorage. Optional: the booking must not
    // depend on analytics having worked.
    sessionId: z.string().min(1).max(MAX_ID_LENGTH).nullish(),
});

/** Thrown for anything the client should hear about; mapped to a response. */
class BookingError extends Error {
    constructor(
        public status: number,
        message: string,
        public code?: string,
    ) {
        super(message);
    }
}

/**
 * The client validates all of this per step, but the request is public and
 * unauthenticated, so the server can't trust any of it.
 */
const validateForm = (form: FormState): string | null => {
    const { fullName, phone, email, address } = form.customerDetail;

    if (form.repairs.length === 0) return "At least one repair is required";
    if (form.repairs.length > MAX_REPAIRS_PER_BOOKING)
        return "Too many repairs";
    if (!form.selectedStartTime) return "A start time is required";
    if (!dayjs(form.selectedStartTime).isValid())
        return "Start time is not a valid date";
    if (!form.arrivalConsent) return "Arrival window must be confirmed";
    if (fullName.trim() === "") return "Name is required";
    if (!isValidUsPhone(phone)) return "Phone number is invalid";
    if (email.trim() !== "" && !isValidEmail(email)) return "Email is invalid";
    if (address.street.trim() === "" || address.city.trim() === "")
        return "Address is incomplete";
    // ISO 3166-2 subdivision, e.g. "CA" — the column is VARCHAR(3).
    if (!/^[A-Za-z]{2,3}$/.test(address.state.trim()))
        return "Address state is invalid";
    if (!/^\d{5}(-\d{4})?$/.test(address.zipcode.trim()))
        return "Address zipcode is invalid";
    return null;
};

/** "(310) 555-0142" / "13105550142" -> "+13105550142", as the seed stores it. */
const toE164 = (phone: string) =>
    `+1${phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")}`;

/** "Jane van Dyke" -> { first: "Jane", last: "van Dyke" }. last may be "". */
const splitName = (fullName: string) => {
    const [first = "", ...rest] = fullName.trim().split(/\s+/);
    return { first, last: rest.join(" ") };
};

export const POST = async (
    _request: NextRequest,
    { params }: { params: Promise<{ companyId: string }> },
) => {
    try {
        const { companyId } = await params;
        const { sessionId, ...form } = bookRequestSchema.parse(
            await _request.json(),
        );

        if (!companyId)
            return NextResponse.json(
                { error: "Company ID is required" },
                { status: 400 },
            );

        const invalid = validateForm(form);
        if (invalid)
            return NextResponse.json({ error: invalid }, { status: 400 });

        const company = await prisma.company.findUnique({
            where: { id: companyId },
            select: {
                timezone: true,
                booking_setting: {
                    select: {
                        allowed_jobs_per_window: true,
                        days_of_the_week: true,
                    },
                },
                company_services: {
                    where: { enabled: true },
                    select: {
                        id: true,
                        appliance_type_id: true,
                        duration_overrides: {
                            select: {
                                duration_minutes: true,
                                brand_id: true,
                                symptom_id: true,
                            },
                        },
                        appliance_type: {
                            select: { default_job_duration_minutes: true },
                        },
                    },
                },
            },
        });

        if (!company || !company.booking_setting)
            return NextResponse.json({ error: "Not found" }, { status: 404 });

        // --- Repairs: check every id belongs to this company, then price the
        // visit's length on the server rather than trusting the quote.
        const brandIds = [
            ...new Set(form.repairs.flatMap((r) => apiBrandId(r) ?? [])),
        ];
        const symptomIds = [
            ...new Set(form.repairs.flatMap((r) => r.symptoms)),
        ];

        const [brands, symptoms] = await Promise.all([
            prisma.brand.findMany({
                where: {
                    id: { in: brandIds },
                    OR: [{ company_id: null }, { company_id: companyId }],
                },
                select: { id: true },
            }),
            // Same visibility rules the symptoms settings route serves from.
            prisma.symptom.findMany({
                where: {
                    id: { in: symptomIds },
                    OR: [{ company_id: null }, { company_id: companyId }],
                    symptom_rules: {
                        none: { company_id: companyId, rule: "Disabled" },
                    },
                },
                select: { id: true, appliance_type_id: true, brand_id: true },
            }),
        ]);
        const validBrandIds = new Set(brands.map((b) => b.id));

        const repairs = form.repairs.map((repair) => {
            const service = company.company_services.find(
                (cs) => cs.id === repair.companyServiceId,
            );
            if (!service)
                throw new BookingError(
                    400,
                    `Service ${repair.companyServiceId} is not offered`,
                );

            const brandId = apiBrandId(repair);
            if (brandId && !validBrandIds.has(brandId))
                throw new BookingError(400, `Brand ${brandId} is not valid`);

            const repairSymptomIds = [...new Set(repair.symptoms)];
            for (const symptomId of repairSymptomIds) {
                const symptom = symptoms.find((s) => s.id === symptomId);
                if (
                    !symptom ||
                    symptom.appliance_type_id !== service.appliance_type_id ||
                    (symptom.brand_id !== null && symptom.brand_id !== brandId)
                )
                    throw new BookingError(
                        400,
                        `Symptom ${symptomId} is not valid for this repair`,
                    );
            }

            return {
                companyServiceId: service.id,
                brandId,
                symptomIds: repairSymptomIds,
                durationMinutes: resolveRepairDuration(
                    service.appliance_type.default_job_duration_minutes,
                    service.duration_overrides,
                    brandId,
                    repairSymptomIds,
                ),
            };
        });

        // One visit, so durations add up — same as the availability quote.
        const totalMinutes = repairs.reduce(
            (sum, r) => sum + r.durationMinutes,
            0,
        );

        const timezone = company.timezone;
        const now = dayjs();
        // validateForm guarantees it's present and parses.
        const start = dayjs(form.selectedStartTime!);
        const end = start.add(totalMinutes, "minute");

        if (!start.isAfter(now))
            throw new BookingError(
                409,
                "That time has already passed",
                SLOT_UNAVAILABLE,
            );

        // Rebuild the picker's view of that day: from now if it's today
        // (that's what the availability route was given), else midnight.
        const dayStart = start.tz(timezone).startOf("day");
        const dayEnd = dayStart.add(1, "day");
        const availabilityFrom = now.isAfter(dayStart)
            ? now.tz(timezone)
            : dayStart;

        const { first, last } = splitName(form.customerDetail.fullName);
        const phone = toE164(form.customerDetail.phone);
        const email = form.customerDetail.email.trim() || null;
        const address = {
            line1: form.customerDetail.address.street.trim(),
            city: form.customerDetail.address.city.trim(),
            state: form.customerDetail.address.state.trim().toUpperCase(),
            postal_code: form.customerDetail.address.zipcode.trim(),
        };
        const bookingSetting = company.booking_setting;

        const booking = await prisma.$transaction(async (tx) => {
            // Serialises bookings per company until commit. Without it two
            // customers can both see the last opening as free, and both
            // insert. Other companies' bookings aren't blocked.
            // $executeRaw, not $queryRaw: the lock returns `void`, which
            // $queryRaw can't deserialise.
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${companyId}::text))`;

            const sameDayBookings = await tx.companyBooking.findMany({
                where: {
                    company_id: companyId,
                    status: { not: "Cancelled" },
                    start_time: { lt: dayEnd.toDate() },
                    end_time: { gt: dayStart.toDate() },
                },
                select: { start_time: true, end_time: true },
            });

            const availability = buildAvailabilityForDay(
                availabilityFrom,
                company,
                bookingSetting.allowed_jobs_per_window,
                bookingSetting.days_of_the_week,
                sameDayBookings,
            );
            const startTimes = buildStartTimes(
                availability.openTimeWindows,
                totalMinutes,
                timezone,
            );

            if (!startTimes.some((t) => dayjs(t).isSame(start)))
                throw new BookingError(
                    409,
                    "That time is no longer available",
                    SLOT_UNAVAILABLE,
                );

            // Phone is the customer's identity within a company. Anyone can
            // type any number into a public form, so an existing customer's
            // name isn't overwritten; email is only filled in if missing.
            const customer = await tx.customer.upsert({
                where: { company_id_phone: { company_id: companyId, phone } },
                create: {
                    company_id: companyId,
                    phone,
                    first_name: first,
                    last_name: last,
                    email,
                },
                update: {},
                select: {
                    id: true,
                    email: true,
                    addresses: {
                        select: {
                            line1: true,
                            city: true,
                            state: true,
                            postal_code: true,
                        },
                    },
                },
            });

            if (email && !customer.email)
                await tx.customer.update({
                    where: { id: customer.id },
                    data: { email },
                });

            const same = (a: string, b: string) =>
                a.localeCompare(b, undefined, { sensitivity: "accent" }) === 0;
            const knownAddress = customer.addresses.some(
                (a) =>
                    same(a.line1, address.line1) &&
                    same(a.city, address.city) &&
                    same(a.state, address.state) &&
                    a.postal_code === address.postal_code,
            );
            if (!knownAddress)
                await tx.customerAddress.create({
                    data: {
                        customer_id: customer.id,
                        ...address,
                        is_primary: customer.addresses.length === 0,
                    },
                });

            return tx.companyBooking.create({
                data: {
                    company_id: companyId,
                    customer_id: customer.id,
                    start_time: start.toDate(),
                    end_time: end.toDate(),
                    booked_timezone: timezone,
                    // Snapshot, so later edits to the customer's saved
                    // addresses don't move a past visit.
                    ...address,
                    repairs: {
                        create: repairs.map((r) => ({
                            company_service_id: r.companyServiceId,
                            appliance_brand_id: r.brandId,
                            duration_minutes: r.durationMinutes,
                            symptoms: {
                                create: r.symptomIds.map((symptom_id) => ({
                                    symptom_id,
                                })),
                            },
                        })),
                    },
                },
                select: { id: true, start_time: true, end_time: true },
            });
        });

        // After commit, and outside the transaction: the funnel link is
        // analytics, and failing it must never undo a customer's booking.
        if (sessionId)
            await linkAttempt(sessionId, companyId, booking.id).catch(
                (error: unknown) =>
                    console.error("[POST book] attempt link failed", error),
            );

        const confirmation: BookingConfirmation = {
            id: booking.id,
            startTime: booking.start_time.toISOString(),
            endTime: booking.end_time.toISOString(),
            timezone,
        };
        return NextResponse.json(confirmation, { status: 201 });
    } catch (error) {
        if (error instanceof BookingError)
            return NextResponse.json(
                { error: error.message, code: error.code },
                { status: error.status },
            );
        // Bad input is the client's fault, not ours — answer 400, don't log.
        if (error instanceof z.ZodError)
            return NextResponse.json(
                { error: "Invalid request", issues: error.issues },
                { status: 400 },
            );
        // request.json() throws SyntaxError on a malformed body.
        if (error instanceof SyntaxError)
            return NextResponse.json(
                { error: "Request body must be valid JSON" },
                { status: 400 },
            );

        console.error("[POST book]", error);
        return NextResponse.json(
            { error: "Failed to create booking" },
            { status: 500 },
        );
    }
};

/**
 * Marks the session's booking attempt as converted. The attempt row may not
 * exist yet (the tracker's flush can lag), so it's upserted on the token, the
 * same way /api/session does.
 */
const linkAttempt = async (
    sessionToken: string,
    companyId: string,
    bookingId: string,
) => {
    const now = new Date();
    const attempt = await prisma.companyBookingAttempt.upsert({
        where: { session_token: sessionToken },
        create: {
            session_token: sessionToken,
            company_id: companyId,
            last_activity_at: now,
        },
        update: {},
        select: { id: true, company_id: true, company_booking_id: true },
    });

    // A token from another company, or a session that already booked once,
    // keeps its existing link (company_booking_id is one-to-one).
    if (attempt.company_id !== companyId || attempt.company_booking_id) return;

    await prisma.companyBookingAttempt.update({
        where: { id: attempt.id },
        data: {
            company_booking_id: bookingId,
            completed_at: now,
            last_activity_at: now,
        },
    });
};
