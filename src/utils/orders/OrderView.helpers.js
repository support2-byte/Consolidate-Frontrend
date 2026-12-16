import dayjs from "dayjs";

export const aed = (value) =>
  `AED ${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const fmtDay = (value) => {
  if (!value) return "—";
  const d = dayjs(value);
  return d.isValid() ? d.format("DD MMM YYYY") : "—";
};

export const fmtDateTime = (value) => {
  if (!value) return "—";
  const d = dayjs(value);
  return d.isValid() ? d.format("DD MMM YYYY, hh:mm A") : "—";
};

export const itemsOf = (receiver) =>
  receiver?.shippingDetails || receiver?.shippingdetails || [];

export const toContainerList = (value) => {
  if (!value) return [];
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = list.split(",");
    }
  }
  if (!Array.isArray(list)) return [];
  return list.map((c) => String(c ?? "").trim()).filter(Boolean);
};

export const getOrderTotals = (order) => {
  const receivers = order?.receivers || [];
  const items = receivers.flatMap(itemsOf);
  const containers = new Set();
  items.forEach((it) =>
    (it.containerDetails || []).forEach((cd) => {
      const no = cd.container?.container_number;
      if (no) containers.add(no);
    }),
  );
  receivers.forEach((r) =>
    toContainerList(r.containers).forEach((c) => containers.add(c)),
  );
  const packages = items.reduce(
    (s, it) => s + (Number(it.totalNumber) || 0),
    0,
  );
  const collected = Math.min(
    packages,
    items.reduce((s, it) => s + (Number(it.deliveredQty) || 0), 0),
  );
  const weight = items.reduce((s, it) => s + (Number(it.weight) || 0), 0);
  return {
    receivers: receivers.length,
    items: items.length,
    containers: containers.size,
    packages,
    collected,
    left: Math.max(0, packages - collected),
    pct: packages > 0 ? Math.round((collected / packages) * 100) : 0,
    weight,
  };
};

export const partyIdsOf = (source, prefix = "") => {
  const pick = (a, b, c) => source?.[a] ?? source?.[b] ?? source?.[c] ?? "";
  if (prefix === "sender") {
    return {
      cnic: source?.sender_cnic || source?.sender_ids?.cnic || "",
      emiratesId:
        source?.sender_emirates_id || source?.sender_ids?.emiratesId || "",
      passport:
        source?.sender_passport_number ||
        source?.sender_passport ||
        source?.sender_ids?.passport ||
        "",
    };
  }
  return {
    cnic:
      pick("cnic", "party_cnic", "receiver_cnic") ||
      source?.partyIds?.cnic ||
      "",
    emiratesId:
      pick("emirates_id", "party_emirates_id", "receiver_emirates_id") ||
      source?.partyIds?.emiratesId ||
      "",
    passport:
      pick("passport_number", "party_passport", "receiver_passport") ||
      source?.partyIds?.passport ||
      "",
  };
};

export const freeDaysTone = (row) => {
  const left = Number(row.freeDaysLeft) || 0;
  if (Number(row.billableDays) > 0) {
    return { bg: "#fdecea", text: "#c62828", label: "Expired" };
  }
  if (left === 0)
    return { bg: "#fff3e0", text: "#e65100", label: "Ends today" };
  if (left <= 2) {
    return {
      bg: "#fffde7",
      text: "#9a6b00",
      label: `${left} day${left === 1 ? "" : "s"} left`,
    };
  }
  return { bg: "#e8f5e9", text: "#2e7d32", label: `${left} days left` };
};

export const summarizeStorage = (storage) => {
  const items = storage?.items || [];
  if (!items.length) return null;
  const soonest = items.reduce((a, b) =>
    Number(b.freeDaysLeft) < Number(a.freeDaysLeft) ? b : a,
  );
  return {
    count: items.length,
    qty: storage.totals?.qty || 0,
    accrued: storage.totals?.accrued || 0,
    dailyCharge: storage.totals?.dailyCharge || 0,
    sent: storage.totals?.sent || 0,
    tone: freeDaysTone(soonest),
    expiredCount: items.filter((i) => Number(i.billableDays) > 0).length,
  };
};
