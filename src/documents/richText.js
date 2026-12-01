const ALLOWED = new Set([
  "P",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "STRIKE",
  "UL",
  "OL",
  "LI",
  "SPAN",
  "A",
  "H1",
  "H2",
  "H3",
  "BLOCKQUOTE",
]);
const COLOR_RE =
  /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|[a-z]{3,20})$/i;
const ALIGN = { center: "center", right: "right", justify: "justify" };

const escText = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const cleanNode = (node, doc) => {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === 3) return;
    if (child.nodeType !== 1) {
      child.remove();
      return;
    }
    if (!ALLOWED.has(child.tagName)) {
      if (
        ["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(child.tagName)
      ) {
        child.remove();
        return;
      }
      cleanNode(child, doc);
      child.replaceWith(...child.childNodes);
      return;
    }

    const cls = String(child.getAttribute("class") || "");
    const style = [];
    const align = (cls.match(/ql-align-(center|right|justify)/) || [])[1];
    if (align) style.push(`text-align:${ALIGN[align]}`);
    const indent = (cls.match(/ql-indent-(\d)/) || [])[1];
    if (indent) style.push(`padding-left:${Number(indent) * 2}em`);
    const color = (child.style && child.style.color) || "";
    const bg = (child.style && child.style.backgroundColor) || "";
    if (color && COLOR_RE.test(color)) style.push(`color:${color}`);
    if (bg && COLOR_RE.test(bg)) style.push(`background-color:${bg}`);
    const href = child.tagName === "A" ? child.getAttribute("href") || "" : "";

    [...child.attributes].forEach((a) => child.removeAttribute(a.name));
    if (style.length) child.setAttribute("style", style.join(";"));
    if (child.tagName === "A") {
      if (/^(https?:|mailto:)/i.test(href)) {
        child.setAttribute("href", href);
        child.setAttribute("target", "_blank");
        child.setAttribute("rel", "noopener noreferrer");
      } else {
        child.replaceWith(...child.childNodes);
        return;
      }
    }
    cleanNode(child, doc);
  });
};

export const sanitizeRichHtml = (html) => {
  const src = String(html ?? "");
  if (!src.trim()) return "";
  if (typeof DOMParser === "undefined") return escText(src);
  const doc = new DOMParser().parseFromString(
    `<body>${src}</body>`,
    "text/html",
  );
  cleanNode(doc.body, doc);
  return doc.body.innerHTML.trim();
};

export const looksLikeHtml = (v) => /<\/?[a-z][\s\S]*>/i.test(String(v ?? ""));

export const richToHtml = (v) => {
  const s = String(v ?? "");
  if (!s.trim()) return "";
  const out = looksLikeHtml(s)
    ? sanitizeRichHtml(s)
    : escText(s).replace(/\r?\n/g, "<br>");
  return isEmptyRichHtml(out) ? "" : out;
};

export const isEmptyRichHtml = (v) =>
  !String(v ?? "")
    .replace(/<br\s*\/?>/gi, "")
    .replace(/<\/?p>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .trim();

export const RICH_TEXT_CSS = `
.rt p { margin: 0 0 .35em; }
.rt p:last-child { margin-bottom: 0; }
.rt ul, .rt ol { margin: 0 0 .35em; padding-left: 1.4em; }
.rt li { margin: 0; }
.rt h1, .rt h2, .rt h3 { margin: 0 0 .3em; font-size: 1.1em; }
.rt a { color: inherit; }
`;
