import { useFormContext } from "@/context/hooks";
import { dayjs, formatJobTimeInterval } from "@homerepair/utility";
import StepTemplate from "./StepTemplate";
import styles from "./steps.module.css";
import { CheckIcon } from "../icons";

const Success = () => {
    const { form } = useFormContext();
    const { customerDetail, availability, selectedStartTime, repairs } = form;
    const email = customerDetail.email.trim();

    // Company's clock — the visit happens there, whatever the viewer's zone.
    const timezone = availability?.timezone;
    const start = selectedStartTime ? dayjs(selectedStartTime) : null;
    const end =
        start && availability
            ? start.add(availability.durationMinutes, "minute")
            : null;

    const { address } = customerDetail;
    const addressLabel =
        address.formattedAddress ||
        [address.street, address.city].filter(Boolean).join(", ");

    return (
        <StepTemplate>
            <div className={styles.successHero}>
                <div className={styles.successBadge}>
                    <CheckIcon
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                        className={styles.successIcon}
                    />
                </div>
                <h2 className={styles.title}>You&apos;re booked!</h2>
                <p className={styles.successMessage}>
                    {email ? (
                        <>
                            We&apos;ve emailed your confirmation to{" "}
                            <strong>{email}</strong>.
                        </>
                    ) : (
                        "Keep these details handy — we'll see you then."
                    )}
                </p>
            </div>

            <dl className={styles.summary}>
                {start && timezone && (
                    <div className={styles.summaryRow}>
                        <dt className={styles.summaryLabel}>When</dt>
                        <dd className={styles.summaryValue}>
                            {start.tz(timezone).format("dddd, MMM Do")}
                            <br />
                            {end
                                ? formatJobTimeInterval(start, end, timezone)
                                : start.tz(timezone).format("h:mm A")}
                        </dd>
                    </div>
                )}
                {addressLabel && (
                    <div className={styles.summaryRow}>
                        <dt className={styles.summaryLabel}>Where</dt>
                        <dd className={styles.summaryValue}>{addressLabel}</dd>
                    </div>
                )}
                {repairs.length > 0 && (
                    <div className={styles.summaryRow}>
                        <dt className={styles.summaryLabel}>
                            {repairs.length === 1 ? "Repair" : "Repairs"}
                        </dt>
                        <dd className={styles.summaryValue}>
                            {repairs.map((r) => r.name).join(", ")}
                        </dd>
                    </div>
                )}
                <div className={styles.summaryRow}>
                    <dt className={styles.summaryLabel}>Contact</dt>
                    <dd className={styles.summaryValue}>
                        {customerDetail.fullName}
                        <br />
                        {customerDetail.phone}
                    </dd>
                </div>
            </dl>

            <p className={styles.successFootnote}>
                {email
                    ? "Need to make a change? Just reply to your confirmation email."
                    : "Need to make a change? Give us a call."}
            </p>
        </StepTemplate>
    );
};
export default Success;
