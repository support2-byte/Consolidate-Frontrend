// Theme-aware wrapper around ./statusColors (put this file next to statusColors.js).
// Light mode returns exactly the original colors; dark mode returns solid dark tints
// with lighter text. bg/text become (theme) => color functions, which MUI `sx` accepts.
import * as raw from "./statusColors";

export * from "./statusColors";

const toRgb = (hex) => {
  let h = hex.replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((x) => x + x)
      .join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

const toHsl = ([r, g, b]) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
};

const hslToHex = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return (
    "#" +
    [f(0), f(8), f(4)]
      .map((x) =>
        Math.round(x * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};

const PAPER = [24, 34, 53];
const BASES = [
  [15, [211, 47, 47]],
  [50, [245, 130, 32]],
  [70, [245, 158, 11]],
  [160, [46, 125, 50]],
  [190, [15, 118, 110]],
  [250, [25, 118, 210]],
  [330, [156, 39, 176]],
  [361, [211, 47, 47]],
];
const hex = (rgb) =>
  "#" + rgb.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");

const darkBg = (c) => {
  const [h, s, l] = toHsl(toRgb(c));
  if (l < 0.84) return null; // already a mid/dark color
  if (s < 0.18) return "#243044";
  const base = BASES.find(([lim]) => h < lim)[1];
  return hex(PAPER.map((p, i) => 0.76 * p + 0.24 * base[i]));
};

const darkText = (c) => {
  const [h, s, l] = toHsl(toRgb(c));
  if (l >= 0.5 || s < 0.2) return null;
  return hslToHex(h, Math.min(s, 0.7), 0.74);
};

const isHex = (v) =>
  typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

export const getStatusColors = (status) => {
  const c = raw.getStatusColors(status);
  if (!c) return c;
  const out = { ...c };
  if (isHex(c.bg)) {
    const d = darkBg(c.bg);
    if (d) out.bg = (t) => (t.palette.mode === "dark" ? d : c.bg);
  }
  if (isHex(c.text)) {
    const d = darkText(c.text);
    if (d) out.text = (t) => (t.palette.mode === "dark" ? d : c.text);
  }
  return out;
};
