export type DurationOverride = {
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
