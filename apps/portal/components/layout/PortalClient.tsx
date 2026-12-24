"use client";
import { PortalBrand, PortalCompany } from "@/models/Settings";
import ClientProvider from "@/context/ClientProvider";
import FormContextProvider from "@/context/FormContextProvider";
import SessionProvider from "@/context/SessionProvider";
import AttemptTracker from "./AttemptTracker";
import ErrorBoundary from "./ErrorBoundary";
import PortalForm from "./PortalForm";

export default function PortalHome(props: {
    company: PortalCompany;
    brands: PortalBrand[];
}) {
    return (
        <ClientProvider {...props}>
            {/* Anything that throws below shows the "please call us" screen. */}
            <ErrorBoundary phone={props.company.phone}>
                <SessionProvider>
                    <FormContextProvider>
                        {/* Renders nothing; watches the cursor and records it. */}
                        <AttemptTracker />
                        <PortalForm />
                    </FormContextProvider>
                </SessionProvider>
            </ErrorBoundary>
        </ClientProvider>
    );
}
