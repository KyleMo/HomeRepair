import { ceilToQuarterHour, dayjs } from "@homerepair/utility";

/*
 * Server-side only (imported by API routes). Shared by the availability and
 * book routes. The time list the customer picks
 * from and the check the booking runs must come from the same code, or a slot
 * shown as open could be refused (or a taken one accepted).
 */

export const SLOT_STEP_MINUTES = 15;

type DurationOverride = {
    duration_minutes: number;
    brand_id: string | null;
    symptom_id: string | null;
};

/** One visit; more than this is abuse, not a household. */
export const MAX_REPAIRS_PER_BOOKING = 10;

/**
 * Most specific override wins:
 *   brand + symptom  >  symptom only  >  brand only  >  appliance default
 *
 * With several symptoms, each resolves on its own and the longest wins — the
 * visit has to cover the slowest problem.
 */
export const resolveRepairDuration = (
    defaultMinutes: number,
    overrides: DurationOverride[],
    brandId: string | null,
    symptomIds: string[],
): number => {
    const brandOnly = brandId
        ? overrides.find((o) => o.brand_id === brandId && o.symptom_id === null)
        : undefined;

    if (symptomIds.length === 0)
        return brandOnly?.duration_minutes ?? defaultMinutes;

    const perSymptom = symptomIds.map((symptomId) => {
        const match =
            (brandId
                ? overrides.find(
                      (o) =>
                          o.brand_id === brandId && o.symptom_id === symptomId,
                  )
                : undefined) ??
            overrides.find(
                (o) => o.brand_id === null && o.symptom_id === symptomId,
            ) ??
            brandOnly;
        return match?.duration_minutes ?? defaultMinutes;
    });

    return Math.max(...perSymptom);
};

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
