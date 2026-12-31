"use client";

import type { BookingFields, BookingOptions } from "@/types/booking";
import { resolveRepairDuration } from "@firstfix/utility/client";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import {
    Autocomplete,
    Button,
    Grid,
    InputAdornment,
    MenuItem,
    Paper,
    TextField,
    Typography,
} from "@mui/material";

export type RepairDraft = BookingFields["repairs"][number] & {
    /** Stable React key; new repairs have no id yet. */
    key: string;
    photoCount: number;
};

type RepairFieldsProps = {
    repair: RepairDraft;
    /** As it was when the form opened. Undefined for one being added. */
    original?: RepairDraft;
    options: BookingOptions;
    /** The visit's length is settled, so edits here don't change it. */
    timeLocked: boolean;
    errorAt: (field: string) => string | undefined;
    onChange: (repair: RepairDraft) => void;
    /** Undefined when this is the only appliance, which can't be removed. */
    onRemove?: () => void;
};

const RepairFields = ({
    repair,
    original,
    options,
    timeLocked,
    errorAt,
    onChange,
    onRemove,
}: RepairFieldsProps) => {
    // Switched-off choices stay available to a booking already using them.
    const services = options.services.filter(
        (s) => s.enabled || s.id === original?.company_service_id,
    );
    const applianceTypeId = options.services.find(
        (s) => s.id === repair.company_service_id,
    )?.appliance_type_id;

    const symptomsFor = (typeId: string | undefined, brandId: string | null) =>
        options.symptoms.filter(
            (s) =>
                s.appliance_type_id === typeId &&
                (s.brand_id === null || s.brand_id === brandId) &&
                (s.enabled || original?.symptom_ids.includes(s.id)),
        );
    const symptoms = symptomsFor(applianceTypeId, repair.appliance_brand_id);

    /**
     * Applies a change, drops symptoms that no longer fit the appliance or
     * brand, and sets the time to the shop's usual for the result. The time
     * can still be typed over afterwards.
     */
    const change = (patch: Partial<RepairDraft>) => {
        const next = { ...repair, ...patch };
        const service = options.services.find(
            (s) => s.id === next.company_service_id,
        );
        const allowed = symptomsFor(
            service?.appliance_type_id,
            next.appliance_brand_id,
        );
        next.symptom_ids = next.symptom_ids.filter((id) =>
            allowed.some((s) => s.id === id),
        );
        if (service && !(timeLocked && original))
            next.duration_minutes = resolveRepairDuration(
                service.default_duration_minutes,
                service.duration_overrides,
                next.appliance_brand_id,
                next.symptom_ids,
            );
        onChange(next);
    };

    const photos =
        repair.photoCount === 1 ? "1 photo" : `${repair.photoCount} photos`;

    return (
        <Paper
            variant="outlined"
            sx={{
                padding: 2,
                backgroundColor: "background.default",
                // Fields stay white so they still read as fields.
                "& .MuiOutlinedInput-root": {
                    backgroundColor: "background.paper",
                },
            }}
        >
            <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                        select
                        fullWidth
                        size="small"
                        label="Appliance"
                        value={repair.company_service_id}
                        onChange={(e) =>
                            change({ company_service_id: e.target.value })
                        }
                        error={!!errorAt("company_service_id")}
                        helperText={errorAt("company_service_id")}
                    >
                        {services.map((s) => (
                            <MenuItem key={s.id} value={s.id}>
                                {s.name}
                            </MenuItem>
                        ))}
                    </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                    <Autocomplete
                        size="small"
                        options={options.brands}
                        getOptionLabel={(b) => b.name}
                        getOptionKey={(b) => b.id}
                        value={
                            options.brands.find(
                                (b) => b.id === repair.appliance_brand_id,
                            ) ?? null
                        }
                        onChange={(_event, brand) =>
                            change({ appliance_brand_id: brand?.id ?? null })
                        }
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Brand"
                                placeholder="Not known"
                            />
                        )}
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                    <Autocomplete
                        multiple
                        disableCloseOnSelect
                        size="small"
                        disabled={!applianceTypeId}
                        options={symptoms}
                        getOptionLabel={(s) => s.name}
                        getOptionKey={(s) => s.id}
                        value={symptoms.filter((s) =>
                            repair.symptom_ids.includes(s.id),
                        )}
                        onChange={(_event, picked) =>
                            change({ symptom_ids: picked.map((s) => s.id) })
                        }
                        renderInput={(params) => (
                            <TextField {...params} label="Symptoms" />
                        )}
                    />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Time allowed"
                        disabled={timeLocked}
                        // NaN while the box is empty; it isn't a valid value.
                        value={
                            Number.isNaN(repair.duration_minutes)
                                ? ""
                                : repair.duration_minutes
                        }
                        onChange={(e) =>
                            onChange({
                                ...repair,
                                duration_minutes: e.target.value
                                    ? Number(e.target.value)
                                    : NaN,
                            })
                        }
                        slotProps={{
                            htmlInput: { min: 5, step: 5 },
                            input: {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        min
                                    </InputAdornment>
                                ),
                            },
                        }}
                        error={!!errorAt("duration_minutes")}
                        helperText={errorAt("duration_minutes")}
                    />
                </Grid>
                {onRemove && (
                    <Grid
                        size={12}
                        sx={{ display: "flex", alignItems: "center", gap: 1 }}
                    >
                        <Button
                            size="small"
                            color="error"
                            startIcon={<DeleteOutlinedIcon />}
                            onClick={onRemove}
                        >
                            Remove
                        </Button>
                        {repair.photoCount > 0 && (
                            <Typography variant="body2" color="text.secondary">
                                Also deletes the customer&apos;s {photos} of it.
                            </Typography>
                        )}
                    </Grid>
                )}
            </Grid>
        </Paper>
    );
};

export default RepairFields;
