import { formatPhoneNumber } from "@homerepair/utility";
import { PhoneIcon } from "../icons";
import styles from "./portalerror.module.css";

/**
 * Last-resort screen for anything that goes wrong — a failed request, a
 * crashed component, a company we couldn't load. Points the customer at the
 * phone so the booking isn't lost.
 */
const PortalError = ({ phone }: { phone?: string | null }) => {
    return (
        <div className={styles.portalError} role="alert">
            <h2 className={styles.title}>
                We&apos;re sorry, we&apos;re experiencing an error.
            </h2>
            {phone ? (
                <>
                    <p className={styles.message}>
                        Please call us and we&apos;ll get you booked.
                    </p>
                    <a
                        className={styles.callButton}
                        href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                    >
                        <PhoneIcon className={styles.callIcon} />
                        {formatPhoneNumber(phone)}
                    </a>
                </>
            ) : (
                <p className={styles.message}>Please try again later.</p>
            )}
        </div>
    );
};

export default PortalError;
