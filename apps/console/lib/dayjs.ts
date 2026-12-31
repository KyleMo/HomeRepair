import dayjs from "dayjs";
import utcPlugin from "dayjs/plugin/utc";
import timezonePlugin from "dayjs/plugin/timezone";

const dayts = dayjs;

dayts.extend(utcPlugin);
dayts.extend(timezonePlugin);

/** "2026-08-11" + 1 -> "2026-08-12". Calendar arithmetic, so DST can't skew it. */
export const addCalendarDays = (date: string, days: number): string =>
    dayts.utc(date).add(days, "day").format("YYYY-MM-DD");

/** The instant a wall clock in `timezone` reads `date` `time`. */
export const zonedInstant = (
    date: string,
    time: string,
    timezone: string,
): Date => dayts.tz(`${date} ${time}`, timezone).toDate();

export default dayts;
