"use client";

import { useState } from "react";
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Link,
    Stack,
    Typography,
} from "@mui/material";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

type RepairPhotosLinkProps = {
    /** Already-resolved URLs, in display order. */
    urls: string[];
    /** Link text, e.g. "Model tag photo" or "Problem photos (3)". */
    label: string;
    /** Dialog title, e.g. "Samsung Refrigerator: problem photos". */
    title: string;
};

/** A link that opens a repair's photos in a preview dialog. */
const RepairPhotosLink = ({ urls, label, title }: RepairPhotosLinkProps) => {
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const count = urls.length;
    const url = urls[index];

    const step = (by: number) => setIndex((i) => (i + by + count) % count);

    if (count === 0 || !url) return null;

    return (
        <>
            <Link
                component="button"
                type="button"
                onClick={() => {
                    setIndex(0);
                    setOpen(true);
                }}
                underline="hover"
                sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "primary.main",
                    cursor: "pointer",
                }}
            >
                <CameraAltOutlinedIcon sx={{ fontSize: 15 }} aria-hidden />
                {label}
            </Link>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                maxWidth="md"
                fullWidth
                // Arrow keys page through the photos.
                onKeyDown={(e) => {
                    if (count < 2) return;
                    if (e.key === "ArrowLeft") step(-1);
                    if (e.key === "ArrowRight") step(1);
                }}
            >
                <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
                <DialogContent>
                    <Box
                        component="img"
                        src={url}
                        alt={`${title}, photo ${index + 1} of ${count}`}
                        sx={{
                            display: "block",
                            width: "100%",
                            maxHeight: "70vh",
                            objectFit: "contain",
                            borderRadius: 1,
                            backgroundColor: "background.default",
                        }}
                    />
                </DialogContent>
                <DialogActions sx={{ paddingX: 3, paddingBottom: 2 }}>
                    {count > 1 && (
                        <Stack
                            direction="row"
                            sx={{ alignItems: "center", gap: 0.5, mr: "auto" }}
                        >
                            <IconButton
                                aria-label="Previous photo"
                                onClick={() => step(-1)}
                            >
                                <ChevronLeftIcon />
                            </IconButton>
                            <Typography variant="label" aria-live="polite">
                                {index + 1} of {count}
                            </Typography>
                            <IconButton
                                aria-label="Next photo"
                                onClick={() => step(1)}
                            >
                                <ChevronRightIcon />
                            </IconButton>
                        </Stack>
                    )}
                    <Button
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Open full size
                    </Button>
                    <Button variant="contained" onClick={() => setOpen(false)}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

export default RepairPhotosLink;
