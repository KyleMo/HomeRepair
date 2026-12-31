"use client";

import { Button, Snackbar } from "@mui/material";
import dynamic from "next/dynamic";
import { useState } from "react";

// Loaded on first use: the button is on every page, the form rarely opened.
const BookingFormDialog = dynamic(() => import("./BookingFormDialog"), {
    ssr: false,
});

/** Opens the booking form, blank. Works on any page of the console. */
const NewBookingButton = () => {
    // Separate from `open` so the closing animation can finish before the form
    // is removed. Removing it is what makes the next one start blank.
    const [mounted, setMounted] = useState(false);
    const [open, setOpen] = useState(false);
    const [savedMessage, setSavedMessage] = useState("");
    const [savedOpen, setSavedOpen] = useState(false);

    return (
        <>
            <Button
                variant="contained"
                aria-haspopup="dialog"
                onClick={() => {
                    setMounted(true);
                    setOpen(true);
                }}
                sx={{ flexShrink: 0 }}
            >
                New Booking
            </Button>
            {mounted && (
                <BookingFormDialog
                    open={open}
                    onClose={() => setOpen(false)}
                    onExited={() => setMounted(false)}
                    onSaved={(message) => {
                        setSavedMessage(message);
                        setSavedOpen(true);
                    }}
                />
            )}
            <Snackbar
                open={savedOpen}
                autoHideDuration={4000}
                onClose={() => setSavedOpen(false)}
                message={savedMessage}
            />
        </>
    );
};

export default NewBookingButton;
