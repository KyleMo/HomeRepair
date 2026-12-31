// Types-only entry: this module is imported by client components, and the root
// "@firstfix/data" export pulls in server-only plus the Prisma runtime.
import type { getBookings } from "@/lib/db/bookings";
import type { BookingStatus, Prisma } from "@firstfix/data/types";
import {
    MAX_REPAIRS_PER_BOOKING,
    isValidEmail,
    isValidState,
    isValidUsPhone,
    isValidZipcode,
    type BookingDay,
    type DurationOverride,
} from "@firstfix/utility/client";
import z from "zod";

export const BOOKING_STATUSES = [
    "Scheduled",
    "InProgress",
    "Completed",
    "ReturnVisit",
    "NoShow",
    "Cancelled",
] as const satisfies readonly BookingStatus[];

/** Most bookings one request returns or changes. */
export const MAX_BOOKINGS = 200;

/**
 * "YYYY-MM-DD", a calendar date with no zone. The server decides which instants
 * it covers using the shop's timezone; sending an instant instead would let the
 * viewer's clock (or the server's) move the edges of the day.
 */
const calendarDateSchema = z.string().refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}, "Must be a date like 2026-08-11");

const clockTimeSchema = z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Must be a time like 09:30");

export const bookingQuerySchema = z.object({
    from: calendarDateSchema.nullish(),
    /** Inclusive: bookings on this day are returned. */
    to: calendarDateSchema.nullish(),
    status: z
        .enum(BOOKING_STATUSES)
        .or(z.array(z.enum(BOOKING_STATUSES)).nullish()),
    limit: z.coerce.number().int().positive().max(MAX_BOOKINGS).optional(),
});

/** Longest a single repair can be scheduled for. */
export const MAX_REPAIR_MINUTES = 12 * 60;

const requiredText = (label: string, max = 200) =>
    z
        .string()
        .trim()
        .min(1, `${label} is required`)
        .max(max, `${label} is too long`);

export const bookingAddressSchema = z.object({
    line1: requiredText("Street address"),
    line2: z.string().trim().max(200).nullable(),
    city: requiredText("City"),
    state: z
        .string()
        .trim()
        .toUpperCase()
        .refine(isValidState, "e.g. CA"),
    postal_code: z
        .string()
        .trim()
        .refine(isValidZipcode, "ZIP code is invalid"),
});

export const bookingCustomerSchema = z.object({
    first_name: requiredText("First name", 100),
    // The portal accepts a single name, so this can legitimately be blank.
    last_name: z.string().trim().max(100),
    phone: z.string().refine(isValidUsPhone, "Phone number is invalid"),
    email: z
        .string()
        .trim()
        .max(200)
        .refine(isValidEmail, "Email is invalid")
        .nullable(),
});

export const bookingRepairSchema = z.object({
    /** Absent on a repair being added. */
    id: z.string().optional(),
    company_service_id: z.string().min(1, "Choose an appliance"),
    appliance_brand_id: z.string().nullable(),
    symptom_ids: z.array(z.string()).max(50),
    duration_minutes: z
        .number("Enter the minutes needed")
        .int("Use whole minutes")
        .min(5, "At least 5 minutes")
        .max(MAX_REPAIR_MINUTES, "At most 12 hours"),
});

export const bookingScheduleSchema = z.object({
    /** Both read as the company's local clock. */
    date: calendarDateSchema,
    time: clockTimeSchema,
});

/** Everything about a booking the console can change, in the form's sections. */
export const bookingFieldsSchema = z.object({
    status: z.enum(BOOKING_STATUSES),
    schedule: bookingScheduleSchema,
    address: bookingAddressSchema,
    customer: bookingCustomerSchema,
    repairs: z
        .array(bookingRepairSchema)
        .min(1, "At least one appliance is required")
        .max(MAX_REPAIRS_PER_BOOKING, "Too many appliances"),
});
export type BookingFields = z.infer<typeof bookingFieldsSchema>;

/**
 * PATCH /api/company/[companyId]/booking/[bookingId]
 *
 * Partial by section, like settings: a section left out is left alone.
 */
export const bookingPatchSchema = bookingFieldsSchema.partial().extend({
    /** Save even though the new time clashes with hours or other jobs. */
    ignoreWarnings: z.boolean().optional(),
});
export type BookingPatch = z.infer<typeof bookingPatchSchema>;

/** POST /api/company/[companyId]/booking — every section is required. */
export const bookingCreateSchema = bookingFieldsSchema.extend({
    ignoreWarnings: z.boolean().optional(),
});
export type BookingCreate = z.infer<typeof bookingCreateSchema>;

/**
 * PATCH /api/organization/[organizationId]/booking
 *
 * One kind of change per request, applied to every id.
 */
export const bulkBookingPatchSchema = z
    .object({
        ids: z.array(z.string()).min(1).max(MAX_BOOKINGS),
        status: z.enum(BOOKING_STATUSES).optional(),
        /** Moves each booking to this day, keeping its time of day. */
        date: calendarDateSchema.optional(),
        ignoreWarnings: z.boolean().optional(),
    })
    .refine((patch) => !patch.status !== !patch.date, {
        message: "Send either a status or a date",
    });
export type BulkBookingPatch = z.infer<typeof bulkBookingPatchSchema>;

/** Error code when a booking can be saved, but something needs confirming. */
export const SCHEDULE_WARNING = "SCHEDULE_WARNING";

/** GET /api/company/[companyId]/booking-option — choices for the edit form. */
export type BookingOptions = {
    services: {
        id: string;
        name: string;
        enabled: boolean;
        appliance_type_id: string;
        default_duration_minutes: number;
        duration_overrides: DurationOverride[];
    }[];
    brands: { id: string; name: string }[];
    symptoms: {
        id: string;
        name: string;
        appliance_type_id: string;
        brand_id: string | null;
        enabled: boolean;
    }[];
};

/**
 * What T looks like once it has been through JSON: NextResponse.json calls each
 * value's toJSON, so a Date arrives as an ISO string and a Prisma Decimal
 * (latitude/longitude) as a decimal string. Written once, wrapped around every
 * query's row type — the compiler then points at whatever needs parsing.
 */
export type Serialized<T> = T extends Date | Prisma.Decimal
    ? string
    : T extends (infer U)[]
      ? Serialized<U>[]
      : T extends object
        ? { [K in keyof T]: Serialized<T[K]> }
        : T;

/**
 * GET /api/organization/[organizationId]/booking
 *
 * `timezone` is the zone the days were bucketed against — the single selected
 * company's, or the org's when the view spans several. It travels with the
 * payload because the client can't re-derive it.
 */
export type BookingsResponse = {
    timezone: string;
    days: CompanyBookingDay[];
    /** True when the range holds more bookings than one response carries. */
    truncated: boolean;
};

/**
 * One booking as the client sees it — relations and all, read straight off
 * getBookings rather than restated here, so changing that query's `include`
 * updates this for free. One line per query is the whole cost.
 *
 * lib/db/bookings is server-only, but `import type` is erased before bundling,
 * so no Prisma runtime reaches a client component. Keep that import `type`.
 */
export type CompanyBookingSummary = Serialized<
    Awaited<ReturnType<typeof getBookings>>[number]
>;

export type CompanyBookingDay = BookingDay<CompanyBookingSummary>;
