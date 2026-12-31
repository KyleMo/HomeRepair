/** 10 digits, or 11 with a leading US country code 1. Formatting ignored. */
export const isValidUsPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    return (
        digits.length === 10 || (digits.length === 11 && digits.startsWith("1"))
    );
};

/** Deliberately loose — something@something.tld. */
export const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

/**
 * "(310) 555-0142" / "13105550142" -> "+13105550142", the stored form.
 * A customer is looked up by this exact string, so everything that writes a
 * phone number has to go through here.
 */
export const toE164 = (phone: string) =>
    `+1${phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")}`;

/** ISO 3166-2 subdivision, e.g. "CA" — the columns are VARCHAR(3). */
export const isValidState = (state: string) =>
    /^[A-Za-z]{2,3}$/.test(state.trim());

/** "90232" or "90232-1234". */
export const isValidZipcode = (zipcode: string) =>
    /^\d{5}(-\d{4})?$/.test(zipcode.trim());
