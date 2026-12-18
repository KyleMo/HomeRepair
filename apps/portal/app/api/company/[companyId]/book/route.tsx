import { formStateSchema } from "@/models/Form";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

export const POST = async (
    _request: NextRequest,
    { params }: { params: Promise<{ companyId: string }> },
) => {
    try {
        const { companyId } = await params;
        const form = formStateSchema.parse(await _request.json());

        // TODO: create the booking from `form` for `companyId`.
        void companyId;
        void form;

        return NextResponse.json(
            { error: "Booking not implemented yet" },
            { status: 501 },
        );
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

        console.error("[POST book]", error);
        return NextResponse.json(
            { error: "Failed to create booking" },
            { status: 500 },
        );
    }
};
