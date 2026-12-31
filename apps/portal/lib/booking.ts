import { ceilToQuarterHour, dayjs } from "@firstfix/utility";

/*
 * Server-side only (imported by API routes). Shared by the availability and
 * book routes. The time list the customer picks
 * from and the check the booking runs must come from the same code, or a slot
 * shown as open could be refused (or a taken one accepted).
 */

// Shared with the console, which edits the same bookings.
export { MAX_REPAIRS_PER_BOOKING, resolveRepairDuration } from "@firstfix/utility";

export const SLOT_STEP_MINUTES = 15;

/**
 * Every quarter-hour start inside the open windows that leaves room for a
 * visit of `durationMinutes` before the window closes. UTC ISO strings.
 */
export const buildStartTimes = (
    openTimeWindows: { start: string; end: string }[],
    durationMinutes: number,
    timezone: string,
): string[] =>
    openTimeWindows.flatMap((tw) => {
        const windowEnd = dayjs(tw.end);
        const starts: string[] = [];
        let t = ceilToQuarterHour(dayjs(tw.start).tz(timezone));

        while (!t.add(durationMinutes, "minutes").isAfter(windowEnd)) {
            starts.push(t.toISOString());
            t = t.add(SLOT_STEP_MINUTES, "minutes");
        }

        return starts;
    });
