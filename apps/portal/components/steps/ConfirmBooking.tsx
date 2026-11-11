import { useState } from "react";
import { useFormContext } from "@/context/hooks";
import { isValidEmail, isValidUsPhone } from "@/models/Form";
import { dayjs, formatPhoneNumberProgressive } from "@homerepair/utility";
import TextInput from "../generic/TextInput";
import StepTemplate from "./StepTemplate";
import styles from "./steps.module.css";

const ConfirmBooking = () => {
    const { form, dispatch } = useFormContext();
    const { customerDetail, arrivalConsent } = form;
    // Only show field errors once the customer has left the field, not while
    // they're still typing the first digits.
    const [touched, setTouched] = useState({
        name: false,
        phone: false,
        email: false,
    });

    const { address } = customerDetail;
    const addressLabel =
        address.formattedAddress ||
        [address.street, address.city].filter(Boolean).join(", ") ||
        "my address";

    // Shown on the company's clock — that's where the visit happens.
    const arrivalLabel = form.selectedStartTime
        ? dayjs(form.selectedStartTime)
              .tz(form.availability?.timezone)
              .format("dddd, MMM Do [at] h:mm A")
        : "the time I selected";

    const nameError =
        touched.name && customerDetail.fullName.trim() === ""
            ? "Enter your name"
            : null;
    const phoneError =
        touched.phone && !isValidUsPhone(customerDetail.phone)
            ? "Enter a 10-digit mobile number"
            : null;
    const emailError =
        touched.email &&
        customerDetail.email.trim() !== "" &&
        !isValidEmail(customerDetail.email)
            ? "Enter a valid email, or leave it blank"
            : null;

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const isDeletion = (e.nativeEvent as InputEvent).inputType?.startsWith(
            "delete",
        );
        const prevDigits = customerDetail.phone.replace(/\D/g, "");
        let nextDigits = e.target.value.replace(/\D/g, "");
        if (isDeletion && nextDigits === prevDigits) {
            nextDigits = nextDigits.slice(0, -1);
        }
        dispatch({
            type: "set_customer_detail",
            customerDetail: {
                ...customerDetail,
                phone: formatPhoneNumberProgressive(nextDigits),
            },
        });
    };

    return (
        <StepTemplate
            title="Confirm your booking"
            subtitle="How can we reach you about this visit?"
        >
            <div className={styles.field}>
                <label htmlFor="confirm-name" className={styles.fieldLabel}>
                    Full name
                </label>
                <TextInput
                    id="confirm-name"
                    autoComplete="name"
                    autoCapitalize="words"
                    placeholder="Jane Smith"
                    value={customerDetail.fullName}
                    onChange={(e) =>
                        dispatch({
                            type: "set_customer_detail",
                            customerDetail: {
                                ...customerDetail,
                                fullName: e.target.value,
                            },
                        })
                    }
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    aria-invalid={!!nameError}
                    // Only point at the hint while it's rendered.
                    aria-describedby={
                        nameError ? "confirm-name-hint" : undefined
                    }
                />
                {nameError && (
                    <span id="confirm-name-hint" className={styles.fieldError}>
                        {nameError}
                    </span>
                )}
            </div>

            <div className={styles.field}>
                <label htmlFor="confirm-phone" className={styles.fieldLabel}>
                    Mobile number
                </label>
                <TextInput
                    id="confirm-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="(555) 555-5555"
                    value={customerDetail.phone}
                    onChange={handlePhoneChange}
                    onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                    aria-invalid={!!phoneError}
                    aria-describedby="confirm-phone-hint"
                />
                <span
                    id="confirm-phone-hint"
                    className={
                        phoneError ? styles.fieldError : styles.fieldHint
                    }
                >
                    {phoneError ??
                        "Your technician will text you when they're on the way."}
                </span>
            </div>

            <div className={styles.field}>
                <label htmlFor="confirm-email" className={styles.fieldLabel}>
                    Email <span className={styles.muteText}>(optional)</span>
                </label>
                <TextInput
                    id="confirm-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={customerDetail.email}
                    onChange={(e) =>
                        dispatch({
                            type: "set_customer_detail",
                            customerDetail: {
                                ...customerDetail,
                                email: e.target.value,
                            },
                        })
                    }
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    aria-invalid={!!emailError}
                    aria-describedby="confirm-email-hint"
                />
                <span
                    id="confirm-email-hint"
                    className={
                        emailError ? styles.fieldError : styles.fieldHint
                    }
                >
                    {emailError ?? "For your booking confirmation."}
                </span>
            </div>

            <label className={styles.consent}>
                <input
                    type="checkbox"
                    className={styles.consentCheckbox}
                    checked={arrivalConsent}
                    onChange={(e) =>
                        dispatch({
                            type: "set_arrival_consent",
                            arrivalConsent: e.target.checked,
                        })
                    }
                />
                <span>
                    I agree to have a technician arrive at{" "}
                    <strong>{addressLabel}</strong> on{" "}
                    <strong>{arrivalLabel}</strong>.
                </span>
            </label>
        </StepTemplate>
    );
};

export default ConfirmBooking;
