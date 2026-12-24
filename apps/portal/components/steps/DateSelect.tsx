import { useEffect, useState } from "react";
import StepTemplate from "./StepTemplate";
import styles from "./steps.module.css";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons";
import { useClient, useFormContext } from "@/context/hooks";
import { AvailabilityResult, apiBrandId } from "@/models/Form";
import { dayjs, formatJobTimeInterval, type Dayjs } from "@homerepair/utility";

// Times shown before "Show more" — three rows of the two-column grid.
const COLLAPSED_SLOT_COUNT = 6;

/**
 * Handles the case when the user comes back and the time has turned to the next day
 * Extremely rare edge case thanks claude
 */
const savedFutureDay = (day: string | null): Dayjs | null => {
    if (!day) return null;
    const parsed = dayjs(day);
    return parsed.isAfter(dayjs()) ? parsed : null;
};

const DateSelect = () => {
    const { company } = useClient();
    const { form, dispatch } = useFormContext();
    const [loading, setLoading] = useState(true);
    const [showAllTimes, setShowAllTimes] = useState(false);
    // Jump past closed days only until the customer picks a day themselves —
    // otherwise "previous" onto a closed day would bounce them forward again.
    const [skipClosedDays, setSkipClosedDays] = useState(
        form.availabilityDay === null,
    );

    const availability = form.availability;
    const timezone = availability?.timezone;

    const viewedDay = availability
        ? timezone
            ? dayjs(availability.date).tz(timezone)
            : dayjs(availability.date)
        : null;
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
        setSkipClosedDays(false);
        dispatch({
            type: "set_availability_day",
            day: target.isAfter(today) ? target.toISOString() : null,
        });
        setShowAllTimes(false);
    };

    const dayLabel =
        daysFromToday === 0
            ? "Today"
            : daysFromToday === 1
              ? "Tomorrow"
              : viewedDay?.format("dddd");

    const startTimes = availability?.startTimes ?? [];
    // Coming back with a later time picked: open expanded so it's visible.
    const selectedIsHidden =
        !!form.selectedStartTime &&
        startTimes.indexOf(form.selectedStartTime) >= COLLAPSED_SLOT_COUNT;
    const visibleStartTimes =
        showAllTimes || selectedIsHidden
            ? startTimes
            : startTimes.slice(0, COLLAPSED_SLOT_COUNT);
    const hiddenCount = startTimes.length - visibleStartTimes.length;

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);

        const fetchAvailability = async () => {
            try {
                const res = await fetch(
                    `/api/company/${company.id}/availability`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            from: (
                                savedFutureDay(form.availabilityDay) ?? dayjs()
                            ).toISOString(),
                            // The API wants nulls, not missing keys.
                            repairs: form.repairs.map((r) => ({
                                companyServiceId: r.companyServiceId,
                                brandId: apiBrandId(r),
                                symptomIds: r.symptoms,
                            })),
                            skipClosedDays,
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
                    error: "Failed to load availability",
                });
            }
        };

        fetchAvailability();

        return () => controller.abort();
        // The ISO string, not a Dayjs: a new object each render would refetch
        // in a loop.
    }, [
        company.id,
        dispatch,
        form.repairs,
        form.cursor.stepId,
        form.availabilityDay,
        skipClosedDays,
    ]);

    return (
        <StepTemplate
            title={"Pick an arrival window"}
            subtitle="Choose when you'd like your technician to arrive."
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

            {form.notice && (
                <p className={styles.fieldError} role="alert">
                    {form.notice}
                </p>
            )}

            {/* Fixed minimum height across loading / empty / loaded, so
                switching days doesn't make the modal jump. */}
            <div className={styles.timeArea} aria-busy={loading}>
                {loading || !availability ? (
                    // Same size and grid as the real slots, so swapping them in
                    // doesn't shift anything.
                    <div className={styles.timeList} aria-label="Loading times">
                        {Array.from(
                            { length: COLLAPSED_SLOT_COUNT },
                            (_, i) => (
                                <div
                                    key={i}
                                    className={`${styles.timeSlot} ${styles.timeSlotSkeleton}`}
                                />
                            ),
                        )}
                    </div>
                ) : startTimes.length === 0 ? (
                    <div className={styles.timeEmpty}>
                        No times available. Please try another day.
                    </div>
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
            </div>
        </StepTemplate>
    );
};

export default DateSelect;
