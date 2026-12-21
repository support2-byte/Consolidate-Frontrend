import { Box, Typography } from "@mui/material";
import { CustomTextField } from "./AddOrder.parts";
import { ID_FIELDS, FORMATTERS } from "../../utils/orders/partyIds";

const PartyIdFields = ({
  values,
  zohoLocked,
  loading,
  disabled,
  errors,
  onChange,
}) => (
  <Box>
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(3, minmax(0, 1fr))",
        },
        gap: 1.5,
        alignItems: "start",
      }}
    >
      {ID_FIELDS.map((f) => {
        const fromZoho = !!zohoLocked?.[f.key];
        const error = errors?.[f.key];
        let helper = error || "";
        if (!helper && loading) helper = "Fetching from Zoho...";
        if (!helper && fromZoho) helper = "From Zoho";
        return (
          <CustomTextField
            key={f.key}
            label={f.label}
            placeholder={f.placeholder}
            value={values?.[f.key] || ""}
            onChange={(e) => onChange(f.key, FORMATTERS[f.key](e.target.value))}
            error={!!error}
            helperText={helper}
            disabled={disabled || fromZoho}
          />
        );
      })}
    </Box>
    {errors?.group && (
      <Typography variant="caption" color="error" sx={{ display: "block" }}>
        {errors.group}
      </Typography>
    )}
  </Box>
);

export default PartyIdFields;
