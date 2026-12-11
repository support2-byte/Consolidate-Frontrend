import dayjs from "dayjs";
import { toast } from "react-toastify";
import { api } from "../../libs/client";

export const PAYMENT_STATUS = {
  paid: { label: "Paid", color: "success" },
  partially_paid: { label: "Partially Paid", color: "warning" },
  unpaid: { label: "Unpaid", color: "error" },
  no_invoice: { label: "No Invoice", color: "default" },
};

export const T = {
  teal: "#0d6c6a",
  tealDark: "var(--rg-tealDark)",
  tealLight: "var(--rg-tealLight)",
  tealMid: "var(--rg-tealMid)",
  orange: "#f58220",
  orangeDark: "var(--rg-orangeDark)",
  orangeLight: "var(--rg-orangeLight)",
  grey50: "var(--rg-grey50)",
  grey100: "var(--rg-grey100)",
  grey200: "var(--rg-grey200)",
  grey600: "#757575",
  text: "text.primary",
  textSoft: "var(--rg-textSoft)",
  white: "var(--rg-white)",
};

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(String(text));
    toast.success(`Copied: ${text}`);
  } catch {
    toast.error("Copy failed");
  }
};

export const docStatusColor = (s) =>
  s === "paid"
    ? "success"
    : s === "overdue"
      ? "error"
      : s === "void" || s === "draft"
        ? "default"
        : "warning";

export const overdueDays = (d, rfd) => {
  if (d.status !== "overdue" || !rfd) return null;
  const n = dayjs().startOf("day").diff(dayjs(rfd).startOf("day"), "day") + 1;
  return n > 3 ? n - 3 : null;
};

export const statusLabel = (d) => fmtStatus(d.status);

const fmtStatus = (s = "") =>
  s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const STATUS_PRIORITY = [
  "overdue",
  "partially_paid",
  "unpaid",
  "sent",
  "viewed",
  "draft",
];

export const groupStatus = (liveDocs) => {
  if (!liveDocs.length) return { label: "Void", color: "default" };
  const paid = liveDocs.filter((d) => d.status === "paid").length;
  if (paid === liveDocs.length) return { label: "Paid", color: "success" };
  if (paid > 0)
    return { label: `Paid (${paid}/${liveDocs.length})`, color: "success" };
  const rank = (s) => {
    const i = STATUS_PRIORITY.indexOf(s);
    return i === -1 ? STATUS_PRIORITY.length : i;
  };
  const top = liveDocs.reduce((a, b) =>
    rank(b.status) < rank(a.status) ? b : a,
  );
  return { label: fmtStatus(top.status), color: docStatusColor(top.status) };
};

export const consOf = (d) =>
  d.consignmentNumber || d.consignment_number || null;

export const groupLabel = (g, fallback) => {
  const cons = [
    ...new Set(
      g.docs
        .filter((d) => d.orderMismatch)
        .map(consOf)
        .filter(Boolean),
    ),
  ];
  return g.docs.length && g.docs.every((d) => d.orderMismatch) && cons.length
    ? cons.join(", ")
    : fallback;
};

export const fmtMoney = (n, cur) =>
  `${cur} ${Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function a11yProps(i) {
  return { id: `tab-${i}`, "aria-controls": `tabpanel-${i}` };
}

export const resolveFileUrl = (file) => {
  const raw = file?.url || file?.secure_url || file?.location || file?.path;
  if (!raw) return null;
  if (/^(https?:|blob:|data:)/i.test(raw)) return raw;
  const base = (api.defaults?.baseURL || "").replace(/\/$/, "");
  return `${base}/${String(raw).replace(/^\/+/, "")}`;
};

export const isImage = (f) => f?.mimetype?.startsWith("image/");

export const isPdf = (f) => f?.mimetype === "application/pdf";

export const containerHref = (no) =>
  `/containers?container_number=${encodeURIComponent(no)}`;

export const consignmentHref = (id) => `/consignments/${id}/view`;

export const handleDownloadFile = async (file) => {
  const url = resolveFileUrl(file);
  if (!url) return toast.error("File URL not available.");
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = file.originalname || "file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
};

export const formatDate = (d) => {
  if (!d) return "N/A";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const pickDate = (list, mode) => {
  const ds = list
    .filter(Boolean)
    .map((x) => dayjs(x))
    .filter((x) => x.isValid());
  if (!ds.length) return "-";
  const t = ds.reduce((a, b) =>
    mode === "max" ? (b.isAfter(a) ? b : a) : b.isBefore(a) ? b : a,
  );
  return t.format("MMM DD, YYYY");
};

export const sentDocKey = (d) =>
  d.source === "signing" ? `s-${d.documentId}` : `l-${d.submissionId}`;

export const fmtDateTime = (v) => {
  const d = v ? dayjs(v) : null;
  return d?.isValid() ? d.format("DD MMM YYYY, hh:mm A") : "-";
};

export const isMulti = (item) => (item?.containerDetails?.length || 0) > 1;

export const normalizeContainers = (c) => {
  if (!c || !Array.isArray(c)) return [];
  return c
    .flat()
    .filter((x) => x && typeof x === "string")
    .map((x) => x.trim());
};

export const loadImageAsBase64 = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = url;
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
  });

export const itemLabel = (item) =>
  [item.category, item.subcategory].filter(Boolean).join(" › ") || "Item";

export const etaLabel = (status) =>
  status === "Shipment Delivered"
    ? "Delivered"
    : status === "Ready for Delivery"
      ? "RFD"
      : "ETA";

export const etaText = (status, eta) =>
  eta && dayjs(eta).isValid() ? `${etaLabel(status)} ${formatDate(eta)}` : null;

export const sumBy = (rows, fn) =>
  rows.reduce((s, r) => s + Number(fn(r) || 0), 0);

export const byLine = (c) => {
  const who =
    c.createdByName && c.createdBy && c.createdByName !== c.createdBy
      ? `${c.createdByName} (${c.createdBy})`
      : c.createdByName || c.createdBy;
  if (!who) return null;
  const at = c.createdAt ? dayjs(c.createdAt) : null;
  return at?.isValid() ? `${who} · ${at.format("DD MMM YYYY, hh:mm A")}` : who;
};

export const fmtDMY = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
};

export const elapsedText = (from, to) => {
  const mins = dayjs(to).diff(dayjs(from), "minute");
  if (!Number.isFinite(mins) || mins < 1) return null;
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
};

export const docBalanceAed = (d) =>
  d.currency === "AED"
    ? Number(d.balance || 0)
    : Number(d.balance || 0) * Number(d.exchangeRate || 0);

export const docTotalAed = (d) =>
  d.totalAed != null
    ? Number(d.totalAed)
    : d.currency === "AED"
      ? Number(d.total || 0)
      : 0;

export const fmtAed = (n) => (n == null ? "-" : fmtMoney(n, "AED"));

export const docPaidAed = (d) => docTotalAed(d) - docBalanceAed(d);
