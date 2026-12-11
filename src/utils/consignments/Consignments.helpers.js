export const HOVER_STATUS_COLORS = {
  "Ready for Loading": {
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
    text: (t) => (t.palette.mode === "dark" ? "#cf90ea" : "#7b1fa2"),
  },
  "Loaded Into Container": {
    bg: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1"),
    text: (t) => (t.palette.mode === "dark" ? "#8eebe0" : "#00695c"),
  },
  "Shipment Processing": {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00"),
  },
  "In Transit": {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    text: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
  },
  "Under Processing": {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebbd8e" : "#f57c00"),
  },
  "Arrived at Sort Facility": {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#f1f8e9"),
    text: (t) => (t.palette.mode === "dark" ? "#bbdc9d" : "#689f38"),
  },
  "Ready for Delivery": {
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#fce4ec"),
    text: (t) => (t.palette.mode === "dark" ? "#eb8eb3" : "#c2185b"),
  },
  "Shipment Delivered": {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e8"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#eeeeee"),
    text: "text.secondary",
  },
};

const hoverTooltipProps = {
  tooltip: {
    sx: {
      bgcolor: "transparent",
      p: 0,
      maxWidth: "none",
      boxShadow: "none",
    },
  },
  popper: {
    modifiers: [
      {
        name: "flip",
        enabled: true,
        options: {
          fallbackPlacements: ["top-start", "bottom-end", "top-end"],
        },
      },
      { name: "preventOverflow", options: { padding: 8, altAxis: true } },
      { name: "offset", options: { offset: [0, 6] } },
    ],
  },
};

export const hoverTooltipBase = {
  placement: "bottom-start",
  enterDelay: 120,
  enterTouchDelay: 0,
  leaveTouchDelay: 5000,
  slotProps: hoverTooltipProps,
};

export const hoverRowSx = {
  p: 1.25,
  borderRadius: 1.5,
  border: "1px solid",
  borderColor: "divider",
  bgcolor: "background.paper",
  transition: "background-color .12s, border-color .12s",
  "&:hover": {
    bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#f7fbfb"),
    borderColor: "#b2dfdb",
  },
};
