import {
  Box,
  Chip,
  IconButton,
  Stack,
  TableCell,
  Tooltip,
  Typography,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { toast } from "react-toastify";
import {
  DELAYED,
  dueLabel,
  dueTone,
  head,
  statusChip,
} from "../../utils/eta-monitoring/ETAMonitoringPage.helpers";

export const HELP = {
  grace:
    "Grace extensions used for the current status, out of 2. Resets to 0 when the status changes.",
  due: "Days left until the ETA. Red means the ETA has already passed.",
};

export const HeadCell = ({ label, help }) => (
  <TableCell sx={head}>
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
      {label}
      {help && (
        <Tooltip title={help} arrow placement="top" enterTouchDelay={0}>
          <InfoOutlinedIcon
            sx={{ fontSize: 16, opacity: 0.85, cursor: "help" }}
          />
        </Tooltip>
      )}
    </Box>
  </TableCell>
);

export const chip = (label, bg, text) => (
  <Chip
    label={label}
    size="small"
    sx={{ bgcolor: bg, color: text, fontWeight: 600, border: "none" }}
  />
);

export const dueChip = (days) => {
  if (days == null) return <Typography variant="body2">-</Typography>;
  const tone = dueTone(days);
  return chip(dueLabel(days), tone.bg, tone.text);
};

export const statusCell = (r) => (
  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
    {statusChip(r.status)}
    {r.is_delayed && chip(DELAYED.label, DELAYED.bg, DELAYED.text)}
  </Stack>
);

export const CopyText = ({ value, bold = false, color }) => {
  if (!value) return <span>-</span>;
  const copy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(value));
      toast.success("Copied");
    } catch {
      toast.error("Copy failed");
    }
  };
  return (
    <Box
      component="span"
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
    >
      <Box
        component="span"
        onClick={(e) => e.stopPropagation()}
        sx={{
          userSelect: "text",
          cursor: "text",
          fontWeight: bold ? 600 : 400,
          color,
        }}
      >
        {value}
      </Box>
      <Tooltip title="Copy">
        <IconButton
          size="small"
          onClick={copy}
          sx={{ p: 0.25, opacity: 0.6, "&:hover": { opacity: 1 } }}
        >
          <ContentCopyIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
};
