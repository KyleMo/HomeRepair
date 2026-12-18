import PortalBase from "@/components/layout/PortalBase";
import PortalClient from "@/components/layout/PortalClient";
import PortalUnavailable from "@/components/layout/PortalUnavailable";
import { portalCompanySelect } from "@/models/Settings";
import { DEFAULT_COMPANY_BRANDING, prisma } from "@homerepair/data";

export default async function PortalPage({
    searchParams,
}: {
    searchParams: Promise<{ clientId?: string | string[] }>;
}) {
    const clientId = (await searchParams).clientId;

    if (!clientId || Array.isArray(clientId))
        return (
            <PortalBase>
                <PortalUnavailable error="Failed to get client ID" />
            </PortalBase>
        );

    const company = await prisma.company
        .findUnique({
            where: { id: clientId },
            // use a defined select so we can derive the typings for it
            select: portalCompanySelect(clientId),
        })
        // A DB failure lands on the same fallback as a missing company rather
        // than crashing the iframe.
        .catch((error) => {
            console.error("[portal] failed to load company", error);
            return null;
        });

    if (!company) {
        return (
            <PortalBase>
                <PortalUnavailable error="Unable to find company" />
            </PortalBase>
        );
    }

    return (
        <PortalBase
            brandSettings={{
                company_name: company.name,
                ...(company.brand_setting ?? DEFAULT_COMPANY_BRANDING),
            }}
        >
            <PortalClient company={company} />
        </PortalBase>
    );
}
