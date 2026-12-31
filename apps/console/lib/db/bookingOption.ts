import type { BookingOptions } from "@/types/booking";
import { CompanyId } from "@/types/organization";
import { prisma } from "@firstfix/data";

/**
 * The appliances, brands and symptoms a company's bookings can use.
 *
 * Switched-off services and symptoms are included and flagged rather than
 * dropped: a booking made before one was switched off still refers to it.
 */
export const getBookingOptions = async (
    companyId: CompanyId,
): Promise<BookingOptions> => {
    const systemOrOwn = {
        OR: [{ company_id: null }, { company_id: companyId }],
    };

    const [services, brands, symptoms] = await Promise.all([
        prisma.companyService.findMany({
            where: { company_id: companyId },
            select: {
                id: true,
                enabled: true,
                appliance_type_id: true,
                appliance_type: {
                    select: { name: true, default_job_duration_minutes: true },
                },
                duration_overrides: {
                    select: {
                        duration_minutes: true,
                        brand_id: true,
                        symptom_id: true,
                    },
                },
            },
            orderBy: { appliance_type: { name: "asc" } },
        }),
        prisma.brand.findMany({
            where: systemOrOwn,
            select: { id: true, name: true },
            orderBy: { name: "asc" },
        }),
        prisma.symptom.findMany({
            where: systemOrOwn,
            select: {
                id: true,
                name: true,
                appliance_type_id: true,
                brand_id: true,
                symptom_rules: {
                    where: { company_id: companyId, rule: "Disabled" },
                    select: { id: true },
                },
            },
            orderBy: { name: "asc" },
        }),
    ]);

    return {
        services: services.map(({ appliance_type, ...service }) => ({
            ...service,
            name: appliance_type.name,
            default_duration_minutes:
                appliance_type.default_job_duration_minutes,
        })),
        brands,
        symptoms: symptoms.map(({ symptom_rules, ...symptom }) => ({
            ...symptom,
            enabled: symptom_rules.length === 0,
        })),
    };
};
