import { getStatusColors } from "../statusColorsTheme";
import { chip } from "../../components/eta-monitoring/ETAMonitoringPage.parts";

export const TEAL = "#1a7a6e";

export const ORANGE = "#f58220";

export const MAX_GRACE = 2;

export const FINAL = ["Shipment Delivered", "Rejected", "Cancelled"];

export const CONSIGNMENT_FINAL = ["Delivered", "Cancelled"];

export const head = { color: "white", fontWeight: 600 };

export const tealText = (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL);

export const subHead = {
  fontSize: 11,
  fontWeight: 700,
  color: (t) => (t.palette.mode === "dark" ? "#ebbc8e" : "#8a4b0f"),
  textTransform: "uppercase",
  letterSpacing: 0.5,
  py: 0.75,
};

export const subHeadCell = {
  ...subHead,
  bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#ffe9d2"),
};

export const NEEDS_ATTENTION = {
  value: "needs_attention",
  label: "Needs Attention",
  bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
  text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
  desc: {
    items:
      "Item has stayed in one status for too long. Update the ETA or mark it as Delayed.",
    consignments:
      "At least one item in this consignment has stayed in one status for too long.",
  },
};

export const ETA_REACHED = {
  value: "eta_reached",
  label: "ETA Reached",
  bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
  text: (t) => (t.palette.mode === "dark" ? "#c88eeb" : "#6a1b9a"),
  desc: {
    items:
      "Today is on or after the ETA and the item still needs attention or is Delayed.",
    consignments:
      "Today is on or after the ETA of at least one item that still needs attention or is Delayed.",
  },
};

export const DELAYED = {
  label: "Delayed",
  bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
  text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
};

export const FLAG_INFO = [NEEDS_ATTENTION, ETA_REACHED];

export const ACTIONS = {
  status_changed: {
    label: "Status changed",
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e3f2fd"),
    text: (t) => (t.palette.mode === "dark" ? "#8ebaeb" : "#1565c0"),
  },
  admin_notified: {
    label: "Admin notified",
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
  },
  grace_added: {
    label: "Grace added",
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  eta_updated: {
    label: "ETA updated",
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  delayed: { label: "Marked Delayed", ...DELAYED },
  auto_delayed: { label: "Auto-delayed", ...DELAYED },
};

export const formatDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "-";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

export const toLocalISO = (v) => {
  if (!v) return "";
  const d = v instanceof Date ? v : new Date(v);
  if (isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const addDays = (v, days) => {
  if (!v) return null;
  const d = new Date(v);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
};

export const etaBounds = (currentEta) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let base = today;
  if (currentEta) {
    const c = new Date(currentEta);
    c.setHours(0, 0, 0, 0);
    if (!isNaN(c.getTime()) && c > today) base = c;
  }
  const max = new Date(base);
  max.setDate(max.getDate() + 30);
  return { min: toLocalISO(base), max: toLocalISO(max) };
};

export const statusChip = (status) => {
  const { bg, text } = getStatusColors(status);
  return chip(status, bg, text);
};

export const actionBtn = {
  textTransform: "none",
  fontWeight: 600,
  whiteSpace: "nowrap",
};
