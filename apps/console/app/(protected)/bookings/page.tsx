"use client";
import { useOrganizations } from "@/hooks";
import PageLayout from "@/components/PageLayout";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Stack from "@mui/material/Stack";
import { Alert, Snackbar, TextField, Typography } from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { useState } from "react";
import BookingDateContainer from "./BookingDateContainer";
import BookingFormDialog from "./BookingFormDialog";
import BulkEditBar from "./BulkEditBar";
import DateRangeFilter, {
    resolveDateRange,
    type DateRangeValue,
} from "./DateRangeFilter";
import StatusFilter from "./StatusFilter";
import { BOOKINGS_QUERY_KEY } from "./queries";
import { BookingsResponse, CompanyBookingSummary } from "@/types/booking";
import dayts from "@/lib/dayjs";
import type { BookingStatus } from "@firstfix/data/types";

const Bookings = () => {
    const { org, companyQuery, currentTimezone } = useOrganizations();
    const [statuses, setStatuses] = useState<BookingStatus[]>([]);
    const [dateRange, setDateRange] = useState<DateRangeValue>("upcoming");
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
        new Set(),
    );
    const [editing, setEditing] = useState<CompanyBookingSummary | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [savedMessage, setSavedMessage] = useState("");
    const [savedOpen, setSavedOpen] = useState(false);

    const today = dayts().tz(currentTimezone).format("YYYY-MM-DD");
    const { from, to } = resolveDateRange(dateRange, today);

    const {
        data: bookingResponse,
        isLoading,
        isFetching,
        error,
    } = useQuery<BookingsResponse | undefined>({
        queryKey: [
            BOOKINGS_QUERY_KEY,
            org?.id,
            companyQuery,
            statuses,
            from,
            to,
        ],
        // Keeps the list (and what's ticked) in place while it refreshes.
        placeholderData: keepPreviousData,
        queryFn: async () => {
            if (!org) {
                console.warn("Organization is not defined");
                return undefined;
            }

            const urlSearchParams = new URLSearchParams();

            companyQuery.forEach((id) =>
                urlSearchParams.append("companyIds", id),
            );
            statuses.forEach((status) =>
                urlSearchParams.append("status", status),
            );

            if (from) urlSearchParams.append("from", from);
            if (to) urlSearchParams.append("to", to);

            const bookingResponse = await fetch(
                `/api/organization/${org.id}/booking?${urlSearchParams}`,
            );

            if (!bookingResponse.ok)
                throw new Error(
                    `Failed to load bookings (${bookingResponse.status})`,
                );

            return (await bookingResponse.json()) as BookingsResponse;
        },
    });

    const timezone = bookingResponse?.timezone;
    const bookingDays = bookingResponse?.days ?? [];
    const bookings = bookingDays.flatMap((day) => day.bookings);
    const totalBookings = bookings.length;
    // Only what's on screen counts as selected, so a filter change can't leave
    // hidden bookings to be edited by accident.
    const selectedBookings = bookings.filter((b) => selectedIds.has(b.id));

    const handleSelectedChange = (ids: string[], selected: boolean) =>
        setSelectedIds((current) => {
            const next = new Set(current);
            for (const id of ids)
                if (selected) next.add(id);
                else next.delete(id);
            return next;
        });

    const handleSaved = (message: string) => {
        setSavedMessage(message);
        setSavedOpen(true);
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <PageLayout
                title="Bookings"
                subtitle={`${totalBookings} ${totalBookings === 1 ? "booking" : "bookings"}`}
                isLoading={isLoading || isFetching}
            >
                <Stack
                    direction="row"
                    sx={{ gap: 1.5, alignItems: "center", flexWrap: "wrap" }}
                >
                    <TextField
                        size="small"
                        placeholder="Search customer, address, model..."
                        sx={{ display: { xs: "none", md: "block" } }}
                    />
                    <DateRangeFilter
                        value={dateRange}
                        onChange={setDateRange}
                        today={today}
                    />
                    <StatusFilter value={statuses} onChange={setStatuses} />
                </Stack>
                <Stack spacing={2} sx={{ marginTop: 2 }}>
                    {error && (
                        <Alert severity="error">
                            Couldn&apos;t load bookings. Refresh to try again.
                        </Alert>
                    )}
                    {bookingResponse?.truncated && (
                        <Alert severity="info">
                            Showing the first {totalBookings} bookings. Choose a
                            shorter date range to see the rest.
                        </Alert>
                    )}
                    {bookingResponse && totalBookings === 0 && (
                        <Typography
                            color="text.secondary"
                            sx={{ paddingY: 6, textAlign: "center" }}
                        >
                            No bookings match these dates and filters.
                        </Typography>
                    )}
                    {bookingDays.map((bd) => (
                        <BookingDateContainer
                            bookingDay={bd}
                            key={bd.date}
                            timezone={timezone}
                            selectedIds={selectedIds}
                            onSelectedChange={handleSelectedChange}
                            onEdit={(booking) => {
                                setEditing(booking);
                                setEditOpen(true);
                            }}
                        />
                    ))}
                </Stack>

                {selectedBookings.length > 0 && (
                    <BulkEditBar
                        bookings={selectedBookings}
                        total={totalBookings}
                        today={today}
                        onSelectAll={() =>
                            setSelectedIds(new Set(bookings.map((b) => b.id)))
                        }
                        onClear={() => setSelectedIds(new Set())}
                        onSaved={handleSaved}
                    />
                )}
            </PageLayout>

            {editing && (
                <BookingFormDialog
                    key={editing.id}
                    booking={editing}
                    open={editOpen}
                    onClose={() => setEditOpen(false)}
                    onExited={() => setEditing(null)}
                    onSaved={handleSaved}
                />
            )}

            <Snackbar
                open={savedOpen}
                autoHideDuration={4000}
                onClose={() => setSavedOpen(false)}
                message={savedMessage}
            />
        </LocalizationProvider>
    );
};

export default Bookings;
