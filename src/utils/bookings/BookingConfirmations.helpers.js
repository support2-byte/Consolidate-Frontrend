const STATE_META = {
  waiting: { label: "Awaiting signer", color: "default" },
  queued: { label: "Email queued", color: "default" },
  opened: { label: "Opened", color: "info" },
  submitted: { label: "Submitted", color: "warning" },
  review: { label: "Needs review", color: "warning" },
  approved: { label: "Approved", color: "success" },
  rejected: { label: "Rejected", color: "error" },
  cancelled: { label: "Cancelled", color: "default" },
};

export const FILTERS = [
  { value: "all", label: "All" },
  { value: "attention", label: "Needs my review" },
  { value: "waiting", label: "Waiting on signers" },
  { value: "ready", label: "Ready to import" },
  { value: "imported", label: "Imported" },
];

export const metaFor = (state) => STATE_META[state] || STATE_META.waiting;

export const fmtDate = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
};

export const fmtDateTime = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
};

const firstParty = (rows) => (rows && rows.length ? rows[0] : null);

export const rowParties = (b) => [
  firstParty(b.senders),
  firstParty(b.receivers),
];

export const needsReview = (b) =>
  rowParties(b).some((p) => p && p.state === "review");

export const senderApproved = (b) => {
  const s = firstParty(b.senders);
  return !!s && ["approved", "submitted"].includes(s.state) && !s.managed
    ? true
    : !!s && s.state === "approved";
};

export const isWaiting = (b) =>
  rowParties(b).some(
    (p) => p && ["waiting", "queued", "opened"].includes(p.state),
  );

export const downloadFile = async (src, name) => {
  if (!src) return;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = name || "file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  } catch {
    window.open(src, "_blank", "noopener,noreferrer");
  }
};

export const safeName = (v) =>
  String(v || "file")
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .trim() || "file";

export const kycDocLabel = (a, i, list) => {
  if (a.docType === "passport") return "Passport";
  if (a.docType === "emirates_id") return "Emirates ID";
  if (list.length === 2) return i === 0 ? "Passport" : "Emirates ID";
  return `KYC document ${i + 1}`;
};
