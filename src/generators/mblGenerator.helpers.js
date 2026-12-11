export const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const tint = (hex, op = 0.1) => {
  const c = (hex || "#cccccc").replace("#", "");
  return `rgba(${parseInt(c.substring(0, 2), 16)}, ${parseInt(c.substring(2, 4), 16)}, ${parseInt(c.substring(4, 6), 16)}, ${op})`;
};

export const nl = (v) => (v ? esc(v).replace(/\r?\n/g, "<br>") : "");

export const catName = (i) => i.category || "Unknown";

export const LINES_PER_PAGE = 3;

export const kg = (n) =>
  Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });

export const emptyDoc = (title) =>
  `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title></head><body><p style="font-family:Arial;font-weight:bold;">No consignment is linked to this order yet.</p></body></html>`;
