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

export const DELAYED = {
  label: "Delayed",
  bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
  text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
};

const TONES = {
  overdue: { bg: () => "#c62828", text: () => "#ffffff", ring: "#7f1d1d" },
  today: {
    bg: (t) => (t.palette.mode === "dark" ? "#4a2c26" : "#fbe9e7"),
    text: (t) => (t.palette.mode === "dark" ? "#f0a58c" : "#bf360c"),
    ring: "#bf360c",
  },
  soon: {
    bg: (t) => (t.palette.mode === "dark" ? "#5a3b27" : "#ffe0b2"),
    text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
    ring: "#e65100",
  },
  mid: {
    bg: (t) => (t.palette.mode === "dark" ? "#4f4220" : "#ffecb3"),
    text: (t) => (t.palette.mode === "dark" ? "#f0cf6e" : "#a15c00"),
    ring: "#b8860b",
  },
  later: {
    bg: (t) => (t.palette.mode === "dark" ? "#443f1f" : "#fff9c4"),
    text: (t) => (t.palette.mode === "dark" ? "#e6dc7a" : "#7a6a00"),
    ring: "#a89500",
  },
  far: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: (t) => (t.palette.mode === "dark" ? "#a0aec0" : "#546e7a"),
    ring: "#546e7a",
  },
};

export const dueTone = (days) =>
  days < 0
    ? TONES.overdue
    : days === 0
      ? TONES.today
      : days <= 2
        ? TONES.soon
        : days <= 4
          ? TONES.mid
          : days <= 7
            ? TONES.later
            : TONES.far;

export const dueLabel = (days) =>
  days < 0
    ? `${-days}d overdue`
    : days === 0
      ? "Today"
      : days === 1
        ? "1 day"
        : `${days} days`;

export const BUCKETS = [
  { value: "overdue", key: "overdue", label: "Overdue", tone: TONES.overdue },
  ...Array.from({ length: 8 }, (_, d) => ({
    value: String(d),
    key: `d${d}`,
    label: dueLabel(d),
    tone: dueTone(d),
  })),
];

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
