"use client";

import { useId, useState, type ReactNode } from "react";
import Stack from "@mui/material/Stack";
import {
    Box,
    ButtonBase,
    Card,
    Checkbox,
    Collapse,
    IconButton,
    Link,
    Tooltip,
    Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
    formatJobTimeInterval,
    formatPhoneNumber,
} from "@firstfix/utility/client";
import type { RepairPhotoKind } from "@firstfix/data/types";
import { CompanyBookingSummary } from "@/types/booking";
import dayts from "@/lib/dayjs";
import RepairPhotosLink from "./RepairPhotosLink";
import StatusChip from "./StatusChip";

type BookingCardProps = {
    booking: CompanyBookingSummary;
    /** The zone the day list was grouped against — see formatInstantRange. */
    timezone?: string;
    selected: boolean;
    onSelectedChange: (selected: boolean) => void;
    onEdit: () => void;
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

const BookingCard = ({
    booking,
    timezone,
    selected,
    onSelectedChange,
    onEdit,
}: BookingCardProps) => {
    const customerName = `${booking.customer.first_name} ${booking.customer.last_name}`;
    // The controls stay at full strength: a cancelled booking is still editable.
    const fade = { opacity: booking.status === "Cancelled" ? 0.6 : 1 };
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
        <Card
            sx={{
                overflow: "hidden",
                ...(selected && { borderColor: "primary.main" }),
            }}
        >
            <Stack
                direction="column"
                sx={{
                    flexDirection: { sm: "row" },
                    alignItems: "stretch",
                }}
            >
                {/* Wraps the tinted block so the checkbox can centre on it
                    without fading along with a cancelled booking. */}
                <Box
                    sx={{
                        position: "relative",
                        display: "flex",
                        flexShrink: 0,
                        width: { sm: 208 },
                    }}
                >
                    <Checkbox
                        size="small"
                        checked={selected}
                        onChange={(e) => onSelectedChange(e.target.checked)}
                        slotProps={{
                            input: {
                                "aria-label": `Select ${customerName}'s booking`,
                            },
                        }}
                        sx={{
                            position: "absolute",
                            top: "50%",
                            left: 0,
                            transform: "translateY(-50%)",
                            zIndex: 1,
                        }}
                    />
                    <Stack
                        sx={{
                            flexGrow: 1,
                            minWidth: 0,
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 0.25,
                            padding: 1,
                            // Room for the checkbox; matched on the right on
                            // phones, where the block spans the card.
                            paddingLeft: 5,
                            paddingRight: { xs: 5, sm: 1 },
                            backgroundColor: "primary.light",
                            color: "primary.dark",
                            ...fade,
                        }}
                    >
                        <Box sx={{ marginBottom: 0.5 }}>
                            <StatusChip status={booking.status} onMint />
                        </Box>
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
                            sx={{
                                fontSize: 12,
                                color: "inherit",
                                opacity: 0.75,
                            }}
                        >
                            {booking.id.slice(
                                booking.id.length - 10,
                                booking.id.length,
                            )}
                        </Typography>
                    </Stack>
                </Box>
                <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
                    {/* The whole summary is the toggle; the chevron just says so. */}
                    <Stack direction="row" sx={{ alignItems: "stretch" }}>
                        <ButtonBase
                            component="div"
                            aria-expanded={expanded}
                            aria-controls={detailsId}
                            onClick={() => setExpanded((e) => !e)}
                            sx={{
                                ...fade,
                                flexGrow: 1,
                                minWidth: 0,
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
                                        {customerName}
                                    </Typography>
                                    <Typography
                                        variant="label"
                                        noWrap
                                        sx={{
                                            display: {
                                                xs: "none",
                                                sm: "block",
                                            },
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
                                    transform: expanded
                                        ? "rotate(180deg)"
                                        : "none",
                                }}
                            />
                        </ButtonBase>
                        <Tooltip title="Edit booking">
                            <IconButton
                                aria-label={`Edit ${customerName}'s booking`}
                                onClick={onEdit}
                                sx={{ alignSelf: "center", marginRight: 1.5 }}
                            >
                                <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Stack>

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
