import {
    bookingConfirmationSchema,
    type FormState,
    type StepSubmitContext,
} from "@/models/Form";

/** The book route's 409 code for "someone else just took that time". */
export const SLOT_UNAVAILABLE = "slot_unavailable";

/**
 * Confirm-step submit: saves the booking, and only lets the flow advance to
 * the success screen once the server has it.
 */
export const submitBooking = async (
    form: FormState,
    { companyId, sessionId, dispatch }: StepSubmitContext,
): Promise<boolean> => {
    try {
        const res = await fetch(`/api/company/${companyId}/book`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...form, sessionId }),
        });

        if (res.status === 409) {
            const body = (await res.json().catch(() => null)) as {
                code?: string;
            } | null;

            if (body?.code === SLOT_UNAVAILABLE) {
                // Back to the time picker (the step before this one), which
                // refetches on entry, so the taken slot drops off the list.
                dispatch({ type: "set_selected_start_time", startTime: null });
                dispatch({
                    type: "set_notice",
                    notice: "Sorry, that time was just booked. Please pick another.",
                });
                dispatch({ type: "back_step" });
                return false;
            }
        }

        if (!res.ok) throw new Error(`Request failed: ${res.status}`);

        dispatch({
            type: "set_booking",
            booking: bookingConfirmationSchema.parse(await res.json()),
        });
        return true;
    } catch (error) {
        console.error("[portal] booking failed", error);
        dispatch({
            type: "set_error",
            error: "We couldn't complete your booking",
        });
        return false;
    }
};
