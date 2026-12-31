import type { BookingStatus } from "@firstfix/data";

/**
 * Bookings in these statuses don't hold their time: the technician is free, so
 * someone else can book it. The portal's openings and the console's clash
 * warnings both leave them out.
 */
export const SLOT_FREEING_STATUSES: BookingStatus[] = ["Cancelled", "NoShow"];
