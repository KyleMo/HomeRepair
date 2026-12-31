import Stack from "@mui/material/Stack";
import { formatBookingDate } from "@firstfix/utility/client";
import { Checkbox, Typography } from "@mui/material";
import BookingCard from "./BookingCard";
import { CompanyBookingDay, CompanyBookingSummary } from "@/types/booking";
import dayjs from "@/lib/dayjs";

type BookingDateContainerProps = {
    bookingDay: CompanyBookingDay;
    /** The zone the server bucketed these days against. */
    timezone?: string;
    selectedIds: ReadonlySet<string>;
    onSelectedChange: (ids: string[], selected: boolean) => void;
    onEdit: (booking: CompanyBookingSummary) => void;
};

// Booking date is passed over as UTC and is convert to the local time - its assumed the company we are viewing
const BookingDateContainer = ({
    bookingDay,
    timezone,
    selectedIds,
    onSelectedChange,
    onEdit,
}: BookingDateContainerProps) => {
    const today = dayjs().tz(timezone);
    const isToday = bookingDay.date === today.format("YYYY-MM-DD");
    const isTomorrow =
        bookingDay.date === today.add(1, "day").format("YYYY-MM-DD");

    const bookingDayCount = bookingDay.bookings.length;
    let bookingDateString = formatBookingDate(bookingDay.date);
    if (isToday)
        bookingDateString = "Today, " + formatBookingDate(bookingDay.date);
    else if (isTomorrow)
        bookingDateString = "Tomorrow, " + formatBookingDate(bookingDay.date);

    const ids = bookingDay.bookings.map((b) => b.id);
    const selectedCount = ids.filter((id) => selectedIds.has(id)).length;

    return (
        <Stack sx={{ gap: 1 }}>
            <Stack
                direction="row"
                sx={{
                    alignItems: "center",
                    gap: 1,
                    backgroundColor: "background.default",
                }}
            >
                <Checkbox
                    size="small"
                    checked={selectedCount === ids.length}
                    indeterminate={
                        selectedCount > 0 && selectedCount < ids.length
                    }
                    onChange={(e) => onSelectedChange(ids, e.target.checked)}
                    slotProps={{
                        input: {
                            "aria-label": `Select all bookings on ${bookingDateString}`,
                        },
                    }}
                />
                <Typography sx={{ fontWeight: 700, fontSize: 17 }} noWrap>
                    {bookingDateString}
                </Typography>
                <Typography variant="label" noWrap>
                    {bookingDayCount}{" "}
                    {bookingDayCount === 1 ? "booking" : "bookings"}
                </Typography>
            </Stack>

            <Stack sx={{ gap: 1 }}>
                {bookingDay.bookings.map((b) => {
                    return (
                        <BookingCard
                            key={b.id}
                            booking={b}
                            timezone={timezone}
                            selected={selectedIds.has(b.id)}
                            onSelectedChange={(selected) =>
                                onSelectedChange([b.id], selected)
                            }
                            onEdit={() => onEdit(b)}
                        />
                    );
                })}
            </Stack>
        </Stack>
    );
};

export default BookingDateContainer;
