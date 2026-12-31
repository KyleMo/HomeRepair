import { withOrgAccess } from "@/lib/api";
import { bookingEditErrorResponse, updateBookings } from "@/lib/db/bookingEdit";
import { getBookings } from "@/lib/db/bookings";
import { queryParamterAccumulater } from "@/lib/db/get";
import {
    MAX_BOOKINGS,
    bookingQuerySchema,
    bulkBookingPatchSchema,
} from "@/types/booking";
import { groupBookingsByDate } from "@firstfix/utility";
import { NextResponse } from "next/server";

export const GET = withOrgAccess(
    async (_request, { companyIds, groupingTimezone }) => {
        try {
            const result = bookingQuerySchema.safeParse(
                queryParamterAccumulater(
                    _request.nextUrl.searchParams.entries(),
                ),
            );

            if (!result.success)
                return NextResponse.json(
                    { error: result.error.message },
                    { status: 400 },
                );

            const bookings = await getBookings({
                ...result.data,
                companyIds,
                timezone: groupingTimezone,
            });
            const days = groupBookingsByDate(bookings, groupingTimezone);

            return NextResponse.json({
                timezone: groupingTimezone,
                days,
                truncated:
                    bookings.length === (result.data.limit ?? MAX_BOOKINGS),
            });
        } catch (error) {
            return NextResponse.json(
                { error },
                {
                    status: 500,
                },
            );
        }
    },
);

/**
 * PATCH /api/organization/[organizationId]/booking
 *
 * Applies one change to many bookings, all or nothing. They can span the
 * companies in `companyIds`, which withOrgAccess has checked.
 */
export const PATCH = withOrgAccess(async (request, { companyIds }) => {
    try {
        const result = bulkBookingPatchSchema.safeParse(await request.json());

        if (!result.success)
            return NextResponse.json(
                { error: result.error.issues[0]?.message ?? "Invalid request" },
                { status: 400 },
            );

        return NextResponse.json(await updateBookings(companyIds, result.data));
    } catch (error) {
        return bookingEditErrorResponse(error, "[PATCH bookings]");
    }
});
