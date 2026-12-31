import { MAX_BOOKINGS, bookingQuerySchema } from "@/types/booking";
import { CompanyId } from "@/types/organization";
import { Prisma, prisma } from "@firstfix/data";
import z from "zod";
import { addCalendarDays, zonedInstant } from "../dayjs";
import { resolvePhotoUrl } from "../photos";

export type GetCompanyBookingsArgs = z.infer<typeof bookingQuerySchema> & {
    companyIds?: CompanyId[];
    /** Zone the `from`/`to` calendar dates are read in. */
    timezone: string;
};

export const getBookings = async ({
    companyIds,
    timezone,
    from,
    to,
    status,
    limit = MAX_BOOKINGS,
}: GetCompanyBookingsArgs) => {
    const where: Prisma.CompanyBookingWhereInput = {
        company_id: {
            in: companyIds,
        },
    };

    // Both bounds on one filter: assigning each separately let `to` replace
    // `from`, so a range only ever applied its end date.
    if (from || to)
        where.start_time = {
            ...(from && { gte: zonedInstant(from, "00:00", timezone) }),
            // Up to the next midnight, so all of `to` is included.
            ...(to && {
                lt: zonedInstant(addCalendarDays(to, 1), "00:00", timezone),
            }),
        };
    if (status && Array.isArray(status) && status.length > 0)
        where.status = { in: status };
    else if (status && typeof status === "string")
        where.status = { in: [status] };

    const bookings = await prisma.companyBooking.findMany({
        where,
        orderBy: { start_time: "asc" },
        take: Math.min(limit, MAX_BOOKINGS),
        include: {
            customer: {
                select: {
                    first_name: true,
                    last_name: true,
                    phone: true,
                    email: true,
                },
            },
            // A visit can cover several appliances, each with its own brand
            // and symptoms.
            repairs: {
                orderBy: { created_at: "asc" },
                select: {
                    id: true,
                    company_service_id: true,
                    appliance_brand_id: true,
                    duration_minutes: true,
                    company_service: {
                        select: { appliance_type: { select: { name: true } } },
                    },
                    appliance_brand: { select: { name: true } },
                    photos: {
                        orderBy: [{ kind: "asc" }, { sort: "asc" }],
                        select: { id: true, kind: true, storage_key: true },
                    },
                    symptoms: {
                        select: {
                            symptom_id: true,
                            symptom: { select: { name: true } },
                        },
                    },
                },
            },
        },
    });

    // Swap each photo's storage key for a URL the browser can load. Keys
    // never leave the server.
    return Promise.all(
        bookings.map(async (booking) => ({
            ...booking,
            repairs: await Promise.all(
                booking.repairs.map(async ({ photos, ...repair }) => ({
                    ...repair,
                    photos: (
                        await Promise.all(
                            photos.map(async ({ storage_key, ...photo }) => ({
                                ...photo,
                                url: await resolvePhotoUrl(storage_key),
                            })),
                        )
                    ).flatMap((p) => (p.url ? [{ ...p, url: p.url }] : [])),
                })),
            ),
        })),
    );
};
