import { Alert, AlertTitle, Box } from "@mui/material";

/** Things the server wants confirmed. The shop can save anyway. */
const ScheduleWarnings = ({ warnings }: { warnings: string[] }) => (
    <Alert severity="warning">
        <AlertTitle sx={{ fontSize: 14, fontWeight: 700 }}>
            Check this before saving
        </AlertTitle>
        <Box
            component="ul"
            sx={{ margin: 0, paddingLeft: 2, maxHeight: 160, overflow: "auto" }}
        >
            {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
            ))}
        </Box>
    </Alert>
);

export default ScheduleWarnings;
