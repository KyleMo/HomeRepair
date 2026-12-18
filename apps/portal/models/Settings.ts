import { CompanyBranding, Prisma } from "@homerepair/data/types";

export type PortalBrandConfig = CompanyBranding & {
    company_name: string;
};

export const portalCompanySelect = (companyId: string) =>
    ({
        id: true,
        name: true,
        phone: true,
        organization: { select: { phone: true } },
        booking_setting: {
            select: {
                days_of_the_week: true,
            },
        },
        brand_setting: {
            select: {
                primary_color: true,
                secondary_color: true,
                selected_fill: true,
                selected_text: true,
                body_text: true,
                button_text: true,
                page_background: true,
                corner_radius: true,
                font: true,
                logo_url: true,
            },
        },
        company_services: {
            where: { enabled: true },
            select: {
                id: true,
                appliance_type: {
                    select: {
                        id: true,
                        name: true,
                        symptoms: {
                            where: {
                                OR: [
                                    { company_id: null },
                                    { company_id: companyId },
                                ],
                                symptom_rules: {
                                    none: {
                                        company_id: companyId,
                                        rule: "Disabled",
                                    },
                                },
                            },
                            select: {
                                id: true,
                                name: true,
                                description: true,
                                brand_id: true,
                                appliance_type_id: true,
                            },
                        },
                    },
                },
            },
        },
    }) satisfies Prisma.CompanySelect;

export type PortalCompany = Prisma.CompanyGetPayload<{
    select: ReturnType<typeof portalCompanySelect>;
}>;

/**
 * Brands the portal offers: system defaults plus the company's own. A separate
 * query from the company select, since system brands aren't related to it.
 */
export const portalBrandsWhere = (companyId: string) =>
    ({
        OR: [{ company_id: null }, { company_id: companyId }],
    }) satisfies Prisma.BrandWhereInput;

export type PortalBrand = { id: string; name: string };

export type PortalService = PortalCompany["company_services"];
export type PortalSymptom = PortalService[number]["appliance_type"]["symptoms"];
export type PortalDoW = NonNullable<
    PortalCompany["booking_setting"]
>["days_of_the_week"];

export type ColorField =
    | "primary_color"
    | "secondary_color"
    | "selected_fill"
    | "selected_text"
    | "body_text"
    | "button_text"
    | "page_background";

export type ApplianceTypeId = string;
export type CompanyServiceId = string;
