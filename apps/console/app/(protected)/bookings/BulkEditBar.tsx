"use client";

import dayts from "@/lib/dayjs";
import {
    BOOKING_STATUSES,
    type BulkBookingPatch,
    type CompanyBookingSummary,
} from "@/types/booking";
import type { BookingStatus } from "@firstfix/data/types";
import CloseIcon from "@mui/icons-material/Close";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Menu,
    MenuItem,
    Paper,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useState } from "react";
import ScheduleWarnings from "./ScheduleWarnings";
import StatusChip, { STATUS_CHIP } from "./StatusChip";
import { useBulkUpdateBookings } from "./queries";

type BulkEditBarProps = {
    /** The selected bookings that are on screen. Never empty. */
    bookings: CompanyBookingSummary[];
    /** How many bookings are on screen in all. */
    total: number;
    today: string;
    onSelectAll: () => void;
    onClear: () => void;
    /** Called with a sentence describing what was saved. */
    onSaved: (message: string) => void;
};

/** A change being confirmed in the dialog. */
type Pending =
    | { kind: "status"; status: BookingStatus }
    | { kind: "move"; date: string | null };

const countLabel = (count: number) =>
    `${count} ${count === 1 ? "booking" : "bookings"}`;

const BulkEditBar = ({
    bookings,
    total,
    today,
    onSelectAll,
    onClear,
    onSaved,
}: BulkEditBarProps) => {
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
    const [pending, setPending] = useState<Pending | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const { mutate, reset, error, isPending } = useBulkUpdateBookings();

    const warnings = error?.warnings ?? [];
    // Anything else already has an outcome, and stays on the day it happened.
    const movable = bookings.filter(
        (b) => b.status === "Scheduled" || b.status === "InProgress",
    ).length;
    const unmovable = bookings.length - movable;

    const save = (change: Pending) => {
        const patch: BulkBookingPatch = {
            ids: bookings.map((b) => b.id),
            ignoreWarnings: warnings.length > 0,
            ...(change.kind === "status"
                ? { status: change.status }
                : { date: change.date ?? undefined }),
        };

        mutate(patch, {
            onSuccess: ({ updated }) => {
                onSaved(
                    change.kind === "status"
                        ? `${countLabel(updated)} marked ${STATUS_CHIP[change.status].label.toLowerCase()}`
                        : `${countLabel(updated)} moved to ${dayts(change.date).format("ddd MMM D")}`,
                );
                setDialogOpen(false);
                onClear();
            },
            // Opens the dialog if it isn't already, to show what went wrong.
            onError: () => setDialogOpen(true),
        });
    };

    const openDialog = (change: Pending) => {
        reset();
        setPending(change);
        setDialogOpen(true);
    };

    const chooseStatus = (status: BookingStatus) => {
        setMenuAnchor(null);
        const change: Pending = { kind: "status", status };
        // Cancelling hands the time back to customers, so it asks first.
        if (status === "Cancelled") return openDialog(change);
        reset();
        setPending(change);
        save(change);
    };

    const isCancelling =
        pending?.kind === "status" && pending.status === "Cancelled";
    const title =
        pending?.kind === "move"
            ? `Move ${countLabel(movable)}`
            : isCancelling
              ? `Cancel ${countLabel(bookings.length)}?`
              : `Change ${countLabel(bookings.length)}`;
    const confirmLabel =
        warnings.length > 0
            ? "Save anyway"
            : pending?.kind === "move"
              ? "Move"
              : isCancelling
                ? `Cancel ${countLabel(bookings.length)}`
                : "Try again";

    return (
        <>
            <Paper
                elevation={6}
                role="region"
                aria-label="Edit selected bookings"
                sx={{
                    position: "sticky",
                    bottom: 16,
                    zIndex: "appBar",
                    marginTop: 2,
                    padding: 1,
                    paddingLeft: 2,
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 1,
                }}
            >
                <Typography
                    aria-live="polite"
                    sx={{ fontWeight: 700, fontSize: 15 }}
                >
                    {bookings.length} selected
                </Typography>
                {bookings.length < total && (
                    <Button size="small" onClick={onSelectAll}>
                        Select all {total}
                    </Button>
                )}
                <Stack
                    direction="row"
                    sx={{ gap: 1, marginLeft: "auto", alignItems: "center" }}
                >
                    <Button
                        variant="contained"
                        aria-haspopup="menu"
                        aria-expanded={!!menuAnchor}
                        endIcon={<ExpandMoreIcon />}
                        loading={isPending && !dialogOpen}
                        loadingPosition="end"
                        onClick={(e) => setMenuAnchor(e.currentTarget)}
                    >
                        Set status
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<EventOutlinedIcon />}
                        disabled={movable === 0 || isPending}
                        onClick={() => openDialog({ kind: "move", date: null })}
                    >
                        Move day
                    </Button>
                    <Tooltip title="Clear selection">
                        <IconButton
                            aria-label="Clear selection"
                            onClick={onClear}
                        >
                            <CloseIcon />
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Paper>

            <Menu
                anchorEl={menuAnchor}
                open={!!menuAnchor}
                onClose={() => setMenuAnchor(null)}
            >
                {BOOKING_STATUSES.map((status) => (
                    <MenuItem key={status} onClick={() => chooseStatus(status)}>
                        <StatusChip status={status} />
                    </MenuItem>
                ))}
            </Menu>

            <Dialog
                open={dialogOpen}
                onClose={() => !isPending && setDialogOpen(false)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
                <DialogContent>
                    <Stack sx={{ gap: 2, paddingTop: 1 }}>
                        {pending?.kind === "move" && (
                            <>
                                <Typography>
                                    Each job keeps its time of day.
                                    {unmovable > 0 &&
                                        ` ${countLabel(unmovable)} will stay put, because only scheduled and in progress jobs can move.`}
                                </Typography>
                                <DatePicker
                                    label="New day"
                                    minDate={dayts(today)}
                                    onChange={(picked, context) => {
                                        // A new day needs checking afresh.
                                        reset();
                                        setPending({
                                            kind: "move",
                                            date:
                                                picked &&
                                                !context.validationError
                                                    ? picked.format(
                                                          "YYYY-MM-DD",
                                                      )
                                                    : null,
                                        });
                                    }}
                                />
                            </>
                        )}
                        {isCancelling && (
                            <Typography>
                                Their times open up for new bookings. Customers
                                aren&apos;t notified, so let them know yourself.
                            </Typography>
                        )}
                        {warnings.length > 0 ? (
                            <ScheduleWarnings warnings={warnings} />
                        ) : (
                            error && (
                                <Alert severity="error">{error.message}</Alert>
                            )
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ paddingX: 3, paddingBottom: 2 }}>
                    <Button
                        disabled={isPending}
                        onClick={() => setDialogOpen(false)}
                    >
                        Go back
                    </Button>
                    <Button
                        variant="contained"
                        color={isCancelling ? "error" : "primary"}
                        loading={isPending}
                        disabled={
                            !pending ||
                            (pending.kind === "move" && !pending.date)
                        }
                        onClick={() => pending && save(pending)}
                    >
                        {confirmLabel}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

export default BulkEditBar;
