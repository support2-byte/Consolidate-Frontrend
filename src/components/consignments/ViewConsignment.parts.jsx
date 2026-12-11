import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip as TooltipMui,
  Typography,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { alpha } from "@mui/material/styles";
import { copyText, overdueDays } from "../../utils/consignments/ViewConsignment.helpers";

export const overdueNote = (d, kind, rfd) => {
  const n = kind === "Invoice" ? overdueDays(d, rfd) : null;
  if (!n) return null;
  return (
    <Typography
      variant="caption"
      display="block"
      sx={{ color: "error.main", fontWeight: 600, mt: 0.25 }}
    >
      Overdue by {n} {n === 1 ? "day" : "days"} · late charges may apply
    </Typography>
  );
};

export const FinStatCard = ({ icon, value, label, sub, color }) => (
  <Box
    sx={{
      bgcolor: alpha(color, 0.1),
      borderRadius: 2.5,
      px: 1.75,
      py: 1.5,
    }}
  >
    <Box sx={{ color, display: "flex", mb: 0.5, "& svg": { fontSize: 18 } }}>
      {icon}
    </Box>
    <Typography sx={{ color, fontWeight: 700, fontSize: 20, lineHeight: 1.2 }}>
      {value}
    </Typography>
    <Typography
      sx={{ fontWeight: 600, fontSize: 13, color: "text.primary", mt: 0.25 }}
    >
      {label}
    </Typography>
    <Typography sx={{ color, fontWeight: 600, fontSize: 12 }}>{sub}</Typography>
  </Box>
);

export const CustomTextField = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  type = "text",
  startAdornment,
  endAdornment,
  multiline,
  rows,
  readOnly,
  tooltip,
  required = false,
  copyable = false,
  error,
  helperText,
  ...props
}) => {
  const hasValue =
    value !== undefined && value !== null && String(value).trim() !== "";
  return (
    <TooltipMui title={tooltip || ""}>
      <TextField
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        label={`${label}${required ? "*" : ""}`}
        type={type}
        multiline={multiline}
        rows={rows}
        fullWidth
        error={error}
        helperText={helperText}
        InputProps={{
          startAdornment,
          endAdornment: copyable ? (
            <>
              {endAdornment}
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  edge="end"
                  title="Copy"
                  disabled={!hasValue}
                  onClick={() => copyText(value)}
                >
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            </>
          ) : (
            endAdornment
          ),
          readOnly: readOnly || copyable,
          sx:
            readOnly || copyable
              ? { backgroundColor: "action.hover" }
              : undefined,
        }}
        {...props}
      />
    </TooltipMui>
  );
};

export const CustomSelect = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  options,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => {
  const labelId = `${name}-label`;

  const getSafeValue = (opt) =>
    typeof opt === "object" ? (opt.value ?? opt.label ?? opt.name ?? "") : opt;

  const validValue =
    options.length > 0 && options.some((opt) => getSafeValue(opt) === value)
      ? (value ?? name)
      : options.length === 0 && value
        ? value
        : "";

  return (
    <TooltipMui title={tooltip || ""}>
      <FormControl fullWidth error={error}>
        <InputLabel id={labelId}>{`${label}${required ? "*" : ""}`}</InputLabel>
        <Select
          name={name}
          value={validValue}
          onChange={onChange}
          onBlur={onBlur}
          labelId={labelId}
          label={`${label}${required ? "*" : ""}`}
          {...props}
        >
          {options?.map((opt, index) => {
            const safeKey = getSafeValue(opt) || index.toString();
            const safeValue = getSafeValue(opt);
            const safeText =
              typeof opt === "object"
                ? (opt.label ?? opt.value ?? opt.name ?? "")
                : opt;
            const safeDisabled =
              typeof opt === "object" ? !!opt.disabled : false;
            return (
              <MenuItem key={safeKey} value={safeValue} disabled={safeDisabled}>
                {safeText}
              </MenuItem>
            );
          })}
        </Select>
        {helperText && (
          <Typography variant="caption" color="error">
            {helperText}
          </Typography>
        )}
      </FormControl>
    </TooltipMui>
  );
};

export const CustomDatePicker = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => (
  <TooltipMui title={tooltip || ""}>
    <DatePicker
      label={`${label}${required ? "*" : ""}`}
      value={value}
      onChange={(newValue) => onChange({ target: { name, value: newValue } })}
      onClose={onBlur}
      slotProps={{
        textField: {
          fullWidth: true,
          error,
          helperText,
          ...props,
        },
      }}
    />
  </TooltipMui>
);

export const LoadingBtn = ({
  loading = false,
  disabled = false,
  startIcon,
  children,
  ...props
}) => (
  <Button
    disabled={loading || disabled}
    startIcon={
      loading ? <CircularProgress size={16} color="inherit" /> : startIcon
    }
    {...props}
  >
    {children}
  </Button>
);
