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
import { Fragment } from "react";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { toast } from "react-toastify";
import {
  DELAYED,
  ETA_REACHED,
  NEEDS_ATTENTION,
  head,
  statusChip,
} from "../../utils/eta-monitoring/ETAMonitoringPage.helpers";

export const HELP = {
  inStatus: "Days since the item's status last changed.",
  grace:
    "Grace extensions used for the current status, out of 2. Resets to 0 when the status changes.",
  flag: (
    <Box sx={{ lineHeight: 1.7 }}>
      <div>
        <b>Needs Attention:</b> the item has stayed in one status past the
        midpoint between its status date and its ETA.
      </div>
      <div>
        <b>ETA Reached:</b> today is on or after the ETA and the item still
        needs attention or is Delayed.
      </div>
    </Box>
  ),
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

export const flagChips = (r) => {
  const out = [];
  if (r.needs_attention)
    out.push(
      <Fragment key="na">
        {chip(NEEDS_ATTENTION.label, NEEDS_ATTENTION.bg, NEEDS_ATTENTION.text)}
      </Fragment>,
    );
  if (r.eta_reached)
    out.push(
      <Fragment key="er">
        {chip(ETA_REACHED.label, ETA_REACHED.bg, ETA_REACHED.text)}
      </Fragment>,
    );
  if (!out.length) return <Typography variant="body2">-</Typography>;
  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
      {out}
    </Stack>
  );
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
