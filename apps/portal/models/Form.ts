import { Result } from "./Result";
import { IsoString } from "@homerepair/utility/types";
import z from "zod";

export type StepId = string;
// UUID
export type SymptomId = string;
export type BrandId = string;

export type ListItem = { id: string; label: string };

export type Screen =
    | { kind: "global"; id: StepId }
    | { kind: "repair"; id: StepId; repairId: string };

export type FormAction =
    | { type: "set_error"; error?: string }
    | { type: "set_session_id"; sessionId: string }
    | { type: "set_availability"; availability: AvailabilityResult | null }
    | { type: "set_arrival_consent"; arrivalConsent: boolean }
    | { type: "set_selected_start_time"; startTime: IsoString | null }
    | { type: "set_availability_day"; day: IsoString | null }
    | { type: "set_notice"; notice: string | null }
    | { type: "set_booking"; booking: BookingConfirmation | null }
    | { type: "set_customer_detail"; customerDetail: CustomerDetail }
    | { type: "set_phone"; phone: string }
    | { type: "set_progress"; progress: number }
    | { type: "set_repairs"; repairs: Repair[] }
    | { type: "update_repair"; repair: Repair }
    | { type: "add_repair"; repair: Repair }
    | { type: "remove_repair"; id: string }
    | { type: "next_step" }
    | { type: "back_step" };

// Plain functions with no component imports, so the booking API can reuse them.

/** 10 digits, or 11 with a leading US country code 1. Formatting ignored. */
export const isValidUsPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    return (
        digits.length === 10 || (digits.length === 11 && digits.startsWith("1"))
    );
};

/** Deliberately loose — something@something.tld. The server re-validates. */
export const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

/*
 * Form state shapes are defined as zod schemas, and the TypeScript types are
 * inferred from them. Changing a field here changes both the type the client
 * uses and the validation the booking API runs, so the two can't drift.
 */

export const addressSchema = z.object({
    street: z.string(),
    city: z.string(),
    state: z.string(),
    zipcode: z.string(),
    formattedAddress: z.string(),
});
export type Address = z.infer<typeof addressSchema>;

export const customerDetailSchema = z.object({
    customerId: z.string(),
    fullName: z.string(),
    phone: z.string(),
    /** Optional — "" when the customer leaves it blank. */
    email: z.string(),
    address: addressSchema,
});
export type CustomerDetail = z.infer<typeof customerDetailSchema>;

export const defaultCustomerDetail: CustomerDetail = {
    customerId: "",
    fullName: "",
    phone: "",
    email: "",
    address: {
        street: "",
        city: "",
        state: "",
        zipcode: "",
        formattedAddress: "",
    },
};

export const repairSchema = z.object({
    id: z.string(),
    companyServiceId: z.string(),
    applianceTypeId: z.string(),
    name: z.string(),
    brandId: z.string().optional(),
    symptoms: z.array(z.string()),
});
export type Repair = z.infer<typeof repairSchema>;

/**
 * The customer's answer when they don't know the brand. It's a real choice, so
 * the brand step counts it as answered, but it isn't a Brand row: anything
 * sent to the API goes through `apiBrandId`, which turns it into null.
 */
export const UNKNOWN_BRAND_ID = "unknown";

/** The brand id the API and database understand: a Brand row id, or null. */
export const apiBrandId = (repair: Pick<Repair, "brandId">): string | null =>
    repair.brandId && repair.brandId !== UNKNOWN_BRAND_ID
        ? repair.brandId
        : null;

export type Model = {
    id: string;
    label: string;
};

export const stepCursorSchema = z.object({
    stepId: z.string(),
    repairId: z.string().optional(),
});
export type StepCursor = z.infer<typeof stepCursorSchema>;

// Mirrors the POST /api/company/[companyId]/availability response.
export const availabilityResultSchema = z.object({
    date: z.string(),
    /** IANA zone the start times should be displayed in. */
    timezone: z.string(),
    durationMinutes: z.number(),
    startTimes: z.array(z.string()),
});
export type AvailabilityResult = z.infer<typeof availabilityResultSchema>;

// Mirrors the POST /api/company/[companyId]/book success response.
export const bookingConfirmationSchema = z.object({
    id: z.string(),
    /** UTC instants. */
    startTime: z.string(),
    endTime: z.string(),
    /** IANA zone the visit happens in. */
    timezone: z.string(),
});
export type BookingConfirmation = z.infer<typeof bookingConfirmationSchema>;

export const formStateSchema = z.object({
    customerDetail: customerDetailSchema,
    cursor: stepCursorSchema,
    repairs: z.array(repairSchema),
    progress: z.number(),
    error: z.string().optional(),
    availability: availabilityResultSchema.nullable(),
    /** Customer agreed to a technician arriving in their chosen window. */
    arrivalConsent: z.boolean(),
    /** The visit's start, a UTC instant picked from availability.startTimes. */
    selectedStartTime: z.string().nullable(),
    /**
     * Company-local midnight of the day the time picker is showing, kept here
     * so leaving and returning to the step reopens the same day. null = today.
     */
    availabilityDay: z.string().nullable(),
    /**
     * A non-fatal message for the current step, e.g. "that time was just
     * taken". Unlike `error`, it doesn't replace the step with the error page.
     */
    notice: z.string().nullable(),
    /** Set once the booking API has saved the visit. */
    booking: bookingConfirmationSchema.nullable(),
    // if we have already seen a screen and its filter out state is true we still want to keep the screen
    seenScreen: z.record(z.string(), z.boolean()),
});
export type FormState = z.infer<typeof formStateSchema>;

export type StepSubmitContext = {
    companyId: string;
    /** Booking-attempt session token, so the server can link the attempt. */
    sessionId: string | null;
    dispatch: (action: FormAction) => void;
};

export type FormStep = {
    id: StepId;
    label: string;
    validate: (state: FormState) => Result<string>;
    /**
     * Runs after validate passes and before advancing. Return true to move to
     * the next step; false means the step handled the outcome itself (shown an
     * error, moved the cursor, etc.).
     */
    submit?: (state: FormState, ctx: StepSubmitContext) => Promise<boolean>;
    includeInFlow?: (state: FormState) => boolean;
    hasFooter: boolean;
    canSkip: boolean;
    title?: string;
    Component: React.ComponentType;
    subtitle?: string;
    errorPageId?: StepId;
    nextButtonText?: string;
    skipButtonText?: string;
};
