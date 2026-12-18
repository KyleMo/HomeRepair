"use client";
import { FormAction, FormState, defaultCustomerDetail } from "@/models/Form";
import {
    createContext,
    useCallback,
    useReducer,
    type Dispatch,
    type ReactNode,
} from "react";
import { formReducer } from "./FormReducer";
import { usePortalSession } from "./hooks";
import { FIRST_FORM_STEP_ID } from "@/components/steps/registry";

export const FormContext = createContext<{
    form: FormState;
    dispatch: Dispatch<FormAction>;
} | null>(null);

const FormContextProvider = ({ children }: { children: ReactNode }) => {
    const { getSession, init, touch } = usePortalSession();
    const [form, rawDispatch] = useReducer(formReducer, {
        cursor: { stepId: FIRST_FORM_STEP_ID },
        availability: null,
        arrivalConsent: false,
        selectedStartTime: null,
        availabilityDay: null,
        notice: null,
        booking: null,
        progress: 0,
        repairs: [],
        customerDetail: defaultCustomerDetail,
        seenScreen: {},
    });

    const dispatch = useCallback(
        (action: FormAction) => {
            const session = getSession();
            if (!session) init();
            else touch();
            rawDispatch(action);
        },
        [getSession, init, touch],
    );

    return (
        <FormContext.Provider value={{ form, dispatch }}>
            {children}
        </FormContext.Provider>
    );
};

export default FormContextProvider;
