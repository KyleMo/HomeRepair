import {
    FormState,
    FormStep,
    StepCursor,
    StepId,
    Screen,
    isValidEmail,
    isValidUsPhone,
} from "@/models/Form";
import BrandSelection from "@/components/steps/BrandSelection";
import ApplianceSelection from "@/components/steps/ApplianceSelection";
import DateSelect from "@/components/steps/DateSelect";
import IssueSelection from "@/components/steps/SymptomSelection";
import Confirm from "@/components/steps/Success";
import SnapModelTag from "@/components/steps/SnapModelTag";
import ConfirmBooking from "@/components/steps/ConfirmBooking";
import AddressInput from "@/components/steps/AddressInput";
import { submitBooking } from "@/lib/submitBooking";

export const FIRST_FORM_STEP_ID: StepId = "hr_appliance";
export const SUCCESS_STEP_ID: StepId = "hr_success_step";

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
            const { street, city, state: region, zipcode } =
                state.customerDetail.address;
            // Same requirements as the book route, so an address that passes
            // here can't fail at the very last step.
            if (street.trim() === "" || city.trim() === "" || region === "")
                return {
                    success: false,
                    error: "Please pick a full street address",
                };
            if (!/(^\d{5}$)|(^\d{5}-\d{4}$)/.test(zipcode)) {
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
        submit: submitBooking,
        hasFooter: true,
        canSkip: false,
        nextButtonText: "Confirm Booking",
    },
    {
        id: SUCCESS_STEP_ID,
        label: "Success",
        Component: Confirm,
        validate: () => {
            return { success: true, value: "ok" };
        },
        // Last screen — nothing to continue to.
        hasFooter: false,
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
