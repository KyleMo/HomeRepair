import { useEffect, useState } from "react";
import StepTemplate from "./StepTemplate";
import styles from "./steps.module.css";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons";
import { useClient, useFormContext } from "@/context/hooks";
import { AvailabilityResult } from "@/models/Form";
import { dayjs, formatJobTimeInterval, type Dayjs } from "@homerepair/utility";

// Times shown before "Show more" — three rows of the two-column grid.
const COLLAPSED_SLOT_COUNT = 6;

const DateSelect = () => {
    const { clientId } = useClient();
    const { form, dispatch } = useFormContext();
    // Company-local midnight of the day being viewed; null means today, which
    // searches from now so past slots aren't offered.
    const [day, setDay] = useState<Dayjs | null>(null);
    const [loading, setLoading] = useState(true);
    const [showAllTimes, setShowAllTimes] = useState(false);

    const availability = form.availability;
    const timezone = availability?.timezone;

    const viewedDay =
        day ??
        (availability
            ? dayjs(availability.date).tz(availability.timezone)
            : null);
    const today = timezone ? dayjs().tz(timezone).startOf("day") : null;
    const daysFromToday =
        viewedDay && today
            ? dayjs
                  .utc(viewedDay.format("YYYY-MM-DD"))
                  .diff(dayjs.utc(today.format("YYYY-MM-DD")), "day")
            : null;

    const goToDay = (offset: 1 | -1) => {
        if (!viewedDay || !today) return;
        const target = viewedDay.add(offset, "day").startOf("day");
        setDay(target.isAfter(today) ? target : null);
        setShowAllTimes(false);
    };

    const dayLabel =
        daysFromToday === 0
            ? "Today"
            : daysFromToday === 1
              ? "Tomorrow"
              : viewedDay?.format("dddd");

    const startTimes = availability?.startTimes ?? [];
    const visibleStartTimes = showAllTimes
        ? startTimes
        : startTimes.slice(0, COLLAPSED_SLOT_COUNT);
    const hiddenCount = startTimes.length - visibleStartTimes.length;

    useEffect(() => {
        // should only refetch if we are on this page though
        if (form.cursor.stepId !== "hr_arrival_window") return;

        const controller = new AbortController();
        setLoading(true);

        const fetchAvailability = async () => {
            try {
                const res = await fetch(
                    `/api/company/${clientId}/availability`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            from: (day ?? dayjs()).toISOString(),
                            // The API wants nulls, not missing keys.
                            repairs: form.repairs.map((r) => ({
                                companyServiceId: r.companyServiceId,
                                brandId: r.brandId ?? null,
                                symptomId: r.symptoms[0] ?? null,
                            })),
                        }),
                        signal: controller.signal,
                    },
                );
                if (!res.ok) throw new Error(`Request failed: ${res.status}`);
                dispatch({
                    type: "set_availability",
                    availability: (await res.json()) as AvailabilityResult,
                });
                setLoading(false);
            } catch (err) {
                if (controller.signal.aborted) return; // cancelled on purpose, ignore
                setLoading(false);
                dispatch({
                    type: "set_error",
                    error: "Failed to load availabilty",
                });
            }
        };

        fetchAvailability();

        return () => controller.abort();
    }, [clientId, dispatch, form.repairs, form.cursor.stepId, day]);

    return (
        <StepTemplate
            title={"Pick an arrival window"}
            subtitle="Your technician will text when they're on the way."
        >
            {viewedDay && (
                <div className={styles.dayNav}>
                    <button
                        type="button"
                        className={styles.dayNavButton}
                        onClick={() => goToDay(-1)}
                        // Nothing to book before today.
                        disabled={daysFromToday === null || daysFromToday <= 0}
                        aria-label="Previous day"
                    >
                        <ChevronLeftIcon className={styles.dayNavIcon} />
                    </button>
                    <div className={styles.dayNavLabel} aria-live="polite">
                        <span className={styles.dayNavDay}>{dayLabel}</span>
                        <span className={styles.dayNavDate}>
                            {viewedDay.format("MMM D, YYYY")}
                        </span>
                    </div>
                    <button
                        type="button"
                        className={styles.dayNavButton}
                        onClick={() => goToDay(1)}
                        aria-label="Next day"
                    >
                        <ChevronRightIcon className={styles.dayNavIcon} />
                    </button>
                </div>
            )}

            {loading || !availability ? (
                <div>Loading available times…</div>
            ) : startTimes.length === 0 ? (
                <div>No times available. Please try another day.</div>
            ) : (
                <>
                    <div className={styles.timeList}>
                        {visibleStartTimes.map((startTime) => {
                            const start = dayjs(startTime);
                            const end = start.add(
                                availability.durationMinutes,
                                "minute",
                            );
                            const isSelected =
                                form.selectedStartTime === startTime;
                            return (
                                <button
                                    type="button"
                                    key={startTime}
                                    className={
                                        isSelected
                                            ? `${styles.timeSlot} ${styles.selected}`
                                            : styles.timeSlot
                                    }
                                    aria-pressed={isSelected}
                                    onClick={() =>
                                        dispatch({
                                            type: "set_selected_start_time",
                                            startTime,
                                        })
                                    }
                                >
                                    {formatJobTimeInterval(
                                        start,
                                        end,
                                        availability.timezone,
                                    )}
                                </button>
                            );
                        })}
                    </div>
                    {hiddenCount > 0 && (
                        <button
                            type="button"
                            className={styles.showMore}
                            onClick={() => setShowAllTimes(true)}
                        >
                            Show {hiddenCount} more{" "}
                            {hiddenCount === 1 ? "time" : "times"}
                        </button>
                    )}
                </>
            )}
        </StepTemplate>
    );
};

export default DateSelect;
