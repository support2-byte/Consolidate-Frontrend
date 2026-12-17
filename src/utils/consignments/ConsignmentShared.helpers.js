import dayjs from "dayjs";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { toast } from "react-toastify";
import * as Yup from "yup";
import { alpha } from "@mui/material/styles";
import { api } from "../../libs/client";
import { buildHblPages, hblCss } from "../../generators/hblGenerator";
import { buildMblPages, mblCss } from "../../generators/mblGenerator";

export const buildDocHtml = (
  html,
  { title = "Document", pageMargin = "10mm", extraCss = "" } = {},
) => {
  const safeTitle = String(title).replace(/[\\/:*?"<>|]/g, "-");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title>
      <style>
        @page { size: A4; margin: ${pageMargin}; }
        html, body { margin: 0; padding: 0; background: #fff;
          -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        tr { page-break-inside: avoid; break-inside: avoid; }
        thead { display: table-header-group; }
        .section { page-break-inside: auto !important; }
        ${extraCss}
      </style></head><body>${html}</body></html>`;
};

export const saveBlob = (blob, title) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${String(title).replace(/[\\/:*?"<>|]/g, "-")}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

export const htmlToPdfBlob = async (doc, shared) => {
  const MM = 96 / 25.4;
  const A4W = 210;
  const A4H = 297;
  const m = doc.perChild ? 0 : Number(doc.marginMm ?? 10);
  const pageWpx = Math.round(A4W * MM);
  const bodyWpx = Math.round((A4W - 2 * m) * MM);

  const iframe = document.createElement("iframe");
  Object.assign(iframe.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${pageWpx}px`,
    height: "1200px",
    border: "0",
    opacity: "0",
    pointerEvents: "none",
    zIndex: "-1",
  });
  document.body.appendChild(iframe);
  try {
    await new Promise((resolve) => {
      iframe.onload = resolve;
      iframe.srcdoc = doc.html;
    });
    const idoc = iframe.contentDocument;
    const body = idoc.body;
    body.style.margin = "0";
    body.style.width = `${doc.perChild ? pageWpx : bodyWpx}px`;
    if (idoc.fonts?.ready) await idoc.fonts.ready;
    await Promise.all(
      Array.from(idoc.images).map((img) =>
        img.complete
          ? null
          : new Promise((r) => {
              img.onload = img.onerror = r;
            }),
      ),
    );

    const pdf =
      shared ||
      new jsPDF({
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      });
    let first = !shared?.hasContent;
    const addSlice = (canvas, sy, sh, xMm, yMm, wMm) => {
      const part = document.createElement("canvas");
      part.width = canvas.width;
      part.height = sh;
      const ctx = part.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, part.width, part.height);
      ctx.drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
      if (!first) pdf.addPage();
      first = false;
      pdf.hasContent = true;
      pdf.addImage(
        part.toDataURL("image/jpeg", 0.95),
        "JPEG",
        xMm,
        yMm,
        wMm,
        (sh * wMm) / canvas.width,
      );
    };

    if (doc.perChild) {
      const nodes = Array.from(body.children).filter(
        (el) => !/^(STYLE|SCRIPT)$/.test(el.tagName),
      );
      for (const el of nodes) {
        const canvas = await html2canvas(el, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
        });
        const pagePx = Math.floor((canvas.width * A4H) / A4W);
        for (let y = 0; y < canvas.height; y += pagePx) {
          const sliceH = Math.min(pagePx, canvas.height - y);
          if (sliceH < 4) break;
          addSlice(canvas, y, sliceH, 0, 0, A4W);
        }
      }
    } else {
      const total = Math.ceil(body.getBoundingClientRect().height);
      iframe.style.height = `${total + 20}px`;
      const top0 = body.getBoundingClientRect().top;

      const rects = [];
      const walker = idoc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        const range = idoc.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.height > 0)
            rects.push({ top: r.top - top0, bottom: r.bottom - top0 });
        }
      }
      const forced = [];
      body.querySelectorAll("*").forEach((el) => {
        const cs = idoc.defaultView.getComputedStyle(el);
        if (
          cs.breakBefore === "page" ||
          cs.breakBefore === "always" ||
          cs.pageBreakBefore === "always"
        ) {
          const t = el.getBoundingClientRect().top - top0;
          if (t > 1) forced.push(t);
        }
      });
      forced.sort((a, b) => a - b);

      const pageHpx = (A4H - 2 * m) * MM;
      const snap = (limit, start) => {
        let y = limit;
        let moved = true;
        while (moved) {
          moved = false;
          for (const r of rects) {
            if (r.top > start + 1 && r.top < y - 0.5 && r.bottom > y + 0.5) {
              y = r.top;
              moved = true;
            }
          }
        }
        return y;
      };

      const pages = [];
      let y0 = 0;
      while (y0 < total - 1) {
        let limit = y0 + pageHpx;
        const f = forced.find((t) => t > y0 + 1 && t < limit);
        let y1;
        if (f !== undefined) y1 = f;
        else y1 = limit >= total ? total : snap(limit, y0);
        if (y1 <= y0 + 1) y1 = Math.min(limit, total);
        pages.push([y0, y1]);
        y0 = y1;
      }

      const MAX_CHUNK = 9000;
      let i = 0;
      while (i < pages.length) {
        const cStart = pages[i][0];
        let j = i;
        while (j + 1 < pages.length && pages[j + 1][1] - cStart <= MAX_CHUNK)
          j++;
        const cEnd = pages[j][1];
        const canvas = await html2canvas(body, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          x: 0,
          y: cStart,
          width: body.offsetWidth,
          height: Math.ceil(cEnd - cStart),
          windowWidth: pageWpx,
          windowHeight: total + 20,
          scrollX: 0,
          scrollY: 0,
        });
        const sc = canvas.width / body.offsetWidth;
        for (let k = i; k <= j; k++) {
          const [a, b] = pages[k];
          const sy = Math.round((a - cStart) * sc);
          const sh = Math.min(canvas.height - sy, Math.round((b - a) * sc));
          if (sh < 4) continue;
          addSlice(canvas, sy, sh, m, m, A4W - 2 * m);
        }
        i = j + 1;
      }
    }
    return shared ? null : pdf.output("blob");
  } finally {
    iframe.remove();
  }
};

export const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const MAX_FILES = 5;

export const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export const fileDisplayName = (a) =>
  a.original_name || (a.public_id || "").split("/").pop();

export const docStatusColor = (s) =>
  s === "paid"
    ? "success"
    : s === "overdue"
      ? "error"
      : s === "void" || s === "draft"
        ? "default"
        : "warning";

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

export const overdueDays = (d, rfd) => {
  if (d.status !== "overdue" || !rfd) return null;
  const n = dayjs().startOf("day").diff(dayjs(rfd).startOf("day"), "day") + 1;
  return n > 3 ? n - 3 : null;
};

export const statusLabel = (d) => fmtStatus(d.status);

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

export const fmtMoney = (n, cur) =>
  `${cur} ${Number(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const FIN = {
  teal: "#0d6c6a",
  tealDark: "var(--rg-tealDark)",
  tealLight: "var(--rg-tealLight)",
  tealMid: "var(--rg-tealMid)",
  grey100: "var(--rg-grey100)",
};

export const sumBy = (rows, fn) =>
  rows.reduce((s, r) => s + Number(fn(r) || 0), 0);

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

export const docPaidAed = (d) => docTotalAed(d) - docBalanceAed(d);

export const MF_THEMES = {
  print: {
    outer: "#ddd",
    border: "#ddd",
    headBg: "#ffffff",
    headText: "#000",
    grpBg: "#f8f9fa",
    subBg: "#f5f5f5",
    totalBg: "#f5f5f5",
    totalText: "#000",
    catText: "#666",
  },
  container: {
    outer: "#e0e0e0",
    border: "#e0e0e0",
    headBg: "#f8f9fa",
    headText: "#000",
    grpBg: "#f8f9fa",
    subBg: "#e8f5e8",
    totalBg: "#e8f5e8",
    totalText: "#000",
    catText: "#666",
  },
};

export const mfStyles = (t) => {
  const cell = `border:1px solid ${t.border};padding:6px 8px;vertical-align:top;word-wrap:break-word;text-align:left;font-weight:normal;background:#fff;`;
  return {
    cell,
    num: `${cell}text-align:right;white-space:nowrap;`,
    grp: `${cell}background:${t.grpBg};font-weight:600;`,
    sub: `${cell}background:${t.subBg};font-weight:600;`,
    top: "",
    th: `border:1px solid ${t.outer};padding:6px 8px;background:${t.headBg};color:${t.headText};font-weight:bold;text-align:left;white-space:nowrap;text-transform:uppercase;`,
    total: `border:1px solid ${t.outer};padding:6px 8px;background:${t.totalBg};color:${t.totalText};font-weight:700;`,
  };
};

export const mfFmt = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const MANIFEST_COLGROUP = `
  <colgroup>
    <col style="width:5%"><col style="width:9%"><col style="width:15%"><col style="width:15%">
    <col style="width:9%"><col style="width:25%"><col style="width:10%"><col style="width:12%">
  </colgroup>`;

export const manifestHead = (t) => {
  const s = mfStyles(t);
  return `<thead><tr>${[
    "S.NO",
    "ORDER NO",
    "SENDER",
    "RECEIVER",
    "MARKS & NOS",
    "COMMODITY",
    "PKGS",
    "WEIGHT (KG)",
  ]
    .map((h) => `<th style="${s.th}">${h}</th>`)
    .join("")}</tr></thead>`;
};

export const buildGroupedManifestRows = (items = []) => {
  const groups = [];
  const map = new Map();
  items.forEach((it) => {
    if (!map.has(it.groupKey)) {
      const g = { ...it, items: [], totalPkgs: 0, totalWeight: 0 };
      map.set(it.groupKey, g);
      groups.push(g);
    }
    const g = map.get(it.groupKey);
    g.items.push(it);
    g.totalPkgs += Number(it.pkgs) || 0;
    g.totalWeight += Number(it.weight) || 0;
  });
  return groups.map((g, i) => ({ ...g, sno: i + 1 }));
};

export const renderGroupedManifestRows = (groups, t) => {
  const s = mfStyles(t);
  return groups
    .map((g) => {
      const multi = g.items.length > 1;
      const span = g.items.length + (multi ? 1 : 0);
      const itemCells = (it, top = "") => `
        <td style="${s.cell}${top}"><span style="display:block;color:${t.catText};font-size:8px;">${it.subcategory ? it.category : ""}</span>${it.subcategory || it.category}</td>
        <td style="${s.num}${top}">${Number(it.pkgs || 0).toLocaleString()}</td>
        <td style="${s.num}${top}">${mfFmt(it.weight)}</td>`;

      let html = `<tr>
        <td style="${s.grp}${s.top}text-align:center;" rowspan="${span}">${g.sno}</td>
        <td style="${s.grp}${s.top}" rowspan="${span}">${g.orderNo}</td>
        <td style="${s.grp}${s.top}" rowspan="${span}">${g.sender}</td>
        <td style="${s.grp}${s.top}" rowspan="${span}">${g.receiver}</td>
        <td style="${s.grp}${s.top}" rowspan="${span}">${g.marksAndNumber || "N/A"}</td>
        ${itemCells(g.items[0], s.top)}
      </tr>`;
      g.items.slice(1).forEach((it) => {
        html += `<tr>${itemCells(it)}</tr>`;
      });
      if (multi) {
        html += `<tr>
          <td style="${s.sub}">Subtotal</td>
          <td style="${s.sub}text-align:right;">${g.totalPkgs.toLocaleString()}</td>
          <td style="${s.sub}text-align:right;">${mfFmt(g.totalWeight)}</td>
        </tr>`;
      }
      return html;
    })
    .join("");
};

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(String(text));
    toast.success("Copied");
  } catch {
    toast.error("Copy failed");
  }
};

export const makeHandleStatusChange =
  ({
    setValues,
    statusOffsets,
    setEtaLoading,
    statuses,
    setEtaSuggestion,
    eta,
    setEta,
  }) =>
  (newStatusOrEvent) => {
    const newStatus =
      typeof newStatusOrEvent === "string"
        ? newStatusOrEvent
        : newStatusOrEvent.target.value;

    setValues((prev) => ({ ...prev, status: newStatus }));

    if (!statusOffsets || Object.keys(statusOffsets).length === 0) {
      console.warn("ETA offsets not loaded yet");
      return;
    }

    setEtaLoading(true);

    try {
      const matchedStatus = (statuses || []).find(
        (s) => s.consignment_status === newStatus,
      );
      const receiverStatus = matchedStatus?.order_status || newStatus;
      const offsetDays = statusOffsets[receiverStatus] ?? 0;

      const today = dayjs();
      const suggestedEta = today.add(offsetDays, "day").format("YYYY-MM-DD");

      setEtaSuggestion(suggestedEta);

      if (!eta || (typeof eta === "string" && !eta.trim())) {
        setEta(suggestedEta);
        setValues((prev) => ({ ...prev, eta: suggestedEta }));
      }
    } catch (err) {
      console.warn("ETA suggestion failed:", err);
      setEtaSuggestion(null);
    } finally {
      setEtaLoading(false);
    }
  };

export const makeLookupMissingIds =
  ({ values, options, setValues }) =>
  () => {
    const updates = {};
    let hasUpdate = false;
    const fuzzyMatch = (str1, str2) =>
      (str1 || "").trim().toLowerCase() === (str2 || "").trim().toLowerCase();
    if (
      values.shipperName &&
      !values.shipper &&
      options.third_parties.length > 0
    ) {
      const selected = options.third_parties.find(
        (tp) =>
          tp.type === "shipper" &&
          (fuzzyMatch(tp.company_name, values.shipperName) ||
            fuzzyMatch(tp.name, values.shipperName)),
      );
      if (selected) {
        updates.shipper = selected.id.toString();
        if (!values.shipperAddress || values.shipperAddress.trim() === "") {
          updates.shipperAddress =
            selected.address ||
            selected.full_address ||
            selected.company_address ||
            "";
        }
        hasUpdate = true;
      } else {
        console.warn("No shipper match found for:", values.shipperName);
      }
    }
    if (
      values.consigneeName &&
      !values.consignee &&
      options.third_parties.length > 0
    ) {
      const selected = options.third_parties.find(
        (tp) =>
          tp.type === "consignee" &&
          (fuzzyMatch(tp.company_name, values.consigneeName) ||
            fuzzyMatch(tp.name, values.consigneeName)),
      );
      if (selected) {
        updates.consignee = selected.id.toString();
        if (!values.consigneeAddress || values.consigneeAddress.trim() === "") {
          updates.consigneeAddress =
            selected.address ||
            selected.full_address ||
            selected.company_address ||
            "";
        }
        hasUpdate = true;
      } else {
        console.warn("No consignee match found for:", values.consigneeName);
      }
    }
    if (values.bankName && !values.bank && options.banks.length > 0) {
      const selected = options.banks.find(
        (b) =>
          fuzzyMatch(b.name, values.bankName) ||
          fuzzyMatch(b.bank_name, values.bankName),
      );
      if (selected) {
        updates.bank = selected.id.toString();
        hasUpdate = true;
      } else {
        console.warn("No bank match found for:", values.bankName);
      }
    }
    if (
      values.originName &&
      !values.origin &&
      options.originOptions.length > 0
    ) {
      const selected = options.originOptions.find((opt) =>
        fuzzyMatch(opt.label, values.originName),
      );
      if (selected) {
        updates.origin = selected.value;
        hasUpdate = true;
      } else {
        console.warn("No origin match found for:", values.originName);
      }
    }
    if (
      values.destinationName &&
      !values.destination &&
      options.destinationOptions.length > 0
    ) {
      const selected = options.destinationOptions.find((opt) =>
        fuzzyMatch(opt.label, values.destinationName),
      );
      if (selected) {
        updates.destination = selected.value;
        hasUpdate = true;
      } else {
        console.warn("No destination match found for:", values.destinationName);
      }
    }
    if (hasUpdate) {
      setValues((prev) => {
        const newValues = { ...prev, ...updates };
        return newValues;
      });
    }
  };

export const validationSchema = Yup.object({
  consignment_number: Yup.string().required("Consignment # is required"),
  shipper: Yup.string().required("Shipper is required"),
  consignee: Yup.string().required("Consignee is required"),
  origin: Yup.string().required("Origin is required"),
  destination: Yup.string().required("Destination is required"),
  eform: Yup.string()
    .matches(/^[A-Z]{3}-\d{6}$/, "Invalid format (e.g., ABC-123456)")
    .required("Eform # is required"),
  eform_date: Yup.date().required("Eform Date is required"),
  bank: Yup.string().required("Bank is required"),
  paymentType: Yup.string().required("Payment Type is required"),
  voyage: Yup.string()
    .min(3, "Voyage must be at least 3 characters")
    .required("Voyage is required"),
  consignment_value: Yup.number()
    .min(0)
    .required("Consignment Value is required"),
  vessel: Yup.string().test(
    "vessel-required",
    "Vessel is required",
    function (v) {
      return Boolean(v) || Boolean(this.parent?.vesselName?.trim());
    },
  ),
  netWeight: Yup.number().min(0).required("Net Weight is required"),
  gross_weight: Yup.number().min(0).required("Gross Weight is required"),

  containers: Yup.array()
    .of(
      Yup.object({
        containerNo: Yup.string().required("Container No. is required"),
      }),
    )
    .min(1, "At least one container is required"),

  orders: Yup.array(),

  assignments: Yup.array()
    .of(
      Yup.object({
        orderId: Yup.number().required(),
        shippingDetailId: Yup.number().required(),
        containerNo: Yup.string().required(),
      }),
    )
    .optional(),
});

export const editValidationSchema = validationSchema.shape({
  containers: Yup.array().of(
    Yup.object({
      containerNo: Yup.string().required("Container No. is required"),
    }),
  ),
});

export const handleNumberFocus = (e) => {
  e.target.select();
};

export const makeHandleBankChange =
  ({ handleChange, options, setValues }) =>
  (e) => {
    const { name, value } = e.target;
    if (name !== "bank") return;
    handleChange(e);
    if (options.banks.length > 0) {
      const selectedBank = options.banks.find((b) => b.id.toString() === value);
      if (selectedBank) {
        setValues((prev) => ({
          ...prev,
          bankName:
            selectedBank.name ||
            selectedBank.bank_name ||
            selectedBank.title ||
            "",
        }));
      } else {
        setValues((prev) => ({ ...prev, bankName: "" }));
      }
    } else {
      setValues((prev) => ({ ...prev, bankName: "" }));
    }
  };

export const teal = "#0d6c6a";

export const orange = "#f58220";

export const span = (n) => ({
  gridColumn: {
    xs: "span 12",
    sm: `span ${n === 3 ? 6 : n}`,
    md: `span ${n}`,
  },
});

export const gridSx = {
  display: "grid",
  gridTemplateColumns: "repeat(12, 1fr)",
  gap: 2,
};

export const outlineBtn = {
  borderColor: orange,
  color: orange,
  "&:hover": {
    borderColor: "#e65100",
    backgroundColor: alpha(orange, 0.1),
  },
};

export const headCellSx = {
  bgcolor: teal,
  color: "#fff",
  fontWeight: "bold",
  whiteSpace: "nowrap",
};

export const orderHeaders = [
  "",
  "Booking Ref",
  "Form No",
  "POL",
  "POD",
  "Sender",
  "Receivers",
  "Items",
  "Containers",
  "Assign Weight & Boxes",
  "Status",
];

export const makeDocuments = ({
  setHblOrderId,
  setHblItemId,
  setHblCompanyId,
  setHblCustomText,
  setHblModalOpen,
  setMblCompanyId,
  setMblVariant,
  setMblCustomText,
  setMblModalOpen,
  docModeRef,
  generateManifestPDFWithCanvas,
  values,
  orders,
  includedOrders,
  generateContainersAndOrdersPDFWithCanvas,
}) => [
  {
    icon: "📄",
    title: "HBL (Shipments & Orders)",
    text: "House bill of lading with all shipments and orders in this consignment.",
    run: async () => {
      setHblOrderId("");
      setHblItemId("all");
      setHblCompanyId("");
      setHblCustomText("");
      setHblModalOpen(true);
    },
  },
  {
    icon: "📄",
    title: "MBL (Master Bill of Lading)",
    text: "Master bill of lading for the whole consignment, with all containers and cargo.",
    run: async () => {
      setMblCompanyId("");
      setMblVariant("original");
      setMblCustomText("");
      setMblModalOpen(true);
    },
  },
  {
    icon: "🖨️",
    title: "Print Manifest",
    text: "Cargo manifest listing every shipment.",
    run: async (mode) => {
      docModeRef.current = mode;
      await generateManifestPDFWithCanvas(values, orders);
    },
  },
  {
    icon: "🖨️",
    title: "Print Manifest with Subcategory",
    text: "Manifest with items grouped by product subcategory.",
    run: async (mode) => {
      docModeRef.current = mode;
      await generateManifestPDFWithCanvas(values, orders, includedOrders, true);
    },
  },
  {
    icon: "📄",
    title: "Container & Orders PDF",
    text: "Each container with the orders loaded in it.",
    run: async (mode) => {
      docModeRef.current = mode;
      await generateContainersAndOrdersPDFWithCanvas(values, orders);
    },
  },
];

export const makeBillingTotals = ({ billingRows }) =>
  billingRows.reduce(
    (t, r) => {
      t.revenue += r.invoiceTotal || 0;
      t.cost += r.vendorTotal || 0;
      t.draft += r.draftInvoiceTotal || 0;
      t.received += r.received || 0;
      t.paidOut += r.paidOut || 0;
      t.toCollect += r.toCollect || 0;
      t.toPay += r.toPay || 0;
      if (r.rateMissing) t.missing += 1;
      return t;
    },
    {
      revenue: 0,
      cost: 0,
      draft: 0,
      received: 0,
      paidOut: 0,
      toCollect: 0,
      toPay: 0,
      missing: 0,
    },
  );

export const makeOpenDocPdf =
  ({ setPdfLoadingId, setPreviewDoc }) =>
  async (kind, doc) => {
    setPdfLoadingId(doc.id);
    try {
      const path =
        kind === "Bill"
          ? `/api/zoho-invoice/bill/${doc.id}/pdf`
          : `/api/zoho-invoice/${doc.id}/pdf`;
      const { data } = await api.get(path, { responseType: "blob" });
      setPreviewDoc({
        kind,
        doc,
        url: URL.createObjectURL(new Blob([data], { type: "application/pdf" })),
      });
    } catch {
      toast.error("Failed to load PDF.");
    } finally {
      setPdfLoadingId(null);
    }
  };

export const makeBuildHblOrders =
  ({ options, values, orders }) =>
  (hblFilter) => {
    const vesselName =
      options.vesselOptions?.find((v) => v.value === String(values.vessel))
        ?.label || "";
    const consignment = {
      consignment_number: values.consignment_number,
      mbl_number: values.mbl_number,
      vessel: vesselName,
      voyage: values.voyage,
      eform: values.eform,
      eform_date: values.eform_date
        ? dayjs(values.eform_date).format("YYYY-MM-DD")
        : "",
      seal_no: values.seal_no,
    };
    return orders
      .filter((o) => !hblFilter?.orderId || o.id === hblFilter.orderId)
      .map((o) => ({
        ...o,
        consignment,
        sender_name: o.sender_name || o.sender?.name || "",
        sender_address: o.sender_address || o.sender?.address || "",
        place_of_loading: values.originName,
        place_of_discharge: values.destinationName,
        place_of_delivery: values.destinationName,
        receivers: (o.receivers || [])
          .map((r) => ({
            ...r,
            shippingdetails: (r.shippingdetails || []).filter(
              (d) => !hblFilter?.itemId || d.id === hblFilter.itemId,
            ),
          }))
          .filter((r) => r.shippingdetails.length > 0),
      }))
      .filter((o) => o.receivers.length > 0);
  };

export const makeBuildHblDoc =
  ({
    companies,
    hblCompanyId,
    buildHblOrders,
    hblOrderId,
    hblItemId,
    values,
    getPortNameByName,
    hblCustomText,
  }) =>
  (all) => {
    const company = (companies || []).find((c) => c.id === hblCompanyId);
    if (!company) return null;
    const hblOrders = buildHblOrders(
      all
        ? null
        : {
            orderId: hblOrderId,
            itemId: hblItemId === "all" ? null : hblItemId,
          },
    );
    if (!hblOrders.length) {
      toast.warning("No items found for the selected order/item.");
      return null;
    }
    const title = all
      ? `HBL-${values.consignment_number}`
      : `HBL-${hblOrders[0].rgl_booking_number || hblOrders[0].id}`;
    const pages = buildHblPages(hblOrders, company, getPortNameByName, {
      customText: hblCustomText,
    }).join("");
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
      <style>
        @page { size: A4; margin: 0; }
        html, body { margin: 0; padding: 0; background: #fff;
          -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        tr { page-break-inside: avoid; break-inside: avoid; }
        thead { display: table-header-group; }
        .section { page-break-inside: auto !important; }
        ${hblCss(company)}
      </style></head><body>${pages}</body></html>`;
    return { html, title };
  };

export const makeHblOutput =
  ({ runAction, buildHblDoc, deliverDoc, setHblModalOpen }) =>
  (all, mode) =>
    runAction(`hbl-${all ? "all" : "one"}-${mode}`, async () => {
      const doc = buildHblDoc(all);
      if (!doc) return;
      await deliverDoc(
        {
          ...doc,
          heading: "House Bill of Lading",
          logType: "HBL (Shipments & Orders)",
          marginMm: 0,
          perChild: true,
        },
        mode,
      );
      setHblModalOpen(false);
    });

export const makeMblOutput =
  ({
    runAction,
    companies,
    mblCompanyId,
    effectiveConsignmentId,
    docModeRef,
    showDoc,
    mblVariant,
    mblCustomText,
    getPortNameByName,
    values,
    setMblModalOpen,
  }) =>
  (mode) =>
    runAction(`mbl-${mode}`, async () => {
      const company = (companies || []).find((c) => c.id === mblCompanyId);
      const { data } = await api.get(
        `/api/orders/consignment-mbl/${effectiveConsignmentId}`,
      );
      docModeRef.current = mode;
      await showDoc(
        buildMblPages(data, company, mblVariant, {
          customText: mblCustomText,
          getPortName: getPortNameByName,
        }).join(""),
        {
          title: `MBL-${values.consignment_number}`,
          pageMargin: "0",
          extraCss: mblCss(company),
          heading: "Master Bill of Lading",
          logType: "MBL",
          perChild: true,
        },
      );
      setMblModalOpen(false);
    });
