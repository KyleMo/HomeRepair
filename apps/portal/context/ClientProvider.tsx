"use client";
import {
    PortalBrand,
    PortalCompany,
    PortalDoW,
    PortalService,
    PortalSymptom,
} from "@/models/Settings";
import { ReactNode, createContext } from "react";

export const ClientContext = createContext<{
    company: PortalCompany;
    brands: PortalBrand[];
    symptoms: PortalSymptom;
    services: PortalService;
    openDoW: PortalDoW;
} | null>(null);

const ClientProvider = (props: {
    company: PortalCompany;
    brands: PortalBrand[];
    children: ReactNode;
}) => {
    const services = props.company.company_services;
    const symptoms = services.flatMap((cs) => cs.appliance_type.symptoms);
    const openDoW = props.company.booking_setting?.days_of_the_week ?? [];

    return (
        <ClientContext.Provider
            value={{
                company: props.company,
                brands: props.brands,
                services,
                symptoms,
                openDoW,
            }}
        >
            {props.children}
        </ClientContext.Provider>
    );
};

export default ClientProvider;
