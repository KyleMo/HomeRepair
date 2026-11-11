import AddressInput from "@/components/steps/AddressInput";
import { Result } from "./Result";
import BrandSelection from "@/components/steps/BrandSelection";
import ApplianceSelection from "@/components/steps/ApplianceSelection";
import DateSelect from "@/components/steps/DateSelect";
import IssueSelection from "@/components/steps/SymptomSelection";
import Confirm from "@/components/steps/Success";
import SnapModelTag from "@/components/steps/SnapModelTag";
import { ComponentType, SVGProps } from "react";
import {
    RefrigeratorIcon,
    WasherIcon,
    DryerIcon,
    DishwasherIcon,
    RangeIcon,
    OvenIcon,
    MicrowaveIcon,
    IceMakerIcon,
    GarbageDisposalIcon,
    WineCoolerIcon,
} from "@/components/icons";
import ConfirmBooking from "@/components/steps/ConfirmBooking";
import { ApplianceTypeId, CompanyServiceId } from "./Settings";
import { IsoString } from "@homerepair/utility/types";

export type StepId = string;
// UUID
export type SymptomId = string;
export type BrandId = string;

export const FIRST_FORM_STEP_ID: StepId = "hr_appliance";
export const FINAL_CONFIRM_STEP_ID: StepId = "hr_confirm_step";

export type ListItem = { id: string; label: string };

/** 10 digits, or 11 with a leading US country code 1. Formatting ignored. */
export const isValidUsPhone = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    return (
        digits.length === 10 || (digits.length === 11 && digits.startsWith("1"))
    );
};

/** Deliberately loose — something@something.tld. The server re-validates. */
export const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export const globalInitSteps: FormStep[] = [
    {
        id: FIRST_FORM_STEP_ID,
        label: "Appliance Selection",
        title: "What needs repair?",
        subtitle: "Tap the appliance(s) giving you trouble.",
        validate: (state: FormState) => {
            if (state.repairs.length <= 0)
                return {
                    success: false,
                    error: "Please select one or more repairs",
                };
            return { success: true, value: "ok" };
        },
        Component: ApplianceSelection,
        hasFooter: true,
        canSkip: false,
    },
];
const perRepairSteps: FormStep[] = [
    {
        id: "hr_brand",
        label: "Brand Selection",
        Component: BrandSelection,
        validate: (form: FormState) => {
            const repair = form.repairs.find(
                (r) => r.id === form.cursor.repairId,
            );
            if (!repair)
                return { success: false, error: "Failed to find repair" };

            if (!repair.brandId) {
                return {
                    success: false,
                    error: `Please assigning a brand to the ${repair.name.toLocaleLowerCase()}`,
                };
            }
            return { success: true, value: "ok" };
        },
        hasFooter: true,
        canSkip: false,
    },
    {
        id: "hr_issue_select",
        label: "Issue Selection",
        Component: IssueSelection,
        validate: () => {
            return { success: true, value: "ok" };
        },
        hasFooter: true,
        canSkip: false,
    },
    {
        id: "hr_snap_model_tag",
        label: "Model Tag Input",
        Component: SnapModelTag,
        validate: () => {
            return { success: true, value: "ok" };
        },
        hasFooter: true,
        canSkip: true,
    },
];
const globalFinalSteps: FormStep[] = [
    // Remove these steps as they currently aren't needed
    // {
    //     id: "hr_mobile_phone",
    //     validate: () => {
    //         return { success: true, value: "ok" };
    //     },
    //     Component: MobileNumberInput,
    //     hasFooter: true,
    //     canSkip: true,
    // },
    // {
    //     id: "hr_mobile_phone_confirmation",
    //     validate() {
    //         return { success: true, value: "ok" };
    //     },
    //     Component: MobilePhoneConfirmation,
    //     hasFooter: true,
    //     canSkip: false,
    // },
    {
        id: "hr_address_input",
        label: "Address Input",
        validate: (state) => {
            if (
                !/(^\d{5}$)|(^\d{5}-\d{4}$)/.test(
                    state.customerDetail.address.zipcode,
                )
            ) {
                return {
                    success: false,
                    error: "Invalid zipcode entered",
                };
            }
            return { success: true, value: "ok" };
        },
        Component: AddressInput,
        hasFooter: true,
        canSkip: false,
        includeInFlow: (state) => {
            return !state.customerDetail.address.zipcode;
        },
    },
    // {
    //     id: "hr_address_confirmation",
    //     Component: AddressConfirmation,
    //     validate: () => {
    //         return { success: true, value: "ok" };
    //     },
    //     hasFooter: true,
    //     canSkip: false,
    //     includeInFlow(state) {
    //         return !!state.customerDetail.customerId;
    //     },
    // },
    {
        id: "hr_arrival_window",
        label: "Arrival Selection",
        Component: DateSelect,
        validate: (state) => {
            if (!state.selectedStartTime)
                return { success: false, error: "Please pick a time" };
            return { success: true, value: "ok" };
        },
        hasFooter: true,
        canSkip: false,
    },
    {
        id: "hr_confirm_booking",
        label: "Confirm Booking",
        Component: ConfirmBooking,
        validate: (state) => {
            const { fullName, phone, email } = state.customerDetail;
            if (fullName.trim() === "")
                return { success: false, error: "Please enter your name" };
            if (!isValidUsPhone(phone))
                return {
                    success: false,
                    error: "Please enter a valid mobile number",
                };
            // Optional, but if they typed one it has to be usable.
            if (email.trim() !== "" && !isValidEmail(email))
                return {
                    success: false,
                    error: "Please enter a valid email or leave it blank",
                };
            if (!state.arrivalConsent)
                return {
                    success: false,
                    error: "Please confirm the arrival window",
                };
            return { success: true, value: "ok" };
        },
        hasFooter: true,
        canSkip: false,
        nextButtonText: "Confirm Booking",
    },
    {
        id: "hr_success_step",
        label: "Success",
        Component: Confirm,
        validate: () => {
            return { success: true, value: "ok" };
        },
        hasFooter: true,
        nextButtonText: "Book",
        canSkip: false,
    },
];

export const allSteps = [
    ...globalInitSteps,
    ...perRepairSteps,
    ...globalFinalSteps,
].reduce<{ [key: string]: FormStep }>((acc, curr) => {
    acc[curr.id as string] = curr;
    return acc;
}, {});

export type Screen =
    | { kind: "global"; id: StepId }
    | { kind: "repair"; id: StepId; repairId: string };

export const indexOfStep = (stepArray: Screen[], cursor: StepCursor) => {
    return stepArray.findIndex(
        (s) =>
            s.id === cursor.stepId &&
            (s.kind === "repair" ? s.repairId === cursor.repairId : true),
    );
};

const screenFilterFunc =
    (state: FormState) =>
    (step: FormStep): boolean => {
        // No predicate ⇒ always included.
        // if include in flow function exists and the screen hasn't been seen yet
        return step.includeInFlow && !state.seenScreen[step.id]
            ? step.includeInFlow(state)
            : true;
    };

/** IMPORTANT: This function drives navigation for the entire portal. Conditional steps only works by using state set before trying to render said conditional step */
export const buildStepScreens = (state: FormState): Screen[] => {
    return [
        ...globalInitSteps
            .filter(screenFilterFunc(state))
            .map((s): Screen => ({ kind: "global", id: s.id })),
        ...state.repairs.flatMap((r) =>
            perRepairSteps.filter(screenFilterFunc(state)).map(
                (s): Screen => ({
                    kind: "repair",
                    id: s.id,
                    repairId: r.id,
                }),
            ),
        ),
        ...globalFinalSteps
            .filter(screenFilterFunc(state))
            .map((s): Screen => ({ kind: "global", id: s.id })),
    ];
};

export type FormAction =
    | { type: "set_error"; error?: string }
    | { type: "set_session_id"; sessionId: string }
    | { type: "set_availability"; availability: AvailabilityResult | null }
    | { type: "set_arrival_consent"; arrivalConsent: boolean }
    | { type: "set_selected_start_time"; startTime: IsoString | null }
    | { type: "set_customer_detail"; customerDetail: CustomerDetail }
    | { type: "set_phone"; phone: string }
    | { type: "set_progress"; progress: number }
    | { type: "set_repairs"; repairs: Repair[] }
    | { type: "update_repair"; repair: Repair }
    | { type: "add_repair"; repair: Repair }
    | { type: "remove_repair"; id: string }
    | { type: "next_step" }
    | { type: "back_step" };

export type Address = {
    street: string;
    city: string;
    state: string;
    zipcode: string;
    formattedAddress: string;
};

export type CustomerDetail = {
    customerId: string;
    fullName: string;
    phone: string;
    /** Optional — "" when the customer leaves it blank. */
    email: string;
    address: Address;
};

export const defaultCustomerDetail: CustomerDetail = {
    customerId: "",
    fullName: "",
    phone: "",
    email: "",
    address: {
        street: "",
        city: "",
        state: "",
        zipcode: "",
        formattedAddress: "",
    },
};

export type Repair = {
    id: string;
    companyServiceId: CompanyServiceId;
    applianceTypeId: ApplianceTypeId;
    name: string;
    brandId?: BrandId;
    symptoms: SymptomId[];
};

export type Model = {
    id: string;
    label: string;
};

export type StepCursor = {
    stepId: string;
    repairId?: string;
};

// Mirrors the POST /api/company/[companyId]/availability response.
export type AvailabilityResult = {
    date: IsoString;
    /** IANA zone the start times should be displayed in. */
    timezone: string;
    durationMinutes: number;
    startTimes: IsoString[];
};

export type FormState = {
    customerDetail: CustomerDetail;
    cursor: StepCursor;
    repairs: Repair[];
    progress: number;
    error?: string;
    availability: AvailabilityResult | null;
    /** Customer agreed to a technician arriving in their chosen window. */
    arrivalConsent: boolean;
    /** The visit's start, a UTC instant picked from availability.startTimes. */
    selectedStartTime: IsoString | null;
    // if we have already seen a screen and its filter out state is true we still want to keep the screen
    seenScreen: { [key: StepId]: boolean };
};

export type FormStep = {
    id: StepId;
    label: string;
    validate: (state: FormState) => Result<string>;
    includeInFlow?: (state: FormState) => boolean;
    hasFooter: boolean;
    canSkip: boolean;
    title?: string;
    Component: React.ComponentType;
    subtitle?: string;
    errorPageId?: StepId;
    nextButtonText?: string;
    skipButtonText?: string;
};
