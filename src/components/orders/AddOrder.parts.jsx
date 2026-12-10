import { TextField, FormControl, InputLabel, Select } from "@mui/material";

export const CustomTextField = ({ disabled, ...props }) => (
  <TextField
    {...props}
    disabled={disabled}
    size="medium"
    error={props.error}
    helperText={props.helperText}
    sx={{
      flex: 1,
      minWidth: 0,
      "& .MuiOutlinedInput-root": {
        transition: "all 0.3s ease",
        backgroundColor: "background.paper",
        "& fieldset": { borderColor: "divider" },
        "&:hover fieldset": { borderColor: "#f58220" },
        "&.Mui-focused fieldset": {
          borderColor: "#f58220",
          boxShadow: "0 0 8px rgba(245, 130, 32, 0.3)",
        },
        ...(props.error && { "& fieldset": { borderColor: "#d32f2f" } }),
        ...(disabled && {
          backgroundColor: (t) =>
            t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
          color: "text.disabled",
        }),
      },
      "& .MuiInputLabel-root": {
        letterSpacing: 0.5,
        textTransform: "capitalize",
        color: "rgba(180, 174, 174, 1)",
        ...(props.error && { color: "#d32f2f" }),
        ...(disabled && { color: "text.disabled" }),
      },
    }}
  />
);

export const CustomSelect = ({
  label,
  name,
  value,
  onChange,
  children,
  sx: selectSx,
  error,
  disabled,
  required = false,
  renderValue,
}) => (
  <FormControl
    size="medium"
    sx={{
      flex: 1,
      minWidth: 0,
      width: "100%",
      ...selectSx,
      background: "background.paper",
    }}
    error={error}
    required={required}
  >
    <InputLabel
      sx={{
        color: "rgba(180, 174, 174, 1)",
        ...(disabled && { color: "text.disabled" }),
      }}
    >
      {label}
    </InputLabel>
    <Select
      fullWidth
      label={label}
      name={name}
      value={value}
      onChange={onChange}
      disabled={disabled}
      size="medium"
      renderValue={renderValue}
      sx={{
        flex: 1,
        minWidth: 0,
        "& .MuiOutlinedInput-root": {
          borderRadius: 2,
          transition: "all 0.3s ease",
          backgroundColor: "background.paper",
          "& fieldset": { borderColor: "divider" },
          "&:hover fieldset": { borderColor: "#f58220" },
          "&.Mui-focused fieldset": {
            borderColor: "#f58220",
            boxShadow: "0 0 8px rgba(245, 130, 32, 0.3)",
          },
          ...(error && { "& fieldset": { borderColor: "#d32f2f" } }),
          ...(disabled && {
            backgroundColor: (t) =>
              t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
            color: "text.disabled",
          }),
        },
        "& .MuiInputLabel-root": {
          letterSpacing: 0.5,
          textTransform: "capitalize",
          color: "rgba(180, 174, 174, 1)",
          ...(error && { color: "#d32f2f" }),
          ...(disabled && { color: "text.disabled" }),
        },
      }}
    >
      {children}
    </Select>
  </FormControl>
);
