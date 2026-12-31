import type { BookingStatus } from "@firstfix/data/types";
import { Chip } from "@mui/material";

/** How each status is named and coloured everywhere on this page. */
export const STATUS_CHIP: Record<
    BookingStatus,
    {
        label: string;
        color: "success" | "warning" | "info" | "error" | "default";
        variant: "filled" | "outlined";
    }
> = {
    Scheduled: {
        label: "Scheduled",
        color: "default",
        variant: "filled",
    },
    InProgress: {
        label: "In progress",
        color: "warning",
        variant: "filled",
    },
    Completed: {
        label: "Done",
        color: "success",
        variant: "filled",
    },
    ReturnVisit: {
        label: "Needs return visit",
        color: "info",
        variant: "filled",
    },
    NoShow: {
        label: "No-show",
        color: "error",
        variant: "filled",
    },
    Cancelled: {
        label: "Cancelled",
        color: "default",
        variant: "outlined",
    },
};

type StatusChipProps = {
    status: BookingStatus;
    /** Set when it sits on the mint block, where the grey fill vanishes. */
    onMint?: boolean;
};

/** The status pill, as shown on a booking card, in menus and in the form. */
const StatusChip = ({ status, onMint = false }: StatusChipProps) => {
    const { label, color, variant } = STATUS_CHIP[status];
    return (
        <Chip
            size="small"
            label={label}
            color={color}
            variant={variant}
            sx={{
                flexShrink: 0,
                ...(onMint &&
                    status === "Scheduled" && {
                        backgroundColor: "background.paper",
                    }),
            }}
        />
    );
};

export default StatusChip;
