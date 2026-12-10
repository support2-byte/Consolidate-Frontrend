import dayjs from "dayjs";

export const T = {
  teal: "#0d6c6a",
  tealDark: "var(--rg-tealDark)",
  tealLight: "var(--rg-tealLight)",
  tealMid: "var(--rg-tealMid)",
  grey50: "var(--rg-grey50)",
  grey100: "var(--rg-grey100)",
  grey200: "var(--rg-grey200)",
  grey600: "#757575",
};

const FMT = "YYYY-MM-DD";

export const quickRanges = () => {
  const now = dayjs();
  const dow = (now.day() + 6) % 7;
  const wStart = now.subtract(dow, "day").startOf("day");
  return [
    { key: "all", label: "All time", from: null, to: null },
    { key: "today", label: "Today", from: now, to: now },
    { key: "week", label: "This week", from: wStart, to: wStart.add(6, "day") },
    {
      key: "month",
      label: "This month",
      from: now.startOf("month"),
      to: now.endOf("month"),
    },
    {
      key: "last",
      label: "Last month",
      from: now.subtract(1, "month").startOf("month"),
      to: now.subtract(1, "month").endOf("month"),
    },
    {
      key: "year",
      label: "This year",
      from: now.startOf("year"),
      to: now.endOf("year"),
    },
  ].map((r) => ({
    ...r,
    from: r.from ? r.from.format(FMT) : "",
    to: r.to ? r.to.format(FMT) : "",
  }));
};

const money = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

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

export const fmtCur = (n, cur) => `${cur} ${money(n)}`;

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

export const sumBy = (rows, fn) =>
  rows.reduce((s, r) => s + Number(fn(r) || 0), 0);

export const docTotalAed = (d) =>
  d.totalAed != null
    ? Number(d.totalAed)
    : d.currency === "AED"
      ? Number(d.total || 0)
      : 0;

export const docBalanceAed = (d) =>
  d.currency === "AED"
    ? Number(d.balance || 0)
    : Number(d.balance || 0) * Number(d.exchangeRate || 0);

export const docPaidAed = (d) => docTotalAed(d) - docBalanceAed(d);

export const fmtAed = (n) => (n == null ? "-" : fmtCur(n, "AED"));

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

export const fmtDate = (d) => (d ? dayjs(d).format("MMM DD, YYYY") : "-");
