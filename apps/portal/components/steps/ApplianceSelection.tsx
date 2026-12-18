"use client";
import { useState } from "react";
import styles from "./steps.module.css";
import { useClient, useFormContext } from "../../context/hooks";
import StepTemplate from "./StepTemplate";
import { applianceIcon } from "../icons";

// Appliances shown before "Show more" — three rows of the two-column grid.
const COLLAPSED_SERVICE_COUNT = 6;

const ApplianceSelection = () => {
    const { services } = useClient();
    const { form, dispatch } = useFormContext();
    // Start expanded if a hidden appliance is already picked (e.g. coming
    // back to this step), so the selection isn't tucked out of sight.
    const [showAll, setShowAll] = useState<boolean>(() =>
        services
            .slice(COLLAPSED_SERVICE_COUNT)
            .some((s) => form.repairs.some((r) => r.companyServiceId === s.id)),
    );

    const visibleServices = showAll
        ? services
        : services.slice(0, COLLAPSED_SERVICE_COUNT);
    const hiddenCount = services.length - visibleServices.length;

    return (
        <StepTemplate
            title="What needs repair?"
            subtitle="Tap the appliance(s) giving you trouble."
        >
            <ul className={styles.grid}>
                {visibleServices.map(
                    ({
                        id: companyServiceId,
                        appliance_type: { id: applianceTypeId, name },
                    }) => {
                        const existing = form.repairs.find(
                            (r) => r.companyServiceId === companyServiceId,
                        );
                        const Icon = applianceIcon(name);
                        return (
                            <li key={companyServiceId}>
                                <button
                                    type="button"
                                    className={styles.card}
                                    aria-pressed={!!existing}
                                    onClick={() =>
                                        existing
                                            ? dispatch({
                                                  type: "remove_repair",
                                                  id: existing.id,
                                              })
                                            : dispatch({
                                                  type: "add_repair",
                                                  repair: {
                                                      id: crypto.randomUUID(),
                                                      companyServiceId,
                                                      applianceTypeId,
                                                      name,
                                                      symptoms: [],
                                                  },
                                              })
                                    }
                                >
                                    <span className={styles.iconWrap}>
                                        {Icon && (
                                            <Icon className={styles.icon} />
                                        )}
                                    </span>
                                    <span className={styles.label}>{name}</span>
                                </button>
                            </li>
                        );
                    },
                )}
            </ul>
            {hiddenCount > 0 && (
                <button
                    type="button"
                    className={styles.showMore}
                    onClick={() => setShowAll(true)}
                >
                    Show {hiddenCount} more
                </button>
            )}
        </StepTemplate>
    );
};

export default ApplianceSelection;
