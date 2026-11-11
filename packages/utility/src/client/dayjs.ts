import dayjs from "dayjs";
import utcPlugin from "dayjs/plugin/utc";
import timezonePlugin from "dayjs/plugin/timezone";
import isBetween from "dayjs/plugin/isBetween";
// Ordinal day tokens in format(): "Do" -> "15th"
import advancedFormat from "dayjs/plugin/advancedFormat";

dayjs.extend(isBetween);
dayjs.extend(advancedFormat);
dayjs.extend(utcPlugin);
dayjs.extend(timezonePlugin);

export default dayjs;
