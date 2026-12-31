"use client";

import dayts from "@/lib/dayjs";
import { useOrganizations } from "@/hooks";
import {
    BOOKING_STATUSES,
    bookingFieldsSchema,
    type BookingCreate,
    type BookingFields,
    type BookingPatch,
    type CompanyBookingSummary,
} from "@/types/booking";
import {
    MAX_REPAIRS_PER_BOOKING,
    formatPhoneNumber,
    timezoneAbbreviation,
} from "@firstfix/utility/client";
import AddIcon from "@mui/icons-material/Add";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import KitchenOutlinedIcon from "@mui/icons-material/KitchenOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Typography,
    useMediaQuery,
    type Theme,
} from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { TimePicker } from "@mui/x-date-pickers/TimePicker";
import { useId, useState, type ReactNode } from "react";
import RepairFields, { type RepairDraft } from "./RepairFields";
import ScheduleWarnings from "./ScheduleWarnings";
import StatusChip from "./StatusChip";
import { useBookingOptions, useSaveBooking } from "./queries";

type Draft = Omit<BookingFields, "schedule" | "repairs"> & {
    /** Null while a picker holds something that isn't a date or time yet. */
    schedule: { date: string | null; time: string | null };
    repairs: RepairDraft[];
};

const toDraft = (booking: CompanyBookingSummary, timezone: string): Draft => {
    const start = dayts(booking.start_time).tz(timezone);
    return {
        status: booking.status,
        schedule: {
            date: start.format("YYYY-MM-DD"),
            time: start.format("HH:mm"),
        },
        address: {
            line1: booking.line1,
            line2: booking.line2,
            city: booking.city,
            state: booking.state,
            postal_code: booking.postal_code,
        },
        customer: {
            first_name: booking.customer.first_name,
            last_name: booking.customer.last_name,
            phone: formatPhoneNumber(booking.customer.phone),
            email: booking.customer.email,
        },
        repairs: booking.repairs.map((r) => ({
            key: r.id,
            id: r.id,
            company_service_id: r.company_service_id,
            appliance_brand_id: r.appliance_brand_id,
            symptom_ids: r.symptoms.map((s) => s.symptom_id),
            duration_minutes: r.duration_minutes,
            photoCount: r.photos.length,
        })),
    };
};

const newRepair = (): RepairDraft => ({
    key: crypto.randomUUID(),
    company_service_id: "",
    appliance_brand_id: null,
    symptom_ids: [],
    duration_minutes: 60,
    photoCount: 0,
});

const newDraft = (timezone: string): Draft => ({
    status: "Scheduled",
    // The time is left blank: a guess could be saved without being noticed.
    schedule: { date: dayts().tz(timezone).format("YYYY-MM-DD"), time: null },
    address: { line1: "", line2: null, city: "", state: "", postal_code: "" },
    customer: { first_name: "", last_name: "", phone: "", email: null },
    repairs: [newRepair()],
});

/** The draft as the API takes it: without the fields only the form needs. */
const toFields = (draft: Draft) => ({
    ...draft,
    repairs: draft.repairs.map(
        ({ key: _key, photoCount: _photoCount, ...repair }) => repair,
    ),
});

/** Both sides are built by toFields, so their keys are in the same order. */
const isEqual = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);

/** A white card on the form's tinted background, led by a mint icon badge. */
const Section = ({
    icon,
    title,
    hint,
    children,
}: {
    icon: ReactNode;
    title: string;
    hint?: string;
    children: ReactNode;
}) => {
    const titleId = useId();
    return (
        <Paper
            variant="outlined"
            role="group"
            aria-labelledby={titleId}
            sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
                padding: 2,
            }}
        >
            <Stack direction="row" sx={{ gap: 1.5, alignItems: "center" }}>
                <Box
                    aria-hidden
                    sx={{
                        display: "flex",
                        flexShrink: 0,
                        padding: 1,
                        borderRadius: "50%",
                        color: "primary.main",
                        backgroundColor: "primary.light",
                    }}
                >
                    {icon}
                </Box>
                <div>
                    <Typography id={titleId} variant="h2" component="h3">
                        {title}
                    </Typography>
                    {hint && (
                        <Typography variant="body2" color="text.secondary">
                            {hint}
                        </Typography>
                    )}
                </div>
            </Stack>
            {children}
        </Paper>
    );
};

type BookingFormDialogProps = {
    /** The booking to edit. Leave out to create one. */
    booking?: CompanyBookingSummary;
    open: boolean;
    onClose: () => void;
    /** Called once the exit animation is done, to unmount the form. */
    onExited: () => void;
    onSaved: (message: string) => void;
};

/**
 * The one form for a booking, whether it's being created or edited.
 *
 * Mount it per booking (`key={booking.id}`): it copies the booking into a
 * draft once, so a background refetch can't overwrite what's being typed.
 */
const BookingFormDialog = ({
    booking,
    open,
    onClose,
    onExited,
    onSaved,
}: BookingFormDialogProps) => {
    const { org, companyQuery, currentTimezone } = useOrganizations();
    const companies = org?.companies ?? [];
    // A new booking starts on the company being viewed. When that's several,
    // it has to be chosen, so none is booked for the wrong one by default.
    const [companyId, setCompanyId] = useState(
        booking?.company_id ??
            (companyQuery.length === 1 ? (companyQuery[0] ?? "") : ""),
    );
    const company = companies.find((c) => c.id === companyId);
    // The company's own clock, even when the list mixes several companies.
    const timezone = company?.timezone ?? currentTimezone;

    const [initial] = useState(() =>
        booking ? toDraft(booking, timezone) : newDraft(timezone),
    );
    const [draft, setDraft] = useState(initial);
    // The pickers keep their own text while a date is half typed, so they only
    // take a starting value. The time's day is arbitrary: only the clock is read.
    const [pickerDefaults] = useState(() => ({
        date: dayts(initial.schedule.date),
        time: initial.schedule.time
            ? dayts(`2000-01-01T${initial.schedule.time}`)
            : null,
    }));
    // Problems show once a save has been tried, then clear as they're fixed.
    const [showErrors, setShowErrors] = useState(false);

    const { data: options, error: optionsError } = useBookingOptions(companyId);
    const {
        mutate,
        reset,
        error: saveError,
        isPending,
    } = useSaveBooking(companyId, booking?.id);
    const warnings = saveError?.warnings ?? [];

    // Who and when, as saved. A new booking has neither yet.
    const summary = booking
        ? [
              `${booking.customer.first_name} ${booking.customer.last_name}`.trim(),
              dayts(booking.start_time)
                  .tz(timezone)
                  .format("ddd MMM D, h:mm A"),
          ].join(" · ")
        : (company?.name ?? "Choose a company to start");

    const titleId = useId();
    const fullScreen = useMediaQuery((theme: Theme) =>
        theme.breakpoints.down("sm"),
    );

    const before = toFields(initial);
    const after = toFields(draft);
    const allKeys = Object.keys(after) as (keyof BookingFields)[];
    const changedKeys = allKeys.filter(
        (key) => !isEqual(before[key], after[key]),
    );
    const isDirty = changedKeys.length > 0;

    // Editing only checks what changed, so an old booking with, say, a missing
    // ZIP code can still be marked done.
    const errors = new Map<string, string>();
    if (!companyId) errors.set("company", "Choose a company");
    for (const key of booking ? changedKeys : allKeys) {
        const result = bookingFieldsSchema.shape[key].safeParse(after[key]);
        for (const issue of result.error?.issues ?? []) {
            const path = [key, ...issue.path].join(".");
            if (!errors.has(path)) errors.set(path, issue.message);
        }
    }
    const errorAt = (path: string) =>
        showErrors ? errors.get(path) : undefined;
    const fieldError = (path: string) => ({
        error: !!errorAt(path),
        helperText: errorAt(path),
    });

    // A finished job's time is a record of when it happened. It has to be given
    // another status before it can be moved; the server holds to this too.
    // A new one can be entered as done, to record a job after the fact.
    const timeLocked = !!booking && draft.status === "Completed";

    const edit = (patch: Partial<Draft>) => {
        // Warnings and errors were about the previous version of the form.
        if (saveError) reset();
        setDraft((current) => ({ ...current, ...patch }));
    };
    const editStatus = (status: Draft["status"]) =>
        edit({
            status,
            // Marking it done locks the time, so put back what was there
            // rather than locking in an edit that can't be saved.
            ...(booking &&
                status === "Completed" && {
                    schedule: initial.schedule,
                    repairs: draft.repairs.map((r) => ({
                        ...r,
                        duration_minutes:
                            initial.repairs.find((i) => i.key === r.key)
                                ?.duration_minutes ?? r.duration_minutes,
                    })),
                }),
        });
    const editCompany = (id: string) => {
        setCompanyId(id);
        // Appliances, brands and symptoms belong to a company.
        edit({ repairs: [newRepair()] });
    };
    const editAddress = (patch: Partial<Draft["address"]>) =>
        edit({ address: { ...draft.address, ...patch } });
    const editCustomer = (patch: Partial<Draft["customer"]>) =>
        edit({ customer: { ...draft.customer, ...patch } });

    const { date, time } = draft.schedule;
    const save = () => {
        if (errors.size > 0) return setShowErrors(true);

        const ignoreWarnings = warnings.length > 0;
        const body = booking
            ? ({
                  ...Object.fromEntries(
                      changedKeys.map((key) => [key, after[key]]),
                  ),
                  ignoreWarnings,
              } as BookingPatch)
            : // The checks above leave no blank date or time.
              ({ ...after, ignoreWarnings } as BookingCreate);

        mutate(body, {
            onSuccess: () => {
                onSaved(
                    booking
                        ? "Booking saved"
                        : `Booking created for ${dayts(date).format("ddd MMM D")}`,
                );
                onClose();
            },
        });
    };

    // Until the appliances are touched the visit keeps the length it had.
    const lengthMinutes =
        !booking || changedKeys.includes("repairs")
            ? draft.repairs.reduce(
                  (sum, r) => sum + (r.duration_minutes || 0),
                  0,
              )
            : dayts(booking.end_time).diff(booking.start_time, "minute");
    const endsAt =
        date && time
            ? dayts
                  .utc(`${date}T${time}`)
                  .add(lengthMinutes, "minute")
                  .format("h:mm A")
            : null;

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Dialog
                open={open}
                // Only the buttons close a form with unsaved changes.
                onClose={() => !isDirty && !isPending && onClose()}
                maxWidth="sm"
                fullWidth
                fullScreen={fullScreen}
                aria-labelledby={titleId}
                slotProps={{ transition: { onExited } }}
            >
                {/* The same mint as the time block on a booking's card. */}
                <Stack
                    direction="row"
                    sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 2,
                        paddingX: 3,
                        paddingY: 2,
                        color: "primary.dark",
                        backgroundColor: "primary.light",
                    }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        <DialogTitle
                            id={titleId}
                            sx={{ padding: 0, fontWeight: 700 }}
                        >
                            {booking ? "Edit booking" : "New booking"}
                        </DialogTitle>
                        <Typography sx={{ fontWeight: 600 }}>
                            {summary}
                        </Typography>
                    </Box>
                    {booking && <StatusChip status={booking.status} onMint />}
                </Stack>
                <DialogContent
                    dividers
                    sx={{ padding: 2, backgroundColor: "background.default" }}
                >
                    <Stack
                        component="form"
                        id={`${titleId}-form`}
                        noValidate
                        onSubmit={(e) => {
                            e.preventDefault();
                            save();
                        }}
                        sx={{ gap: 2 }}
                    >
                        <Section
                            icon={<EventOutlinedIcon fontSize="small" />}
                            title="Status and time"
                            hint={
                                timeLocked
                                    ? "The date and time are locked while a job is done. Change the status to edit them."
                                    : endsAt
                                      ? `Ends at ${endsAt} ${timezoneAbbreviation(timezone, new Date(`${date}T12:00:00Z`))}. The length comes from the appliances below.`
                                      : undefined
                            }
                        >
                            <Grid container spacing={1.5}>
                                {!booking && companies.length > 1 && (
                                    <Grid size={12}>
                                        <TextField
                                            select
                                            fullWidth
                                            size="small"
                                            label="Company"
                                            value={companyId}
                                            onChange={(e) =>
                                                editCompany(e.target.value)
                                            }
                                            {...fieldError("company")}
                                        >
                                            {companies.map((c) => (
                                                <MenuItem
                                                    key={c.id}
                                                    value={c.id}
                                                >
                                                    {c.name}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    </Grid>
                                )}
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <TextField
                                        select
                                        fullWidth
                                        size="small"
                                        label="Status"
                                        // The pill is taller than a line of text;
                                        // this keeps the row of fields level.
                                        sx={{
                                            "& .MuiSelect-select": {
                                                paddingY: "6.5px",
                                            },
                                        }}
                                        value={draft.status}
                                        onChange={(e) =>
                                            editStatus(
                                                e.target
                                                    .value as Draft["status"],
                                            )
                                        }
                                    >
                                        {BOOKING_STATUSES.map((status) => (
                                            <MenuItem
                                                key={status}
                                                value={status}
                                            >
                                                <StatusChip status={status} />
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <DatePicker
                                        // Remounts to show the saved date again.
                                        key={`date-${timeLocked}`}
                                        disabled={timeLocked}
                                        label="Date"
                                        defaultValue={pickerDefaults.date}
                                        onChange={(picked, context) =>
                                            edit({
                                                schedule: {
                                                    time,
                                                    date:
                                                        picked &&
                                                        !context.validationError
                                                            ? picked.format(
                                                                  "YYYY-MM-DD",
                                                              )
                                                            : null,
                                                },
                                            })
                                        }
                                        slotProps={{
                                            textField: {
                                                size: "small",
                                                fullWidth: true,
                                                ...(errorAt(
                                                    "schedule.date",
                                                ) && {
                                                    error: true,
                                                    helperText: "Enter a date",
                                                }),
                                            },
                                        }}
                                    />
                                </Grid>
                                <Grid size={{ xs: 6, sm: 4 }}>
                                    <TimePicker
                                        key={`time-${timeLocked}`}
                                        disabled={timeLocked}
                                        label="Start time"
                                        defaultValue={pickerDefaults.time}
                                        timeSteps={{ minutes: 15 }}
                                        onChange={(picked, context) =>
                                            edit({
                                                schedule: {
                                                    date,
                                                    time:
                                                        picked &&
                                                        !context.validationError
                                                            ? picked.format(
                                                                  "HH:mm",
                                                              )
                                                            : null,
                                                },
                                            })
                                        }
                                        slotProps={{
                                            textField: {
                                                size: "small",
                                                fullWidth: true,
                                                ...(errorAt(
                                                    "schedule.time",
                                                ) && {
                                                    error: true,
                                                    helperText: "Enter a time",
                                                }),
                                            },
                                        }}
                                    />
                                </Grid>
                            </Grid>
                        </Section>

                        <Section
                            icon={<PlaceOutlinedIcon fontSize="small" />}
                            title="Service address"
                            hint={booking && "Changes this visit only."}
                        >
                            <Grid container spacing={1.5}>
                                <Grid size={{ xs: 12, sm: 8 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Street address"
                                        value={draft.address.line1}
                                        onChange={(e) =>
                                            editAddress({
                                                line1: e.target.value,
                                            })
                                        }
                                        {...fieldError("address.line1")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 4 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Apt or unit"
                                        value={draft.address.line2 ?? ""}
                                        onChange={(e) =>
                                            editAddress({
                                                line2: e.target.value || null,
                                            })
                                        }
                                        {...fieldError("address.line2")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="City"
                                        value={draft.address.city}
                                        onChange={(e) =>
                                            editAddress({
                                                city: e.target.value,
                                            })
                                        }
                                        {...fieldError("address.city")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 5, sm: 2 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="State"
                                        value={draft.address.state}
                                        onChange={(e) =>
                                            editAddress({
                                                state: e.target.value.toUpperCase(),
                                            })
                                        }
                                        slotProps={{
                                            htmlInput: { maxLength: 3 },
                                        }}
                                        {...fieldError("address.state")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 7, sm: 4 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="ZIP code"
                                        value={draft.address.postal_code}
                                        onChange={(e) =>
                                            editAddress({
                                                postal_code: e.target.value,
                                            })
                                        }
                                        slotProps={{
                                            htmlInput: { inputMode: "numeric" },
                                        }}
                                        {...fieldError("address.postal_code")}
                                    />
                                </Grid>
                            </Grid>
                        </Section>

                        <Section
                            icon={<PersonOutlinedIcon fontSize="small" />}
                            title="Customer"
                            hint={
                                booking
                                    ? "Updates this customer on all of their bookings."
                                    : "If they've booked before, their phone number links the two."
                            }
                        >
                            <Grid container spacing={1.5}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="First name"
                                        value={draft.customer.first_name}
                                        onChange={(e) =>
                                            editCustomer({
                                                first_name: e.target.value,
                                            })
                                        }
                                        {...fieldError("customer.first_name")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Last name"
                                        value={draft.customer.last_name}
                                        onChange={(e) =>
                                            editCustomer({
                                                last_name: e.target.value,
                                            })
                                        }
                                        {...fieldError("customer.last_name")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        type="tel"
                                        label="Phone"
                                        value={draft.customer.phone}
                                        onChange={(e) =>
                                            editCustomer({
                                                phone: e.target.value,
                                            })
                                        }
                                        {...fieldError("customer.phone")}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        type="email"
                                        label="Email (optional)"
                                        value={draft.customer.email ?? ""}
                                        onChange={(e) =>
                                            editCustomer({
                                                email: e.target.value || null,
                                            })
                                        }
                                        {...fieldError("customer.email")}
                                    />
                                </Grid>
                            </Grid>
                        </Section>

                        <Section
                            icon={<KitchenOutlinedIcon fontSize="small" />}
                            title="Appliances"
                        >
                            {!companyId ? (
                                <Typography color="text.secondary">
                                    Choose a company first.
                                </Typography>
                            ) : optionsError ? (
                                <Alert severity="error">
                                    Couldn&apos;t load your appliances and
                                    brands.
                                    {booking
                                        ? " You can still change everything above."
                                        : " Close this and try again."}
                                </Alert>
                            ) : options ? (
                                <>
                                    {draft.repairs.map((repair, index) => (
                                        <RepairFields
                                            key={repair.key}
                                            repair={repair}
                                            original={initial.repairs.find(
                                                (r) => r.key === repair.key,
                                            )}
                                            options={options}
                                            timeLocked={timeLocked}
                                            errorAt={(field) =>
                                                errorAt(
                                                    `repairs.${index}.${field}`,
                                                )
                                            }
                                            onChange={(next) =>
                                                edit({
                                                    repairs: draft.repairs.map(
                                                        (r) =>
                                                            r.key === next.key
                                                                ? next
                                                                : r,
                                                    ),
                                                })
                                            }
                                            onRemove={
                                                draft.repairs.length > 1
                                                    ? () =>
                                                          edit({
                                                              repairs:
                                                                  draft.repairs.filter(
                                                                      (r) =>
                                                                          r.key !==
                                                                          repair.key,
                                                                  ),
                                                          })
                                                    : undefined
                                            }
                                        />
                                    ))}
                                    {draft.repairs.length <
                                        MAX_REPAIRS_PER_BOOKING && (
                                        <Button
                                            startIcon={<AddIcon />}
                                            sx={{ alignSelf: "flex-start" }}
                                            onClick={() =>
                                                edit({
                                                    repairs: [
                                                        ...draft.repairs,
                                                        newRepair(),
                                                    ],
                                                })
                                            }
                                        >
                                            Add appliance
                                        </Button>
                                    )}
                                </>
                            ) : (
                                <Typography color="text.secondary">
                                    Loading appliances
                                </Typography>
                            )}
                        </Section>
                    </Stack>
                </DialogContent>
                {/* Outside the scrolling part, so it can't be missed. */}
                {(saveError || (showErrors && errors.size > 0)) && (
                    <Stack sx={{ paddingX: 3, paddingTop: 2 }}>
                        {warnings.length > 0 ? (
                            <ScheduleWarnings warnings={warnings} />
                        ) : (
                            <Alert severity="error">
                                {saveError?.message ??
                                    "Fix the highlighted fields to save."}
                            </Alert>
                        )}
                    </Stack>
                )}
                <DialogActions sx={{ paddingX: 3, paddingY: 2 }}>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ marginRight: "auto" }}
                    >
                        {booking
                            ? "Customers aren't notified of changes."
                            : "The customer isn't notified."}
                    </Typography>
                    <Button
                        disabled={isPending}
                        onClick={onClose}
                        sx={{ flexShrink: 0 }}
                    >
                        {isDirty ? "Discard" : "Close"}
                    </Button>
                    <Button
                        type="submit"
                        form={`${titleId}-form`}
                        variant="contained"
                        sx={{ flexShrink: 0 }}
                        loading={isPending}
                        disabled={!!booking && !isDirty}
                    >
                        {warnings.length > 0
                            ? "Save anyway"
                            : booking
                              ? "Save"
                              : "Create booking"}
                    </Button>
                </DialogActions>
            </Dialog>
        </LocalizationProvider>
    );
};

export default BookingFormDialog;
