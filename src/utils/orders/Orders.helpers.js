import { keyframes } from "@mui/material/styles";

const STATUS_COLORS = {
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
  Loaded: {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e8"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  "Assigned to Job": {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebbd8e" : "#f57c00"),
  },
  default: { bg: "#555555", text: "#ededed" },
};

const DELIVERED_STATUS = "Shipment Delivered";

export const isDelivered = (s) => s === DELIVERED_STATUS;

export const isItemDelivered = (item) => {
  const cds = item?.containerDetails || [];
  return (
    isDelivered(item?.status) ||
    (cds.length > 0 && cds.every((cd) => isDelivered(cd.item_status)))
  );
};

export const getStatusColors = (status) =>
  STATUS_COLORS[status] || STATUS_COLORS.default;

export const fmtEtaDMY = (v) => {
  if (!v) return "";
  const s = String(v);
  const d = /^\d{4}-\d{2}-\d{2}/.test(s)
    ? new Date(`${s.slice(0, 10)}T00:00:00`)
    : new Date(v);
  return isNaN(d.getTime())
    ? ""
    : d
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-");
};

export const etaLabelFor = (status) =>
  status === "Ready for Delivery"
    ? "RFD"
    : status === "Shipment Delivered"
      ? "Delivered"
      : "ETA";

export const statusPulse = keyframes`
  0%   { box-shadow: 0 0 0 0 var(--pulse-a); }
  70%  { box-shadow: 0 0 0 5px var(--pulse-b); }
  100% { box-shadow: 0 0 0 0 var(--pulse-b); }
`;

export const getCollectionProgress = (order) => {
  const rows = (order?.receivers || []).flatMap((r) =>
    (r.shippingdetails || r.shippingDetails || []).map((d) => {
      const total = Number(d.totalNumber) || 0;
      const delivered = Math.min(Number(d.deliveredQty) || 0, total);
      const cds = d.containerDetails || [];
      const assigned = cds.reduce(
        (s, cd) => s + (Number(cd.assign_total_box) || 0),
        0,
      );
      const dates = [
        ...new Set(
          (r.collections || [])
            .filter((c) =>
              (c.items || []).some(
                (ci) =>
                  (ci.orderItemId != null && ci.orderItemId === d.id) ||
                  (ci.itemRef && ci.itemRef === d.itemRef),
              ),
            )
            .map((c) => c.deliveryDate)
            .filter(Boolean),
        ),
      ].sort();
      return {
        key: d.id ?? d.itemRef,
        dates,
        receiver: r.receiverName || "",
        category: d.category || "Unknown",
        subcategory: d.subcategory || "",
        status: d.status || "",
        total,
        delivered,
        left: total - delivered,
        containers: cds.length,
        notShipped: Math.max(0, total - assigned),
      };
    }),
  );
  const total = rows.reduce((s, i) => s + i.total, 0);
  const itemsDelivered = rows.reduce((s, i) => s + i.delivered, 0);
  const collected = Math.min(
    Math.max(Number(order?.order_qty_delivered) || 0, itemsDelivered),
    total,
  );
  return {
    rows,
    total,
    collected,
    left: Math.max(0, total - collected),
    pct: total > 0 ? Math.round((collected / total) * 100) : 0,
    isPartial: total > 0 && collected > 0 && collected < total,
  };
};

export const formatAddress = (v) => {
  if (!v) return "";
  let obj = null;
  if (typeof v === "object") obj = v;
  else {
    const s = String(v).trim();
    if (!s.startsWith("{")) return s;
    try {
      obj = JSON.parse(s);
    } catch {
      return s;
    }
  }
  return [obj.address, obj.street2, obj.city, obj.state, obj.zip, obj.country]
    .map((x) => String(x ?? "").trim())
    .filter(Boolean)
    .join(", ");
};

export const SIGNABLE_DOCS = [
  "3rd Party Shipper Undertaking for ANF.pdf",
  "3rd Party Shipper Indemnity for each order format.pdf",
  "Dubai Letter of Idemnity for Customs.pdf",
  "Karachi Govt. Customs Stamp paper undertaking format.pdf",
  "Karachi, Undertaking for Customs, Each sender should give.pdf",
  "Receiver Undertaking for Dubai Customs.pdf",
  "Receiver Undertaking Dubai ANF.pdf",
  "Sender Undertaking for 3rd Party Shipper.pdf",
];

export const toLocalISO = (v) => {
  if (!v) return "";
  const d = v instanceof Date ? v : new Date(v);
  if (isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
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

export const FILTER_OPTIONS = [
  {
    key: "partial",
    label: "Partially Collected",
    hint: "Some packages collected, some still left",
    color: "#f58220",
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff4e8"),
  },
  {
    key: "noTracking",
    label: "No Tracking ID",
    hint: "Orders that have no tracking ID yet",
    color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
    bg: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4"),
  },
  {
    key: "multipleContainers",
    label: "Multiple Containers",
    hint: "Orders loaded in more than one container",
    color: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
  },
];

export const normHeader = (v) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9#]/g, "");

export const baseOfOrderNo = (no) => {
  const m = /^(\d+)([A-Z])?$/.exec(no);
  return m ? m[1] : no;
};

export const getLeastStatus = (productsSummary, statuses) => {
  if (!productsSummary.length) {
    return { label: "Created", count: 0, eta: null };
  }

  const rankMap = {};

  statuses.forEach((s, idx) => {
    rankMap[s.order_status] = idx;
  });

  const ranked = productsSummary.map((p) => {
    const status = p.shippingDetailStatus || "Created";

    return {
      status,
      rank: rankMap[status] ?? -1,
      eta: p.eta,
    };
  });

  const minRank = Math.min(...ranked.map((r) => r.rank));

  const leastGroup = ranked.filter((r) => r.rank === minRank);
  const lastInGroup = leastGroup[leastGroup.length - 1];
  return {
    label: lastInGroup.status,
    count: ranked.length,
    eta: lastInGroup.eta,
  };
};

export const withParty = (role, generator) => (orderData, company, opts) => {
  if (role !== "receiver" || !orderData) {
    return generator(orderData, company, opts);
  }
  const rec = (orderData.receivers || [])[0] || {};
  return generator(
    {
      ...orderData,
      sender_name: rec.receiverName || "",
      sender_company: rec.receiverName || "",
      sender_contact: rec.receiverContact || "",
      sender_address: rec.receiverAddress || "",
      sender_email: rec.receiverEmail || "",
      sender_cnic: "",
      sender_passport_number: rec.passportNumber || "",
      sender_trade_license: rec.tradeLicense || "",
      sender_emirates_id: rec.emiratesId || "",
      sender_kyc_approved: !!rec.kycApproved,
      sender_signature_url: rec.signatureUrl || "",
    },
    company,
    opts,
  );
};
