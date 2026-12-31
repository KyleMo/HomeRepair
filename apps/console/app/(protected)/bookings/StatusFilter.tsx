"use client";

import { BOOKING_STATUSES } from "@/types/booking";
import type { BookingStatus } from "@firstfix/data/types";
import FilterListIcon from "@mui/icons-material/FilterList";
import { Checkbox, Divider, Menu, MenuItem, Stack } from "@mui/material";
import { useState } from "react";
import FilterButton from "./FilterButton";
import StatusChip, { STATUS_CHIP } from "./StatusChip";

/** More pills than this and the button gives a count instead. */
const MAX_PILLS = 2;

type StatusFilterProps = {
    /** The statuses to show. Empty means all of them. */
    value: BookingStatus[];
    onChange: (value: BookingStatus[]) => void;
};

const StatusFilter = ({ value, onChange }: StatusFilterProps) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);

    const toggle = (status: BookingStatus) => {
        const next = BOOKING_STATUSES.filter((s) =>
            s === status ? !value.includes(s) : value.includes(s),
        );
        // Every status ticked is the same as no filter.
        onChange(next.length === BOOKING_STATUSES.length ? [] : next);
    };

    const names = value.map((s) => STATUS_CHIP[s].label).join(", ");

    return (
        <>
            <FilterButton
                aria-haspopup="menu"
                aria-expanded={!!anchor}
                aria-label={`Status: ${names || "All statuses"}`}
                startIcon={<FilterListIcon />}
                onClick={(e) => setAnchor(e.currentTarget)}
            >
                {value.length === 0 ? (
                    "All statuses"
                ) : value.length <= MAX_PILLS ? (
                    <Stack component="span" direction="row" sx={{ gap: 0.5 }}>
                        {value.map((status) => (
                            <StatusChip key={status} status={status} />
                        ))}
                    </Stack>
                ) : (
                    `${value.length} statuses`
                )}
            </FilterButton>
            <Menu
                anchorEl={anchor}
                open={!!anchor}
                onClose={() => setAnchor(null)}
                slotProps={{ paper: { sx: { marginTop: 1, minWidth: 220 } } }}
            >
                <MenuItem
                    selected={value.length === 0}
                    onClick={() => {
                        onChange([]);
                        setAnchor(null);
                    }}
                    sx={{ fontWeight: 600 }}
                >
                    All statuses
                </MenuItem>
                <Divider />
                {/* Stays open, so several can be ticked in one go. */}
                {BOOKING_STATUSES.map((status) => (
                    <MenuItem
                        key={status}
                        role="menuitemcheckbox"
                        aria-checked={value.includes(status)}
                        onClick={() => toggle(status)}
                        sx={{ gap: 1 }}
                    >
                        {/* Drawn only: the menu item is the control. */}
                        <Checkbox
                            size="small"
                            checked={value.includes(status)}
                            disableRipple
                            tabIndex={-1}
                            slotProps={{ input: { "aria-hidden": true } }}
                            sx={{ padding: 0, pointerEvents: "none" }}
                        />
                        <StatusChip status={status} />
                    </MenuItem>
                ))}
            </Menu>
        </>
    );
};

export default StatusFilter;
