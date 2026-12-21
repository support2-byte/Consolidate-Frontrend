import { TextField, FormControl, InputLabel, Select } from "@mui/material";

export const CustomTextField = ({ disabled, ...props }) => (
  <TextField
    {...props}
    disabled={disabled}
    size="small"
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
          boxShadow: "0 0 0 3px rgba(245, 130, 32, 0.15)",
        },
        ...(props.error && { "& fieldset": { borderColor: "#d32f2f" } }),
        ...(disabled && {
          backgroundColor: (t) =>
            t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
          color: "text.disabled",
        }),
      },
      "& .MuiInputLabel-root": {
        color: "text.secondary",
        ...(props.error && { color: "#d32f2f" }),
        ...(disabled && { color: "text.disabled" }),
      },
      ...props.sx,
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
    size="small"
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
        color: "text.secondary",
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
      size="small"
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
            boxShadow: "0 0 0 3px rgba(245, 130, 32, 0.15)",
          },
          ...(error && { "& fieldset": { borderColor: "#d32f2f" } }),
          ...(disabled && {
            backgroundColor: (t) =>
              t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
            color: "text.disabled",
          }),
        },
        "& .MuiInputLabel-root": {
          color: "text.secondary",
          ...(error && { color: "#d32f2f" }),
          ...(disabled && { color: "text.disabled" }),
        },
      }}
    >
      {children}
    </Select>
  </FormControl>
);
