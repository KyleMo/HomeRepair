import { buildStartTimes, resolveRepairDuration } from "@/lib/booking";
import { prisma } from "@firstfix/data";
import {
    buildAvailabilityForDay,
    dayjs,
    getDayOfWeekByInt,
    SLOT_FREEING_STATUSES,
} from "@firstfix/utility";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

const availabilityInputRequest = z.object({
    from: z.iso.datetime(),
    repairs: z.array(
        z.object({
            companyServiceId: z.string(),
            brandId: z.string().nullable(),
            // Every selected symptom: the slowest sets the visit length, and
            // the book route resolves duration the same way.
            symptomIds: z.array(z.string()),
        }),
    ),
    skipClosedDays: z.boolean(),
});

export const POST = async (
    _request: NextRequest,
    { params }: { params: Promise<{ companyId: string }> },
) => {
    try {
        const companyId = (await params).companyId;
        const { from, repairs, skipClosedDays } =
            availabilityInputRequest.parse(await _request.json());

        if (!companyId)
            return NextResponse.json(
                { error: "Company ID is required" },
                { status: 400 },
            );

        if (repairs.length === 0) {
            return NextResponse.json(
                { error: "At least one repair is required" },
                { status: 400 },
            );
        }

        // zod already guarantees a valid ISO instant.
        const fromDate = dayjs(from);

        const company = await prisma.company.findUnique({
            where: { id: companyId },
            select: {
                name: true,
                timezone: true,
                company_services: {
                    where: {
                        enabled: true,
                    },
                    select: {
                        id: true,
                        duration_overrides: true,
                        appliance_type: {
                            select: {
                                default_job_duration_minutes: true,
                            },
                        },
                    },
                },
                booking_setting: {
                    select: {
                        days_of_the_week: true,
                        allowed_jobs_per_window: true,
                    },
                },
                // all booking in timezone to consider
                bookings: {
                    where: {
                        AND: [
                            {
                                // Jobs that start after or end after from value
                                OR: [
                                    {
                                        start_time: {
                                            gte: fromDate.toISOString(),
                                        },
                                    },
                                    {
                                        end_time: {
                                            gte: fromDate.toISOString(),
                                        },
                                    },
                                ],
                                status: {
                                    notIn: SLOT_FREEING_STATUSES,
                                },
                            },
                        ],
                    },
                },
            },
        });

        if (!company || !company.booking_setting)
            return NextResponse.json({ error: "Not found" }, { status: 404 });

        const daySettings = company.booking_setting.days_of_the_week;
        // Company clock, so day-of-week and midnight are the company's.
        let localFrom = fromDate.tz(company.timezone);

        // First load only: move past closed days and days already past
        // closing time, up to two weeks out.
        if (skipClosedDays)
            for (let i = 0; i < 14; i++) {
                const setting = daySettings.find(
                    (dow) =>
                        dow.week_day ===
                        getDayOfWeekByInt(localFrom.day()).label,
                );
                const closeAt =
                    setting &&
                    dayjs.tz(
                        `${localFrom.format("YYYY-MM-DD")} ${setting.close_at}`,
                        company.timezone,
                    );

                if (setting?.is_open && closeAt && localFrom.isBefore(closeAt))
                    break;
                localFrom = localFrom.add(1, "day").startOf("day");
            }

        const availability = buildAvailabilityForDay(
            localFrom,
            company,
            company.booking_setting.allowed_jobs_per_window,
            daySettings,
            company.bookings,
        );

        // if no availability return nothing
        if (availability.openTimeWindows.length === 0)
            return NextResponse.json({
                date: availability.date,
                timezone: company.timezone,
                durationMinutes: 0,
                startTimes: [],
            });

        // Loop the requested repairs so two of the same
        // appliance count twice. One visit, so durations add up.
        let totalMinutes = 0;
        for (const repair of repairs) {
            const service = company.company_services.find(
                (cs) => cs.id === repair.companyServiceId,
            );
            if (!service)
                return NextResponse.json(
                    {
                        error: `Service ${repair.companyServiceId} is not offered`,
                    },
                    { status: 400 },
                );

            totalMinutes += resolveRepairDuration(
                service.appliance_type.default_job_duration_minutes,
                service.duration_overrides,
                repair.brandId,
                repair.symptomIds,
            );
        }

        const startTimes = buildStartTimes(
            availability.openTimeWindows,
            totalMinutes,
            company.timezone,
        );

        return NextResponse.json({
            date: availability.date,
            // so the client renders times as the company's wall clock
            timezone: company.timezone,
            durationMinutes: totalMinutes,
            startTimes,
        });
    } catch (error) {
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

        console.error("[POST availability]", error);
        return NextResponse.json(
            { error: "Failed to load availability" },
            { status: 500 },
        );
    }
};
