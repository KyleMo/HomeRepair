import { withCompanyAccess } from "@/lib/api";
import { bookingEditErrorResponse, createBooking } from "@/lib/db/bookingEdit";
import { bookingCreateSchema } from "@/types/booking";
import { NextResponse } from "next/server";

/**
 * POST /api/company/[companyId]/booking
 *
 * Creates a booking from the console. Anything worth a second look (a clash,
 * a time already gone, a phone number under another name) comes back as a 409
 * with `warnings`; resend with `ignoreWarnings` to create it anyway.
 */
export const POST = withCompanyAccess(async (request, { companyId }) => {
    try {
        const result = bookingCreateSchema.safeParse(await request.json());

        if (!result.success)
            return NextResponse.json(
                { error: result.error.issues[0]?.message ?? "Invalid request" },
                { status: 400 },
            );

        return NextResponse.json(await createBooking(companyId, result.data), {
            status: 201,
        });
    } catch (error) {
        return bookingEditErrorResponse(error, "[POST booking]");
    }
});
