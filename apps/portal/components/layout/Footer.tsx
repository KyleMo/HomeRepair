import { useState } from "react";
import {
    useClient,
    useFormContext,
    usePortalSession,
} from "../../context/hooks";
import { allSteps } from "../steps/registry";
import PoweredBy from "./PoweredBy";
import styles from "./footer.module.css";

const Footer = () => {
    const { form, dispatch } = useFormContext();
    const { company } = useClient();
    const { getSession } = usePortalSession();
    // Held while a step's submit is in flight, so a double tap on
    // "Confirm Booking" can't send two bookings.
    const [submitting, setSubmitting] = useState(false);
    const step = allSteps[form.cursor.stepId];

    const isValid = step?.validate(form).success;

    const handleContinue = async () => {
        if (submitting) return;
        if (step) {
            const requirementsSatisfied = step.validate(form);
            if (!requirementsSatisfied.success) {
                console.warn(requirementsSatisfied.error);
                return;
            }

            if (step.submit) {
                setSubmitting(true);
                try {
                    const proceed = await step.submit(form, {
                        companyId: company.id as string,
                        sessionId: getSession()?.sessionId ?? null,
                        dispatch,
                    });
                    if (!proceed) return;
                } finally {
                    setSubmitting(false);
                }
            }
        }
        dispatch({ type: "next_step" });
    };

    return (
        <footer className={styles.footer}>
            <div className={styles.actions}>
                <button
                    disabled={!isValid || submitting}
                    aria-busy={submitting}
                    className={styles.footerContinue}
                    onClick={handleContinue}
                >
                    {submitting ? "Booking…" : (step?.nextButtonText ?? "Next")}
                </button>
                {step?.canSkip && (
                    <button
                        className={styles.footerSkip}
                        disabled={submitting}
                        onClick={() => {
                            dispatch({ type: "next_step" });
                        }}
                    >
                        Skip
                    </button>
                )}
            </div>
            <PoweredBy />
        </footer>
    );
};

export default Footer;
