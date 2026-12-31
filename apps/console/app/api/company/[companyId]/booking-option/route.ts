import { withCompanyAccess } from "@/lib/api";
import { getBookingOptions } from "@/lib/db/bookingOption";
import { NextResponse } from "next/server";

/** GET /api/company/[companyId]/booking-option — see BookingOptions. */
export const GET = withCompanyAccess(async (_request, { companyId }) => {
    try {
        return NextResponse.json(await getBookingOptions(companyId));
    } catch (error) {
        console.error("[GET booking options]", error);
        return NextResponse.json(
            { error: "Failed to load booking options" },
            { status: 500 },
        );
    }
});
