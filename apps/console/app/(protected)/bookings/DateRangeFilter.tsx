"use client";

import { addCalendarDays } from "@/lib/dayjs";
import dayts from "@/lib/dayjs";
import FilterChip from "@/components/FilterChip";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import { Popover, Stack, Typography } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useState } from "react";
import FilterButton from "./FilterButton";

/** Inclusive "YYYY-MM-DD" dates; null leaves that end open. */
export type DateRange = { from: string | null; to: string | null };

const PRESETS = {
    upcoming: {
        label: "Today onward",
        range: (today: string) => ({ from: today, to: null }),
    },
    today: {
        label: "Today",
        range: (today: string) => ({ from: today, to: today }),
    },
    next7: {
        label: "Next 7 days",
        range: (today: string) => ({
            from: today,
            to: addCalendarDays(today, 6),
        }),
    },
    next30: {
        label: "Next 30 days",
        range: (today: string) => ({
            from: today,
            to: addCalendarDays(today, 29),
        }),
    },
    last7: {
        label: "Last 7 days",
        range: (today: string) => ({
            from: addCalendarDays(today, -6),
            to: today,
        }),
    },
    last30: {
        label: "Last 30 days",
        range: (today: string) => ({
            from: addCalendarDays(today, -29),
            to: today,
        }),
    },
} satisfies Record<
    string,
    { label: string; range: (today: string) => DateRange }
>;

type Preset = keyof typeof PRESETS;

/**
 * A preset is kept by name, not as the dates it means right now, so "Today"
 * is still today when the tab is left open overnight or the company changes.
 */
export type DateRangeValue = Preset | DateRange;

export const resolveDateRange = (
    value: DateRangeValue,
    today: string,
): DateRange =>
    typeof value === "string" ? PRESETS[value].range(today) : value;

const describe = (value: DateRangeValue, today: string): string => {
    if (typeof value === "string") return PRESETS[value].label;

    const thisYear = today.slice(0, 4);
    const format = (date: string) =>
        dayts(date).format(date.startsWith(thisYear) ? "MMM D" : "MMM D, YYYY");

    const { from, to } = value;
    if (from && to)
        return from === to ? format(from) : `${format(from)} – ${format(to)}`;
    if (from) return `From ${format(from)}`;
    if (to) return `Up to ${format(to)}`;
    return "All dates";
};

type DateRangeFilterProps = {
    value: DateRangeValue;
    onChange: (value: DateRangeValue) => void;
    /** Today in the zone the list is shown in. */
    today: string;
};

const DateRangeFilter = ({ value, onChange, today }: DateRangeFilterProps) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const range = resolveDateRange(value, today);

    const setEnd = (end: keyof DateRange, date: string | null) => {
        const next = { ...range, [end]: date };
        // Picking past the other end moves it along instead of asking for a
        // range that can't match anything.
        if (next.from && next.to && next.from > next.to)
            next[end === "from" ? "to" : "from"] = date;
        onChange(next);
    };

    return (
        <>
            <FilterButton
                aria-haspopup="dialog"
                aria-expanded={!!anchor}
                startIcon={<CalendarMonthOutlinedIcon />}
                onClick={(e) => setAnchor(e.currentTarget)}
            >
                {describe(value, today)}
            </FilterButton>
            <Popover
                open={!!anchor}
                anchorEl={anchor}
                onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                slotProps={{
                    paper: {
                        role: "dialog",
                        "aria-label": "Choose dates",
                        sx: { marginTop: 1, padding: 2, width: 400 },
                    },
                }}
            >
                <Stack sx={{ gap: 2 }}>
                    <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
                        {(Object.keys(PRESETS) as Preset[]).map((preset) => (
                            <FilterChip
                                key={preset}
                                label={PRESETS[preset].label}
                                selected={value === preset}
                                onClick={() => {
                                    onChange(preset);
                                    setAnchor(null);
                                }}
                                sx={{ height: 34, fontSize: 13.5 }}
                            />
                        ))}
                    </Stack>
                    <Stack
                        direction={{ xs: "column", sm: "row" }}
                        sx={{ gap: 1.5 }}
                    >
                        {(["from", "to"] as const).map((end) => {
                            const date = range[end];
                            return (
                                <DatePicker
                                    key={end}
                                    label={end === "from" ? "From" : "To"}
                                    value={date ? dayts(date) : null}
                                    onChange={(picked, context) => {
                                        // Fires on every keystroke; wait for
                                        // a whole date.
                                        if (context.validationError) return;
                                        if (picked && picked.year() < 2000)
                                            return;
                                        setEnd(
                                            end,
                                            picked?.format("YYYY-MM-DD") ??
                                                null,
                                        );
                                    }}
                                    slotProps={{
                                        textField: {
                                            size: "small",
                                            fullWidth: true,
                                        },
                                        field: { clearable: true },
                                    }}
                                />
                            );
                        })}
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                        Clear a date to leave that end open.
                    </Typography>
                </Stack>
            </Popover>
        </>
    );
};

export default DateRangeFilter;
