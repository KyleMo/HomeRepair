import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { Button, type ButtonProps } from "@mui/material";

/** The button that opens one of the filters above the bookings list. */
const FilterButton = (props: ButtonProps) => (
    <Button
        variant="outlined"
        endIcon={<ExpandMoreIcon />}
        sx={{
            height: 40,
            fontSize: 15,
            color: "text.primary",
            borderColor: "divider",
            backgroundColor: "background.paper",
            "& .MuiButton-icon": { color: "text.secondary" },
        }}
        {...props}
    />
);

export default FilterButton;
