import { useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import {
  TEAL,
  etaBounds,
  formatDate,
  statusChip,
  tealText,
} from "../../utils/eta-monitoring/ETAMonitoringPage.helpers";

const SKIPPED = ["Shipment Delivered", "Ready for Delivery"];
const EARLIEST = "2000-01-01";

const DateCard = ({ label, value, highlight }) => (
  <Box
    sx={{
      flex: 1,
      minWidth: 0,
      p: 1.5,
      borderRadius: 2,
      textAlign: "center",
      border: "1px solid",
      borderColor: highlight ? TEAL : "divider",
      bgcolor: highlight ? alpha(TEAL, 0.1) : "transparent",
    }}
  >
    <Typography variant="caption" color="text.secondary" display="block">
      {label}
    </Typography>
    <Typography variant="subtitle1" fontWeight={700} noWrap>
      {formatDate(value)}
    </Typography>
  </Box>
);

const Option = ({ icon, title, note, checked, disabled, onChange }) => (
  <Box
    component="label"
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1.5,
      p: 1.5,
      borderRadius: 2,
      cursor: disabled ? "default" : "pointer",
      border: "1px solid",
      borderColor: checked ? TEAL : "divider",
      bgcolor: checked ? alpha(TEAL, 0.1) : "transparent",
      transition: "border-color .15s ease, background-color .15s ease",
      "&:hover": { borderColor: disabled ? undefined : TEAL },
    }}
  >
    <Box sx={{ color: checked ? TEAL : "text.secondary", display: "flex" }}>
      {icon}
    </Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography variant="body2" fontWeight={700}>
        {title}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {note}
      </Typography>
    </Box>
    <Checkbox
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      sx={{ "&.Mui-checked": { color: TEAL } }}
    />
  </Box>
);

export default function ConsignmentEtaDialog({
  row,
  busy,
  allowPast,
  onClose,
  onSubmit,
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [step, setStep] = useState(0);
  const [eta, setEta] = useState("");
  const [items, setItems] = useState(false);
  const [containers, setContainers] = useState(false);

  const bounds = etaBounds(row.eta);
  const min = allowPast ? EARLIEST : bounds.min;
  const valid = !!eta && eta >= min && eta <= bounds.max;
  const skipped = (row.items || []).filter((i) =>
    SKIPPED.includes(i.status),
  ).length;
  const total = row.total_items || 0;
  const close = () => !busy && onClose();

  const changing = [items && "item", containers && "container"].filter(Boolean);
  const summary = changing.length
    ? `The consignment and ${changing.join(" and ")} ETAs will be set to ${formatDate(eta)}.`
    : `Only the consignment ETA will be set to ${formatDate(eta)}. Item and container ETAs stay as they are.`;

  const buttonSx = {
    textTransform: "none",
    fontWeight: 600,
    borderRadius: 2,
    minHeight: 42,
  };

  return (
    <Dialog
      open
      onClose={close}
      fullScreen={fullScreen}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: fullScreen ? 0 : 3 } }}
    >
      <DialogTitle
        component="div"
        sx={{
          display: "flex",
          alignItems: "flex-start",
          gap: 1,
          borderBottom: "1px solid",
          borderColor: "divider",
          borderTop: `4px solid ${TEAL}`,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" fontWeight={700}>
            {step === 0 ? "Update ETA" : "Confirm ETA update"}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
          >
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ wordBreak: "break-all" }}
            >
              Consignment {row.consignment_number}
            </Typography>
            {statusChip(row.status)}
          </Stack>
        </Box>
        <IconButton aria-label="Close" onClick={close} disabled={busy}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
        <Stack spacing={2} sx={{ pt: 2 }}>
          {step === 0 ? (
            <>
              <DateCard label="Current ETA" value={row.eta} />
              <TextField
                autoFocus={!fullScreen}
                fullWidth
                type="date"
                label="New ETA"
                value={eta}
                onChange={(e) => setEta(e.target.value)}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min, max: bounds.max }}
                error={!!eta && !valid}
                helperText={
                  allowPast
                    ? `Past dates are allowed for now. Latest date: ${formatDate(bounds.max)}.`
                    : `Choose a date from ${formatDate(bounds.min)} to ${formatDate(bounds.max)}.`
                }
              />
            </>
          ) : (
            <>
              <Stack direction="row" spacing={1} alignItems="center">
                <DateCard label="Current ETA" value={row.eta} />
                <ArrowForwardIcon sx={{ color: "text.secondary" }} />
                <DateCard label="New ETA" value={eta} highlight />
              </Stack>
              <Box>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Also update these ETAs?
                </Typography>
                <Stack spacing={1}>
                  <Option
                    icon={<Inventory2OutlinedIcon />}
                    title="Item ETAs"
                    note={`${total} item${total === 1 ? "" : "s"} in this consignment${skipped ? `, ${skipped} delivered or ready will be skipped` : ""}. Uses one grace per updated item.`}
                    checked={items}
                    disabled={busy}
                    onChange={setItems}
                  />
                  <Option
                    icon={<LocalShippingOutlinedIcon />}
                    title="Container ETAs"
                    note="Containers that still have undelivered items."
                    checked={containers}
                    disabled={busy}
                    onChange={setContainers}
                  />
                </Stack>
              </Box>
              <Box
                role="status"
                sx={{
                  display: "flex",
                  gap: 1,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: "action.hover",
                }}
              >
                <InfoOutlinedIcon fontSize="small" sx={{ color: TEAL }} />
                <Typography variant="body2">{summary}</Typography>
              </Box>
            </>
          )}
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          gap: 1,
          borderTop: "1px solid",
          borderColor: "divider",
          "& > :not(style) ~ :not(style)": { ml: 0 },
        }}
      >
        <Button
          onClick={step === 0 ? close : () => setStep(0)}
          disabled={busy}
          sx={{ ...buttonSx, color: tealText, flex: { xs: 1, sm: "0 0 auto" } }}
        >
          {step === 0 ? "Cancel" : "Back"}
        </Button>
        <Button
          variant="contained"
          disableElevation
          disabled={busy || !valid}
          onClick={() =>
            step === 0
              ? setStep(1)
              : onSubmit({
                  eta,
                  update_items: items,
                  update_containers: containers,
                })
          }
          sx={{
            ...buttonSx,
            flex: { xs: 1, sm: "0 0 auto" },
            minWidth: 140,
            bgcolor: TEAL,
            color: "#fff",
            "&:hover": { bgcolor: "#155f55" },
          }}
        >
          {busy ? (
            <CircularProgress size={18} sx={{ color: TEAL }} />
          ) : step === 0 ? (
            "Continue"
          ) : (
            "Update ETA"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
