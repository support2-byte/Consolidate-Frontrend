const stepKey = (s) =>
  (s || "")
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/^(order|shipment) /, "")
    .replace(/^loaded into container$/, "loaded");

export const stepIndex = (steps, status) =>
  steps.findIndex((s) => stepKey(s) === stepKey(status));

export const normalizeShipments = (item, steps) => {
  const last = steps.length - 1;
  return (item?.shipments || []).map((sh) => {
    const idx = Math.max(stepIndex(steps, sh.status), 0);
    return {
      qty: Number(sh.qty) || 0,
      weight: Number(sh.weight) || 0,
      container: sh.container || null,
      status: sh.status || steps[0],
      idx,
      delivered: idx === last,
      eta: sh.eta || null,
      history: (sh.history || [])
        .filter((h) => h.status)
        .sort((a, b) => new Date(a.time) - new Date(b.time)),
    };
  });
};

export const earliestEta = (shipments) =>
  shipments
    .filter((s) => !s.delivered && s.eta)
    .map((s) => s.eta)
    .sort((a, b) => new Date(a) - new Date(b))[0] || null;

const toDate = (d) => {
  if (d instanceof Date) return d;
  const s = String(d);
  return new Date(
    /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? s : s.replace(" ", "T") + "Z",
  );
};

export const fmtDate = (d) =>
  d
    ? toDate(d).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const fmtDateTime = (d) =>
  d
    ? toDate(d).toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
