"use client";

import { useId, useState, type ReactNode } from "react";
import Stack from "@mui/material/Stack";
import {
    Box,
    ButtonBase,
    Card,
    Chip,
    Collapse,
    Link,
    Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
    formatJobTimeInterval,
    formatPhoneNumber,
} from "@homerepair/utility/client";
import type {
    BookingStatus,
    CompanyBooking,
    RepairPhotoKind,
} from "@homerepair/data/types";
import { CompanyBookingSummary } from "@/types/booking";
import dayts from "@/lib/dayjs";
import RepairPhotosLink from "./RepairPhotosLink";

type BookingCardProps = {
    // TODO: replace with the real booking type once the API is wired up.
    booking: CompanyBookingSummary;
    /** The zone the day list was grouped against — see formatInstantRange. */
    timezone?: string;
};

const STATUS_CHIP: Record<
    BookingStatus,
    {
        label: string;
        color: "success" | "warning" | "default";
        variant: "filled" | "outlined";
    }
> = {
    Scheduled: { label: "Scheduled", color: "default", variant: "filled" },
    InProgress: { label: "In progress", color: "warning", variant: "filled" },
    Completed: { label: "Done", color: "success", variant: "filled" },
    Cancelled: { label: "Cancelled", color: "default", variant: "outlined" },
};

const PHOTO_KIND_LABEL: Record<RepairPhotoKind, { one: string; many: string }> =
    {
        ModelTag: { one: "Model tag photo", many: "Model tag photos" },
        Problem: { one: "Problem photo", many: "Problem photos" },
    };

/** One label/value row in the expanded details. */
const DetailRow = ({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) => (
    <>
        <Typography variant="label" sx={{ fontSize: 12.5 }}>
            {label}
        </Typography>
        <Box sx={{ minWidth: 0, fontSize: 13.5, fontWeight: 600 }}>
            {children}
        </Box>
    </>
);

const BookingCard = ({ booking, timezone }: BookingCardProps) => {
    const chip = STATUS_CHIP[booking.status];
    // Secondary details (phone, tech, payment, photos) sit behind a chevron
    // so the list stays scannable.
    const [expanded, setExpanded] = useState(false);
    const detailsId = useId();
    // Brand in front of the appliance when the customer gave one:
    // "Samsung Refrigerator".
    const repairLabels = booking.repairs.map((r) =>
        [r.appliance_brand?.name, r.company_service.appliance_type.name]
            .filter(Boolean)
            .join(" "),
    );
    // One visit can cover several appliances: "Samsung Refrigerator, GE Oven".
    const applianceLabel = repairLabels.join(", ") || "Repair";
    const symptomLabel = booking.repairs
        .flatMap((r) => r.symptoms.map((s) => s.symptom.name))
        .join(", ");
    // One link per repair and kind: "Model tag photo", "Problem photos (3)".
    // Photos arrive sorted by kind, then sort order.
    const repairsWithPhotos = booking.repairs.filter((r) => r.photos.length);
    const photoLinks = booking.repairs.flatMap((r, i) => {
        const byKind = new Map<RepairPhotoKind, string[]>();
        for (const p of r.photos)
            byKind.set(p.kind, [...(byKind.get(p.kind) ?? []), p.url]);

        return [...byKind].map(([kind, urls]) => {
            const names = PHOTO_KIND_LABEL[kind];
            const kindLabel =
                urls.length > 1 ? `${names.many} (${urls.length})` : names.one;
            const repairLabel = repairLabels[i] ?? "Appliance";
            return {
                key: `${r.id}-${kind}`,
                urls,
                // Name the appliance only when a visit has photos for more
                // than one to tell apart.
                label:
                    repairsWithPhotos.length > 1
                        ? `${r.company_service.appliance_type.name}: ${kindLabel.toLowerCase()}`
                        : kindLabel,
                title: `${repairLabel}: ${names.many.toLowerCase()}`,
            };
        });
    });

    return (
        <Card sx={{ overflow: "hidden" }}>
            <Stack
                direction="column"
                sx={{
                    flexDirection: { sm: "row" },
                    alignItems: "stretch",
                    opacity: booking.status === "Cancelled" ? 0.6 : 1,
                }}
            >
                <Stack
                    sx={{
                        width: { sm: 150 },
                        flexShrink: 0,
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 0.25,
                        padding: 1,
                        backgroundColor: "primary.light",
                        color: "primary.dark",
                    }}
                >
                    <Chip
                        size="small"
                        label={chip.label}
                        color={chip.color}
                        variant={chip.variant}
                        sx={{
                            marginBottom: 0.5,
                            // The default grey chip vanishes on the mint block.
                            ...(chip.color === "default" &&
                                chip.variant === "filled" && {
                                    backgroundColor: "background.paper",
                                }),
                        }}
                    />
                    <Typography
                        sx={{
                            fontWeight: 700,
                            fontSize: 15,
                            textAlign: "center",
                            color: "inherit",
                        }}
                    >
                        {timezone
                            ? formatJobTimeInterval(
                                  dayts(booking.start_time),
                                  dayts(booking.end_time),
                                  timezone,
                              )
                            : "No timezone"}
                    </Typography>
                    <Typography
                        variant="label"
                        noWrap
                        sx={{ fontSize: 12, color: "inherit", opacity: 0.75 }}
                    >
                        {booking.id.slice(
                            booking.id.length - 10,
                            booking.id.length,
                        )}
                    </Typography>
                </Stack>
                <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
                    {/* The whole summary is the toggle; the chevron just says so. */}
                    <ButtonBase
                        component="div"
                        aria-expanded={expanded}
                        aria-controls={detailsId}
                        onClick={() => setExpanded((e) => !e)}
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "flex-start",
                            gap: 1,
                            padding: 2,
                            textAlign: "left",
                            "&:hover": { backgroundColor: "action.hover" },
                        }}
                    >
                        <Stack sx={{ flexGrow: 1, minWidth: 0, gap: 0.25 }}>
                            <Typography
                                sx={{ fontWeight: 700, fontSize: 17 }}
                                noWrap
                            >
                                {applianceLabel}
                            </Typography>

                            <Typography
                                variant="label"
                                noWrap
                                sx={{ fontSize: 12.5, fontWeight: 500 }}
                            >
                                {symptomLabel}
                            </Typography>

                            <Stack
                                direction={{ xs: "column", sm: "row" }}
                                spacing={{ xs: 0, sm: 1 }}
                                sx={{ minWidth: 0 }}
                            >
                                <Typography
                                    variant="label"
                                    noWrap
                                    sx={{
                                        fontWeight: 700,
                                        color: "text.primary",
                                        flexShrink: 0,
                                    }}
                                >
                                    {`${booking.customer.first_name} ${booking.customer.last_name}`}
                                </Typography>
                                <Typography
                                    variant="label"
                                    noWrap
                                    sx={{
                                        display: { xs: "none", sm: "block" },
                                        fontWeight: 400,
                                    }}
                                >
                                    ·
                                </Typography>
                                <Typography
                                    variant="label"
                                    noWrap
                                    sx={{ fontWeight: 400 }}
                                >
                                    {`${booking.line1}, ${booking.city}, ${booking.state}`}
                                </Typography>
                            </Stack>
                        </Stack>
                        <ExpandMoreIcon
                            aria-hidden
                            sx={{
                                flexShrink: 0,
                                color: "text.secondary",
                                transition: "transform 200ms",
                                transform: expanded ? "rotate(180deg)" : "none",
                            }}
                        />
                    </ButtonBase>

                    <Collapse in={expanded} id={detailsId} unmountOnExit>
                        <Box
                            sx={{
                                display: "grid",
                                gridTemplateColumns: "auto 1fr",
                                columnGap: 2,
                                rowGap: 0.75,
                                alignItems: "baseline",
                                marginX: 2,
                                marginBottom: 2,
                                paddingTop: 1.5,
                                borderTop: 1,
                                borderColor: "divider",
                            }}
                        >
                            <DetailRow label="Phone">
                                <Link
                                    href={`tel:${booking.customer.phone}`}
                                    underline="hover"
                                    sx={{ fontWeight: 600 }}
                                >
                                    {formatPhoneNumber(booking.customer.phone)}
                                </Link>
                            </DetailRow>
                            {/* TODO: technician and payment are placeholders
                                until assignment and payments exist. */}
                            <DetailRow label="Technician">
                                <Box
                                    component="span"
                                    sx={{
                                        color: "warning.main",
                                        fontWeight: 700,
                                    }}
                                >
                                    Unassigned
                                </Box>
                            </DetailRow>
                            <DetailRow label="Payment">Credit card</DetailRow>
                            {photoLinks.length > 0 && (
                                <DetailRow label="Photos">
                                    <Stack
                                        direction="row"
                                        sx={{
                                            columnGap: 1.5,
                                            rowGap: 0.25,
                                            flexWrap: "wrap",
                                        }}
                                    >
                                        {photoLinks.map(({ key, ...link }) => (
                                            <RepairPhotosLink
                                                key={key}
                                                {...link}
                                            />
                                        ))}
                                    </Stack>
                                </DetailRow>
                            )}
                        </Box>
                    </Collapse>
                </Stack>
            </Stack>
        </Card>
    );
};

export default BookingCard;
