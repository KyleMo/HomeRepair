import { withCompanyAccess } from "@/lib/api";
import { bookingEditErrorResponse, updateBooking } from "@/lib/db/bookingEdit";
import { bookingPatchSchema } from "@/types/booking";
import { NextResponse } from "next/server";

/**
 * PATCH /api/company/[companyId]/booking/[bookingId]
 *
 * Partial by section. A new time that clashes with opening hours or other jobs
 * comes back as a 409 with `warnings`; resend with `ignoreWarnings` to save it
 * anyway, since overbooking is the shop's call.
 */
export const PATCH = withCompanyAccess<{
    companyId: string;
    bookingId: string;
}>(async (request, { companyId, params }) => {
    try {
        const result = bookingPatchSchema.safeParse(await request.json());

        if (!result.success)
            return NextResponse.json(
                { error: result.error.issues[0]?.message ?? "Invalid request" },
                { status: 400 },
            );

        await updateBooking(companyId, params.bookingId, result.data);

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        return bookingEditErrorResponse(error, "[PATCH booking]");
    }
});
