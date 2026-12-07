import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useContext,
} from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  FormControl,
  Select,
  MenuItem,
  TextField,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  Divider,
  Tooltip as TooltipMui,
  FormHelperText,
  Slide,
  Fade,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Checkbox,
  TableContainer,
  Paper,
  TablePagination,
  Tooltip,
  Chip,
  Stack,
  Grid,
  Avatar,
  CircularProgress,
  Card as MuiCard,
  AlertTitle,
  Tabs,
  Tab,
  InputAdornment,
  Collapse,
  ToggleButton,
  ToggleButtonGroup,
  Link,
  Autocomplete,
} from "@mui/material";
import { toast } from "react-toastify";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import InfoIcon from "@mui/icons-material/Info";
import dayjs from "dayjs";
import * as Yup from "yup";
import { styled, useTheme, alpha } from "@mui/material/styles";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import ExpandMoreIconMui from "@mui/icons-material/ExpandMore";
import { useParams } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import DeleteIconMui from "@mui/icons-material/Delete";
import DescriptionIcon from "@mui/icons-material/Description";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import DateRangeIcon from "@mui/icons-material/DateRange";
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import BusinessIcon from "@mui/icons-material/Business";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import PieChartOutlineIcon from "@mui/icons-material/PieChartOutline";
import { useBlocker } from "react-router-dom";
import UpdateIcon from "@mui/icons-material/Update";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DownloadIcon from "@mui/icons-material/Download";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import SearchIcon from "@mui/icons-material/Search";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { api } from "../../api";
import { useNavigate } from "react-router-dom";
import ContainersTabs from "../Containers/Containers";
import ContainerModule from "../Containers/Containers";
import { Navigate, useLocation } from "react-router-dom";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import autoTable from "jspdf-autotable";
import { applyPlugin } from "jspdf-autotable";
import logoPic from "../../assets/logo-2.png";
import { useAuth } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { getStatusColors } from "../../Utlis/statusColorsTheme";
import {
  isLockedStatus,
  consignmentLockedMessage,
  buildStatusRankMap,
  isBackwardStatus,
  etaWindow,
  isEtaInWindow,
} from "../../constants/lockedStatuses";
import { buildMblPages, mblCss } from "../../documents/mblGenerator";
import { buildHblPages, hblCss } from "../../documents/hblGenerator";
import RichTextEditor from "../../components/RichTextEditor";

applyPlugin(jsPDF);

const buildDocHtml = (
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

const saveBlob = (blob, title) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${String(title).replace(/[\\/:*?"<>|]/g, "-")}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

const htmlToPdfBlob = async (doc) => {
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

    const pdf = new jsPDF({
      unit: "mm",
      format: "a4",
      orientation: "portrait",
    });
    let first = true;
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
      // Documents that are already built as fixed pages (HBL, MBL)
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
      // Flowing documents (manifests, notes): split into pages without
      // cutting through a line of text, honouring forced page breaks.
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
    return pdf.output("blob");
  } finally {
    iframe.remove();
  }
};

const printHtml = (
  html,
  { title = "Document", pageMargin = "10mm", extraCss = "" } = {},
) =>
  new Promise((resolve) => {
    const safeTitle = String(title).replace(/[\\/:*?"<>|]/g, "-");
    const iframe = document.createElement("iframe");
    Object.assign(iframe.style, {
      position: "fixed",
      right: "0",
      bottom: "0",
      width: "0",
      height: "0",
      border: "0",
    });
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title>
      <style>
        @page { size: A4; margin: ${pageMargin}; }
        html, body { margin: 0; padding: 0; background: #fff;
          -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        tr { page-break-inside: avoid; break-inside: avoid; }
        thead { display: table-header-group; }
        .section { page-break-inside: auto !important; }
        ${extraCss}
      </style></head><body>${html}</body></html>`);
    doc.close();

    const prevTitle = document.title;
    document.title = safeTitle;
    let done = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      document.title = prevTitle;
      iframe.remove();
      resolve();
    };

    setTimeout(async () => {
      await Promise.all(
        Array.from(doc.images).map((img) =>
          img.complete
            ? null
            : new Promise((r) => {
                img.onload = img.onerror = r;
              }),
        ),
      );
      const win = iframe.contentWindow;
      win.onafterprint = cleanup;
      win.focus();
      win.print();
      setTimeout(cleanup, 60000);
    }, 300);
  });

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
const fileDisplayName = (a) =>
  a.original_name || (a.public_id || "").split("/").pop();

const docStatusColor = (s) =>
  s === "paid"
    ? "success"
    : s === "overdue"
      ? "error"
      : s === "void" || s === "draft"
        ? "default"
        : "warning";

const fmtStatus = (s = "") =>
  s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

// Collapsed-row status: all paid -> "Paid"; some paid -> "Paid (1/4)";
// none paid -> the most urgent status of the docs (Overdue, Draft, ...)
const STATUS_PRIORITY = [
  "overdue",
  "partially_paid",
  "unpaid",
  "sent",
  "viewed",
  "draft",
];
const groupStatus = (liveDocs) => {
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

// Bills fetched by consignment whose Zoho order number is not the system form
// number: show the consignment number instead of the form number.
const consOf = (d) => d.consignmentNumber || d.consignment_number || null;
const groupLabel = (g, fallback) => {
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

const overdueDays = (d, rfd) => {
  if (d.status !== "overdue" || !rfd) return null;
  const n = dayjs().startOf("day").diff(dayjs(rfd).startOf("day"), "day") + 1;
  // 3 days are free: day 4 after RFD is "overdue by 1 day"
  return n > 3 ? n - 3 : null;
};

const statusLabel = (d) => fmtStatus(d.status);

const overdueNote = (d, kind, rfd) => {
  const n = kind === "Invoice" ? overdueDays(d, rfd) : null;
  if (!n) return null;
  return (
    <Typography
      variant="caption"
      display="block"
      sx={{ color: "error.main", fontWeight: 600, mt: 0.25 }}
    >
      Overdue by {n} {n === 1 ? "day" : "days"} · late charges may apply
    </Typography>
  );
};

const fmtEtaDMY = (v) => {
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

const fmtMoney = (n, cur) =>
  `${cur} ${Number(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const FIN = {
  teal: "#0d6c6a",
  tealDark: "var(--rg-tealDark)",
  tealLight: "var(--rg-tealLight)",
  tealMid: "var(--rg-tealMid)",
  grey100: "var(--rg-grey100)",
};

const sumBy = (rows, fn) => rows.reduce((s, r) => s + Number(fn(r) || 0), 0);

const docBalanceAed = (d) =>
  d.currency === "AED"
    ? Number(d.balance || 0)
    : Number(d.balance || 0) * Number(d.exchangeRate || 0);

const docTotalAed = (d) =>
  d.totalAed != null
    ? Number(d.totalAed)
    : d.currency === "AED"
      ? Number(d.total || 0)
      : 0;

const fmtAed = (n) => (n == null ? "-" : fmtMoney(n, "AED"));

const pickDate = (list, mode) => {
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

const docPaidAed = (d) => docTotalAed(d) - docBalanceAed(d);

const FinStatCard = ({ icon, value, label, sub, color }) => (
  <Box
    sx={{
      bgcolor: alpha(color, 0.1),
      borderRadius: 2.5,
      px: 1.75,
      py: 1.5,
    }}
  >
    <Box sx={{ color, display: "flex", mb: 0.5, "& svg": { fontSize: 18 } }}>
      {icon}
    </Box>
    <Typography sx={{ color, fontWeight: 700, fontSize: 20, lineHeight: 1.2 }}>
      {value}
    </Typography>
    <Typography
      sx={{ fontWeight: 600, fontSize: 13, color: "text.primary", mt: 0.25 }}
    >
      {label}
    </Typography>
    <Typography sx={{ color, fontWeight: 600, fontSize: 12 }}>{sub}</Typography>
  </Box>
);

const getRowBoundaries = (container, scale) => {
  const containerRect = container.getBoundingClientRect();
  return Array.from(container.querySelectorAll("tr")).map((row) => {
    const r = row.getBoundingClientRect();
    return {
      top: (r.top - containerRect.top) * scale,
      bottom: (r.bottom - containerRect.top) * scale,
    };
  });
};

const getSafeSliceEnd = (rowBoundaries, startY, desiredEnd) => {
  let safeEnd = desiredEnd;
  for (const row of rowBoundaries) {
    if (row.top >= startY && row.top < desiredEnd && row.bottom > desiredEnd) {
      safeEnd = row.top;
      break;
    }
  }
  return safeEnd > startY ? safeEnd : desiredEnd;
};

const collectTextItems = (container) => {
  const cRect = container.getBoundingClientRect();
  const items = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || /^(STYLE|SCRIPT)$/.test(parent.tagName)) continue;
    const fs = parseFloat(getComputedStyle(parent).fontSize) || 10;
    const re = /\S+/g;
    let m;
    let line = null;
    while ((m = re.exec(node.nodeValue))) {
      const word = m[0].replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "");
      if (!word) continue;
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const top = r.top - cRect.top;
      const left = r.left - cRect.left;
      if (line && Math.abs(line.top - top) < 2 && left >= line.left) {
        line.text += " " + word;
        line.width = left + r.width - line.left;
      } else {
        line = { text: word, left, top, width: r.width, height: r.height, fs };
        items.push(line);
      }
    }
  }
  return items;
};

const addTextLayer = (
  pdf,
  items,
  { scale, pxPerMm, startY, sliceHeightPx, marginMm },
) => {
  pdf.setFont("helvetica", "normal");
  items.forEach((it) => {
    const topPx = it.top * scale;
    const midPx = topPx + (it.height * scale) / 2;
    if (midPx < startY || midPx >= startY + sliceHeightPx) return;
    pdf.setFontSize(((it.fs * scale) / pxPerMm) * (72 / 25.4));
    const x = marginMm + (it.left * scale) / pxPerMm;
    const y = marginMm + (topPx - startY) / pxPerMm;
    const targetW = (it.width * scale) / pxPerMm;
    const charSpace =
      it.text.length > 1
        ? (targetW - pdf.getTextWidth(it.text)) / it.text.length
        : 0;
    pdf.text(it.text, x, y, {
      baseline: "top",
      renderingMode: "invisible",
      charSpace,
    });
  });
};

const MF_THEMES = {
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

const mfStyles = (t) => {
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

const mfFmt = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const MANIFEST_COLGROUP = `
  <colgroup>
    <col style="width:5%"><col style="width:9%"><col style="width:15%"><col style="width:15%">
    <col style="width:9%"><col style="width:25%"><col style="width:10%"><col style="width:12%">
  </colgroup>`;

const manifestHead = (t) => {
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

const buildGroupedManifestRows = (items = []) => {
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

const renderGroupedManifestRows = (groups, t) => {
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

const CustomTextField = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  type = "text",
  startAdornment,
  endAdornment,
  multiline,
  rows,
  readOnly,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => (
  <TooltipMui title={tooltip || ""}>
    <TextField
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      label={`${label}${required ? "*" : ""}`}
      type={type}
      multiline={multiline}
      rows={rows}
      fullWidth
      error={error}
      helperText={helperText}
      InputProps={{
        startAdornment,
        endAdornment,
        readOnly,
        sx: readOnly ? { backgroundColor: "action.hover" } : undefined,
      }}
      {...props}
    />
  </TooltipMui>
);

const CustomSelect = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  options,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => {
  const labelId = `${name}-label`;

  const getSafeValue = (opt) =>
    typeof opt === "object" ? (opt.value ?? opt.label ?? opt.name ?? "") : opt;

  const validValue =
    options.length > 0 && options.some((opt) => getSafeValue(opt) === value)
      ? (value ?? name)
      : options.length === 0 && value
        ? value
        : "";

  return (
    <TooltipMui title={tooltip || ""}>
      <FormControl fullWidth error={error}>
        <InputLabel id={labelId}>{`${label}${required ? "*" : ""}`}</InputLabel>
        <Select
          name={name}
          value={validValue}
          onChange={onChange}
          onBlur={onBlur}
          labelId={labelId}
          label={`${label}${required ? "*" : ""}`}
          {...props}
        >
          {options?.map((opt, index) => {
            const safeKey = getSafeValue(opt) || index.toString();
            const safeValue = getSafeValue(opt);
            const safeText =
              typeof opt === "object"
                ? (opt.label ?? opt.value ?? opt.name ?? "")
                : opt;
            const safeDisabled =
              typeof opt === "object" ? !!opt.disabled : false; // NEW
            return (
              <MenuItem key={safeKey} value={safeValue} disabled={safeDisabled}>
                {safeText}
              </MenuItem>
            );
          })}
        </Select>
        {helperText && (
          <Typography variant="caption" color="error">
            {helperText}
          </Typography>
        )}
      </FormControl>
    </TooltipMui>
  );
};

const CustomDatePicker = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => (
  <TooltipMui title={tooltip || ""}>
    <DatePicker
      label={`${label}${required ? "*" : ""}`}
      value={value}
      onChange={(newValue) => onChange({ target: { name, value: newValue } })}
      onClose={onBlur}
      slotProps={{
        textField: {
          fullWidth: true,
          error,
          helperText,
          ...props,
        },
      }}
    />
  </TooltipMui>
);

const LoadingBtn = ({
  loading = false,
  disabled = false,
  startIcon,
  children,
  ...props
}) => (
  <Button
    disabled={loading || disabled}
    startIcon={
      loading ? <CircularProgress size={16} color="inherit" /> : startIcon
    }
    {...props}
  >
    {children}
  </Button>
);

const ConsignmentPage = ({ consignmentId: propConsignmentId }) => {
  const context = useAuth();
  const canViewJobDetails = context.isSuperAdmin() || context.isAdmin();
  const theme = useTheme();
  const [tab, setTab] = useState("details");
  const [shipmentSearch, setShipmentSearch] = useState("");
  const [shipmentStatus, setShipmentStatus] = useState("");
  const [expandedOrders, setExpandedOrders] = useState(new Set());
  const [previewDoc, setPreviewDoc] = useState(null);
  const [billingRows, setBillingRows] = useState([]);
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingSyncing, setBillingSyncing] = useState(false);
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [financeView, setFinanceView] = useState("invoices");
  const [expandedForms, setExpandedForms] = useState({});

  const [attachments, setAttachments] = useState([]);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const runAction = async (key, fn) => {
    if (busyAction) return;
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  };

  const toggleOrder = (orderId) =>
    setExpandedOrders((prev) => {
      const next = new Set(prev);
      next.has(orderId) ? next.delete(orderId) : next.add(orderId);
      return next;
    });

  const logPrint = (documentType) => {
    if (!effectiveConsignmentId) return;
    api
      .post(`/api/consignments/${effectiveConsignmentId}/manifest-prints`, {
        document_type: documentType,
      })
      .catch(() => {});
  };

  const docModeRef = useRef("preview");

  const downloadDoc = async (doc) => {
    if (!doc || docDownloading) return;
    setDocDownloading(true);
    try {
      const blob = doc.blob || (await htmlToPdfBlob(doc));
      saveBlob(blob, doc.title);
      logPrint(doc.logType);
    } catch (err) {
      console.error("Document download failed:", err);
      toast.error(`Failed to download ${doc.heading || "document"}.`);
    } finally {
      setDocDownloading(false);
    }
  };

  const closeDoc = () =>
    setDocPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });

  const deliverDoc = async (doc, mode) => {
    if (mode === "download") return downloadDoc(doc);
    try {
      const blob = await htmlToPdfBlob(doc);
      setDocPreview({ ...doc, blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      console.error("Document preview failed:", err);
      toast.error(`Failed to preview ${doc.heading || "document"}.`);
    }
  };

  const showDoc = (html, opts = {}) =>
    deliverDoc(
      {
        html: buildDocHtml(html, opts),
        title: opts.title || "Document",
        heading: opts.heading || "Document",
        logType: opts.logType || opts.heading || "Document",
        marginMm: parseFloat(opts.pageMargin ?? "10mm") || 0,
        perChild: !!opts.perChild,
      },
      docModeRef.current,
    );

  const user_id = context.user.id;
  const currentDate = dayjs();
  const {
    places,
    statuses,
    companies,
    thirdParties,
    banks,
    paymentTypes,
    vessels,
    shippingLines,
    currencies,
    ensure,
  } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [canEdit, setCanEdit] = useState(true);
  const { consignmentId: urlConsignmentId } = useParams();
  const location = useLocation();

  const [clearedItemIds, setClearedItemIds] = useState(new Set());

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [error, setError] = useState(null);
  const effectiveConsignmentId =
    urlConsignmentId || location.state?.consignmentId || propConsignmentId;
  const [mode, setMode] = useState(effectiveConsignmentId ? "edit" : "add");
  const [savedStatus, setSavedStatus] = useState("");
  const statusLocked = mode === "edit" && isLockedStatus(savedStatus);
  const [savedEta, setSavedEta] = useState("");
  const [initialValues, setInitialValues] = useState(null);
  const [values, setValues] = useState({
    id: "",
    consignment_number: "",
    status: "Draft",
    remarks: "",
    shipper: "",
    shipperName: "",
    shipperAddress: "",
    consignee: "",
    consigneeName: "",
    consigneeAddress: "",
    origin: "",
    originName: "",
    destination: "",
    destinationName: "",
    eform: "",
    eform_date: currentDate,
    bank: "",
    bankName: "",
    paymentType: "",
    voyage: "",
    consignment_value: 0,
    currency_code: "",
    eta: currentDate,
    vessel: "",
    shippingLine: "",
    delivered: 0,
    pending: 0,
    seal_no: "",
    netWeight: 0,
    gross_weight: 0,
    containers: [],
    orders: [],
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [eta, setEta] = useState(null);
  const [etaSuggestion, setEtaSuggestion] = useState(null);
  const [etaLoading, setEtaLoading] = useState(false);
  const [statusOffsets, setStatusOffsets] = useState({});

  const [options, setOptions] = useState({
    third_parties: [],
    banks: [],
    shipperOptions: [],
    consigneeOptions: [],
    originOptions: [],
    destinationOptions: [],
    bankOptions: [],
    paymentTypeOptions: [],
    vesselOptions: [],
    shippingLineOptions: [],
    currencyOptions: [],
    statusOptions: [],
    containerStatusOptions: [],
  });

  const [containerModalOpen, setContainerModalOpen] = useState(false);
  const [selectedContainers, setSelectedContainers] = useState([]);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [containers, setContainers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [containersLoading, setContainersLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [addedContainerIds, setAddedContainerIds] = useState([]);
  const [orderPage, setOrderPage] = useState(0);
  const [orderRowsPerPage, setOrderRowsPerPage] = useState(100);
  const [orderTotal, setOrderTotal] = useState(0);
  const [filters, setFilters] = useState({ status: "", booking_ref: "" });
  const [containerErrors, setContainerErrors] = useState({});
  const [hblModalOpen, setHblModalOpen] = useState(false);
  const [docPreview, setDocPreview] = useState(null);
  const [docDownloading, setDocDownloading] = useState(false);
  const [hblOrderId, setHblOrderId] = useState("");
  const [hblItemId, setHblItemId] = useState("all");
  const [hblCompanyId, setHblCompanyId] = useState("");
  const [mblModalOpen, setMblModalOpen] = useState(false);
  const [mblCompanyId, setMblCompanyId] = useState("");
  const [mblVariant, setMblVariant] = useState("original");
  const [hblCustomText, setHblCustomText] = useState("");
  const [mblCustomText, setMblCustomText] = useState("");

  const setContainerError = (path, message) => {
    setContainerErrors((prev) => ({ ...prev, [path]: message }));
  };

  const getPlaceName = (placeId) => {
    if (!placeId) return "-";
    const place = options.destinationOptions.find(
      (p) => p.value === placeId.toString(),
    );
    return place ? place.label : placeId.toString();
  };

  const getPortName = (id) => {
    const p = (places || []).find((x) => String(x.id) === String(id));
    return (p?.port || "").trim() || p?.name || "N/A";
  };

  const handleStatusChange = (newStatusOrEvent) => {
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

  useEffect(() => {
    ensure(["banks", "paymentTypes", "vessels", "shippingLines", "currencies"]);
  }, [ensure]);

  useEffect(() => {
    if (!places || places.length === 0) return;
    const mapOptions = (items, valueKey = "id", labelKey = "name") =>
      (items || []).map((item) => ({
        value: (item[valueKey] || item.value)?.toString() || "",
        label: item[labelKey] || item.label || item[valueKey] || "",
      }));

    const paymentEnumMap = {
      "AP (Advance Payment)": "Prepaid",
      "DP (Docs against Payment)": "Collect",
      "DA (30 Days Payment)": "Collect",
      "DA (60 Days Payment)": "Collect",
      "DA (90 Days Payment)": "Collect",
      "DA (120 Days Payment)": "Collect",
      "DA (180 Days Payment)": "Collect",
    };
    const byStatus = (key) =>
      (statuses || [])
        .filter((s) => s[key])
        .sort((a, b) => a.sorting_number - b.sorting_number)
        .map((s) => ({ value: s[key], label: s[key] }));
    const partyOptions = (type) =>
      thirdParties
        .filter((tp) => tp.type === type)
        .map((tp) => ({ value: tp.id.toString(), label: tp.company_name }));

    setOptions({
      third_parties: thirdParties,
      banks,
      shipperOptions: partyOptions("shipper"),
      consigneeOptions: partyOptions("consignee"),
      originOptions: mapOptions(
        places.filter((p) => p.is_destination === true || p.is_origin === true),
      ),
      destinationOptions: mapOptions(
        places.filter((p) => p.is_destination === true),
      ),
      bankOptions: mapOptions(banks),
      paymentTypeOptions: paymentTypes.map((pt) => ({
        value: paymentEnumMap[pt.name] || "Collect",
        label: pt.name,
        id: pt.id,
      })),
      vesselOptions: mapOptions(vessels),
      shippingLineOptions: mapOptions(shippingLines),
      currencyOptions: mapOptions(currencies, "code", "name"),
      statusOptions: byStatus("consignment_status"),
      containerStatusOptions: byStatus("container_status"),
    });
    setStatusOffsets(
      (statuses || []).reduce((acc, row) => {
        if (row.order_status) acc[row.order_status] = row.days_offset;
        return acc;
      }, {}),
    );
  }, [
    places,
    statuses,
    thirdParties,
    banks,
    paymentTypes,
    vessels,
    shippingLines,
    currencies,
  ]);

  const defaultsApplied = useRef(false);
  useEffect(() => {
    if (mode !== "add") return;
    setLoading(false);
    if (defaultsApplied.current) return;
    if (!banks.length || !vessels.length || !currencies.length) return;
    if (Object.keys(statusOffsets).length === 0) return;
    defaultsApplied.current = true;
    setValues((prev) => ({
      ...prev,
      status: "Draft",
      paymentType: paymentTypes[0]?.value || "",
      currency_code:
        currencies.find((o) => o.value === "GBP")?.value ||
        currencies[0]?.value ||
        "",
      bank: banks[0]?.id?.toString() || "",
      vessel: vessels[0]?.id?.toString() || "",
    }));
    handleStatusChange("Draft");
  }, [mode, banks, vessels, currencies, paymentTypes, statusOffsets]);

  useEffect(() => {
    if (mode !== "edit" || !effectiveConsignmentId) return;
    setLoading(true);
    loadConsignment(effectiveConsignmentId).finally(() => setLoading(false));
  }, [mode, effectiveConsignmentId]);

  const loadConsignment = async (id) => {
    try {
      const res = await api.get(`/api/consignments/${id}?autoUpdate=false`);
      const { data } = res.data || {};
      const mappedData = {
        ...data,
        shipper: data?.shipper_id?.toString() || "",
        shipperName: data?.shipper || "",
        shipperAddress: data?.shipper_address || "",
        consignee: data?.consignee_id?.toString() || "",
        consigneeName: data?.consignee || "",
        consigneeAddress: data?.consignee_address || "",
        origin: data?.origin_id?.toString() || "",
        originName: data?.origin || "",
        destination: data?.destination_id?.toString() || "",
        destinationName: data?.destination || "",
        bank: data?.bank_id?.toString() || "",
        bankName: data?.bank || "",
        paymentType: data?.payment_type?.toString() || "",
        status: data?.status || "",
        vessel: data?.vessel ? data.vessel.toString() : "",
        shippingLine: data?.shipping_line_name || "",
        netWeight: data?.net_weight || 0,
        gross_weight: data?.gross_weight || 0,
        consignment_value: data?.consignment_value || 0,
        currency_code: data?.currency_code || "",
        eform_date: data?.eform_date ? dayjs(data.eform_date) : "",
        eta: data?.eta ? dayjs(data.eta) : "",
        containers: (data?.containers || []).map((c) => ({
          location: c?.location || c?.container_location || "",
          containerNo: c?.containerNo || c?.container_number || "",
          size: c?.size || c?.container_size || "",
          ownership:
            c?.ownership === "soc"
              ? "Own"
              : c?.ownership === "coc"
                ? "Hired"
                : c?.ownership || "",
          containerType: c?.containerType || c?.container_type || "",
          status:
            c?.assignment_status || c?.status || c?.current_status || "Pending",
          id: c?.id || c?.cid,
        })),
      };

      setCanEdit(data?.can_edit !== false);
      setSavedStatus(data?.status || "");
      setSavedEta(data?.eta ? dayjs(data.eta).format("YYYY-MM-DD") : "");
      setValues(mappedData);
      setAttachments(data?.attachments || []);
      if (data?.orders && data.orders.length > 0) {
        setSelectedOrders(data.orders.map((o) => o.id));
      }
    } catch (err) {
      console.error("Error loading consignment:", err);
    }
  };

  const lookupMissingIds = () => {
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

  useEffect(() => {
    if (
      mode === "edit" &&
      effectiveConsignmentId &&
      options.originOptions?.length > 0 &&
      options.destinationOptions?.length > 0
    ) {
      if (values.origin && !values.originName) {
        const found = options.originOptions.find(
          (opt) => opt.value === values.origin.toString(),
        );
        if (found) {
          setValues((prev) => ({ ...prev, originName: found.label }));
        }
      }
      if (values.destination && !values.destinationName) {
        const found = options.destinationOptions.find(
          (opt) => opt.value === values.destination.toString(),
        );
        if (found) {
          setValues((prev) => ({ ...prev, destinationName: found.label }));
        }
      }

      if (
        options.third_parties?.length > 0 &&
        options.banks?.length > 0 &&
        (values.shipperName ||
          values.consigneeName ||
          values.bankName ||
          values.originName ||
          values.destinationName)
      ) {
        lookupMissingIds();
      }
    }
    setEta(values.eta);
  }, [
    mode,
    effectiveConsignmentId,
    options.third_parties,
    options.banks,
    options.originOptions,
    options.destinationOptions,
    values.origin,
    values.destination,
    values.shipperName,
    values.consigneeName,
    values.bankName,
    values.originName,
    values.destinationName,
  ]);

  useEffect(() => {
    if (!loading && initialValues === null) {
      setInitialValues({ ...values });
    }
  }, [loading, values]);
  const isDirty = useMemo(() => {
    if (!initialValues) return false;
    const primitives = [
      "id",
      "consignment_number",
      "status",
      "remarks",
      "shipper",
      "shipperName",
      "shipperAddress",
      "consignee",
      "consigneeName",
      "consigneeAddress",
      "origin",
      "originName",
      "destination",
      "destinationName",
      "eform",
      "bank",
      "bankName",
      "paymentType",
      "voyage",
      "consignment_value",
      "currency_code",
      "delivered",
      "pending",
      "seal_no",
      "netWeight",
      "gross_weight",
    ];
    for (let key of primitives) {
      if (values[key] !== initialValues[key]) {
        return true;
      }
    }
    if (
      values.eform_date?.format("YYYY-MM-DD") !==
      initialValues.eform_date?.format("YYYY-MM-DD")
    ) {
      return true;
    }
    if (
      JSON.stringify(values.containers) !==
      JSON.stringify(initialValues.containers)
    ) {
      return true;
    }
    if (
      JSON.stringify(values.orders) !== JSON.stringify(initialValues.orders)
    ) {
      return true;
    }
    return false;
  }, [values, initialValues]);

  const resetForm = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        "Unsaved changes will be lost. Continue?",
      );
      if (!confirmed) return;
    }
    setValues({
      id: "",
      status: "",
      remarks: "",
      shipper: "",
      shipperName: "",
      shipperAddress: "",
      consignee: "",
      consigneeName: "",
      consigneeAddress: "",
      origin: "",
      originName: "",
      destination: "",
      destinationName: "",
      eform: "",
      eform_date: currentDate,
      bank: "",
      bankName: "",
      paymentType: "",
      voyage: "",
      consignment_value: 0,
      currency_code: "",
      vessel: "",
      shippingLine: "",
      delivered: 0,
      pending: 0,
      seal_no: "",
      netWeight: 0,
      gross_weight: 0,
      containers: [
        {
          containerNo: "",
          location: "",
          size: "",
          containerType: "",
          ownership: "",
          status: "Pending",
          id: "",
        },
      ],
      orders: [],
    });
    setErrors({});
    setTouched({});
    setSelectedOrders([]);
    setInitialValues(null);
  };

  const isSelected = (id) => (selectedOrders || []).indexOf(id) !== -1;
  const handleOrderToggle = (orderId) => () => {
    const currentIndex = (selectedOrders || []).indexOf(orderId);
    const newSelected = [...(selectedOrders || [])];
    if (currentIndex === -1) {
      newSelected.push(orderId);
    } else {
      newSelected.splice(currentIndex, 1);
    }
    setSelectedOrders(newSelected);
  };
  const handleClick = (id) => handleOrderToggle(id)();

  const includedOrders = useMemo(
    () =>
      (selectedOrders || [])
        .map((id) => (orders || []).find((o) => o.id === id))
        .filter(Boolean),
    [selectedOrders, orders],
  );

  const allReceivers = useMemo(
    () => orders.flatMap((order) => order.receivers || []),
    [orders],
  );
  useEffect(() => {
    if (orders && orders.length > 0) {
      const allOrderIds = orders.map((order) => order.id);
      setSelectedOrders(allOrderIds);
    }
  }, [orders]);

  const calculatedTotals = useMemo(() => {
    let totalAssignedWeight = 0;

    const ordersToSum = includedOrders.length > 0 ? includedOrders : orders;

    ordersToSum.forEach((order) => {
      (order.receivers || []).forEach((receiver) => {
        (receiver.shippingdetails || []).forEach((detail) => {
          (detail.containerDetails || []).forEach((cd) => {
            totalAssignedWeight += parseFloat(cd.assign_weight || 0);
          });
        });
      });
    });

    const assignedWt = parseFloat(totalAssignedWeight.toFixed(3));

    return {
      totalAssignedWeight: assignedWt,
      netWeight: assignedWt,
      grossWeight: parseFloat((assignedWt * 1.15).toFixed(3)),
    };
  }, [includedOrders, orders]);

  useEffect(() => {
    setValues((prev) => ({
      ...prev,
      netWeight: calculatedTotals.netWeight,
      gross_weight: calculatedTotals.grossWeight,
      totalAssignedWeight: calculatedTotals.totalAssignedWeight,
    }));
  }, [calculatedTotals]);

  useEffect(() => {
    setValues((prev) => ({
      ...prev,
      orders: (selectedOrders || []).map((id) => ({ id })),
    }));
  }, [selectedOrders]);
  const themeColors = {
    primary: "#f58220",
    secondary: "#1a9c8f",
    background: (t) => (t.palette.mode === "dark" ? "#243044" : "#f8f9fa"),
    surface: "#ffffff",
    border: "divider",
    textPrimary: "#212121",
    textSecondary: "#757575",
    success: "#4caf50",
    warning: "#ff9800",
    error: "#f44336",
  };
  const handleChangeOrderPage = (event, newPage) => {
    setOrderPage(newPage);
  };
  const handleChangeOrderRowsPerPage = (event) => {
    setOrderRowsPerPage(parseInt(event.target.value, 10));
    setOrderPage(0);
  };
  const numSelected = (orders || []).filter((o) => isSelected(o.id)).length;

  useEffect(() => {
    const syncMissingOptions = () => {
      let updatedOptions = { ...options };
      let hasUpdate = false;
      const appendIfMissing = (optKey, value) => {
        if (
          value &&
          !updatedOptions[optKey]?.find((opt) => opt.value === value)
        ) {
          const newOpt = { value, label: value };
          updatedOptions[optKey] = [...(updatedOptions[optKey] || []), newOpt];
          hasUpdate = true;
        }
      };
      appendIfMissing("vesselOptions", values.vessel);
      appendIfMissing("paymentTypeOptions", values.paymentType);
      if (hasUpdate) {
        setOptions(updatedOptions);
      }
    };
    if (
      mode === "edit" &&
      effectiveConsignmentId &&
      (values.vessel || values.paymentType || values.status) &&
      options.vesselOptions?.length > 0
    ) {
      syncMissingOptions();
    }
  }, [
    mode,
    effectiveConsignmentId,
    values.vessel,
    values.paymentType,
    values.status,
    options.vesselOptions?.length,
  ]);

  const validateField = async (name, value) => {
    try {
      await validationSchema.fields[name]?.validate(value);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (error) {
      setErrors((prev) => ({ ...prev, [name]: error.message }));
    }
  };

  const fetchContainers = useCallback(async () => {
    setContainersLoading(true);
    try {
      const res = await api.get("/api/containers");
      setContainers(res.data?.data || []);
    } catch (err) {
      console.error("Error fetching containers:", err);
    } finally {
      setContainersLoading(false);
    }
  }, []);

  useEffect(() => {
    const ids = (values.containers || [])
      .map((c) => c.id || c.cid)
      .filter((id) => id);
    setAddedContainerIds(ids);
  }, [values.containers]);

  useEffect(() => {
    if (values.containers && values.containers.length > 0) {
      setErrors((prev) => ({ ...prev, containers: undefined }));
    }
  }, [values.containers]);

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelecteds = (orders || []).map((n) => n.id);
      setSelectedOrders(newSelecteds);
      return;
    }
    setSelectedOrders([]);
  };

  const containerIdsKey = addedContainerIds.join(",");
  const routePol = mode === "add" ? values.origin : "";
  const routePod = mode === "add" ? values.destination : "";

  useEffect(() => {
    const itemUsesSelectedContainers = (shippingDetail, selectedCidsSet) => {
      if (!shippingDetail?.containerDetails?.length) return false;

      return shippingDetail.containerDetails.some((detail) => {
        const cid = detail?.container?.cid;
        return cid && selectedCidsSet.has(Number(cid));
      });
    };

    const filterContainerDetails = (containerDetails, selectedCidsSet) => {
      if (!Array.isArray(containerDetails)) return [];

      return containerDetails.filter((detail) => {
        const cid = detail?.container?.cid;
        if (!cid || !selectedCidsSet.has(Number(cid))) return false;
        if (mode === "edit" && effectiveConsignmentId) {
          return (
            detail.consignment_id == null ||
            Number(detail.consignment_id) === Number(effectiveConsignmentId)
          );
        }
        return true;
      });
    };

    const filterOrdersByContainers = (orders, selectedContainerIds) => {
      if (!Array.isArray(orders)) {
        console.warn(
          "filterOrdersByContainers: orders is not an array",
          orders,
        );
        return [];
      }

      if (!selectedContainerIds?.length) {
        return orders.map((order) => ({
          ...order,
          receivers: (order.receivers || []).map((receiver) => ({
            ...receiver,
            order,
          })),
        }));
      }

      const selectedCidsSet = new Set(
        selectedContainerIds
          .map((id) => parseInt(id, 10))
          .filter((id) => !isNaN(id)),
      );

      if (selectedCidsSet.size === 0) {
        return [];
      }
      return orders
        .map((order) => {
          const filteredReceivers = (order.receivers || [])
            .map((receiver) => {
              const filteredShippingDetails = (receiver.shippingdetails || [])
                .filter((detail) =>
                  itemUsesSelectedContainers(detail, selectedCidsSet),
                )
                .map((detail) => ({
                  ...detail,
                  containerDetails: filterContainerDetails(
                    detail.containerDetails,
                    selectedCidsSet,
                  ),
                }));

              if (filteredShippingDetails.length === 0) return null;

              return {
                ...receiver,
                shippingdetails: filteredShippingDetails,
                order,
              };
            })
            .filter(Boolean);
          if (filteredReceivers.length === 0) return null;

          return {
            ...order,
            receivers: filteredReceivers,
          };
        })
        .filter(Boolean);
    };

    const fetchOrders = async () => {
      if (!addedContainerIds?.length) {
        setOrders([]);
        setOrderTotal(0);
        setOrdersLoading(false);
        return;
      }

      setOrdersLoading(true);
      try {
        const response = await api.get("/api/orders/consignmentsOrders", {
          params: {
            page: 1,
            limit: 1000,
            container_id: addedContainerIds.join(","),
            ...(mode === "edit" && effectiveConsignmentId
              ? { consignment_id: effectiveConsignmentId }
              : {
                  ...(values.origin && {
                    pol: values.origin,
                  }),
                  ...(values.destination && {
                    pod: values.destination,
                  }),
                }),
          },
        });

        const fetchedOrders = response.data?.data || [];
        const fetchedTotal = response.data?.pagination?.total || 0;

        const filteredOrders = filterOrdersByContainers(
          fetchedOrders,
          addedContainerIds,
        );

        setOrders(filteredOrders);
        setOrderTotal(filteredOrders.length);

        if (filteredOrders.length > 0) {
          handleSelectAllClick({ target: { checked: true } });
        }
      } catch (err) {
        console.error("Error fetching orders:", err);
        toast.error("Failed to fetch orders. Please try again.");
        setOrders([]);
        setOrderTotal(0);
      } finally {
        setOrdersLoading(false);
      }
    };

    fetchOrders();
  }, [containerIdsKey, routePol, routePod]);

  const flatShipments = React.useMemo(() => {
    const seen = new Set();
    return orders
      .flatMap((order) =>
        (order.receivers || []).flatMap((receiver) =>
          (receiver.shippingdetails || []).flatMap((detail) =>
            (detail.containerDetails || []).map((containerDetail) => ({
              orderId: order.id,
              receiverId: receiver.id,
              shippingDetailId: detail.id,
              containerCid: containerDetail.container?.cid,
              bookingRef: order.booking_ref || "-",
              formNo: order.rgl_booking_number || "-",
              pol: String(getPlaceName?.(order.place_of_loading) ?? "-"),
              pod: String(getPlaceName?.(order.place_of_delivery) ?? "-"),
              sender: String(order.sender_name ?? "-"),
              receiverName: String(receiver.receivername ?? "-"),
              category: detail.category || "Unknown",
              subcategory: detail.subcategory || "",
              type: detail.type || "Package",
              totalItems: Number(
                detail.totalNumber || detail.total_number || 0,
              ),
              weight: Number(detail.weight || 0),
              itemRef: detail.itemRef || "",
              remainingItems: Number(detail.remainingItems || 0),
              receiverStatus: detail.status,
              itemEta: detail.eta || "",
              containerNumber:
                containerDetail.container?.container_number?.trim() || "-",
              containerStatus: containerDetail.status || "-",
              assignWeight: containerDetail.assign_weight || "-",
              assignBoxes: containerDetail.assign_total_box || "-",
            })),
          ),
        ),
      )
      .filter((s) => {
        const key = `${s.shippingDetailId}-${s.containerCid}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [orders]);

  const shipmentStatusOptions = useMemo(
    () =>
      [
        ...new Set(flatShipments.map((s) => s.receiverStatus).filter(Boolean)),
      ].sort(),
    [flatShipments],
  );

  const filteredShipments = useMemo(() => {
    const q = shipmentSearch.trim().toLowerCase();
    return flatShipments.filter((s) => {
      if (shipmentStatus && s.receiverStatus !== shipmentStatus) return false;
      if (!q) return true;
      return [s.itemRef, s.bookingRef, s.formNo].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [flatShipments, shipmentSearch, shipmentStatus]);

  const orderRows = useMemo(() => {
    const map = new Map();
    filteredShipments.forEach((s) => {
      if (!map.has(s.orderId)) {
        map.set(s.orderId, {
          orderId: s.orderId,
          bookingRef: s.bookingRef,
          formNo: s.formNo,
          pol: s.pol,
          pod: s.pod,
          sender: s.sender,
          receivers: new Set(),
          items: new Set(),
          containers: new Set(),
          statuses: new Set(),
          statusEtas: new Map(),
          weight: 0,
          boxes: 0,
          shipments: [],
        });
      }
      const g = map.get(s.orderId);
      g.receivers.add(s.receiverName);
      g.items.add(s.shippingDetailId);
      g.containers.add(s.containerNumber);
      g.statuses.add(s.receiverStatus);
      const prevEta = g.statusEtas.get(s.receiverStatus);
      if (s.itemEta && (!prevEta || s.itemEta < prevEta))
        g.statusEtas.set(s.receiverStatus, s.itemEta);
      g.weight += Number(s.assignWeight) || 0;
      g.boxes += Number(s.assignBoxes) || 0;
      g.shipments.push(s);
    });
    return [...map.values()];
  }, [filteredShipments]);

  // forward-only statuses + ETA window (never back, max 30 days ahead)
  const statusRankMap = useMemo(() => buildStatusRankMap(statuses), [statuses]);
  const etaLimits = etaWindow(savedEta);
  const etaPending = values.status !== savedStatus; // ETA then comes from the new status
  const currentEtaStr = values.eta
    ? dayjs(values.eta).format("YYYY-MM-DD")
    : "";
  const etaChanged = !!currentEtaStr && currentEtaStr !== savedEta;
  const etaOutOfRange =
    mode === "edit" &&
    !etaPending &&
    etaChanged &&
    !isEtaInWindow(savedEta, currentEtaStr);

  const hasDeliveredShipment = useMemo(() => {
    return orders.some((order) =>
      (order.receivers || []).some((receiver) =>
        (receiver.shippingdetails || []).some(
          (detail) => detail.status === "Shipment Delivered",
        ),
      ),
    );
  }, [orders]);

  const hblOrderOptions = useMemo(
    () =>
      orders.map((o) => {
        const receivers = [
          ...new Set(
            (o.receivers || [])
              .map((r) => r.receivername || r.receiver_name)
              .filter(Boolean),
          ),
        ].join(", ");
        const parties = [o.sender_name, receivers].filter(Boolean).join("-");
        return {
          value: o.id,
          label: `${o.rgl_booking_number || `ORD-${o.id}`}${parties ? ` (${parties})` : ""}`,
        };
      }),
    [orders],
  );

  const hblItemOptions = useMemo(() => {
    const order = orders.find((o) => o.id === hblOrderId);
    if (!order) return [];
    const seen = new Set();
    return (order.receivers || [])
      .flatMap((r) => r.shippingdetails || [])
      .filter((d) => !seen.has(d.id) && seen.add(d.id))
      .map((d) => ({
        value: d.id,
        label: d.subcategory
          ? `${d.category || "Unknown"} - ${d.subcategory}`
          : d.category || "Unknown",
      }));
  }, [orders, hblOrderId]);

  const fetchBilling = useCallback(
    async (sync = false) => {
      if (!canViewJobDetails || mode !== "edit" || !effectiveConsignmentId)
        return;
      const base = `/api/zoho-invoice/consignment/${effectiveConsignmentId}/billing`;
      try {
        if (sync) setBillingSyncing(true);
        else setBillingLoading(true);
        const { data } = sync
          ? await api.post(`${base}/sync`)
          : await api.get(base);
        setBillingRows(data?.rows || []);
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Failed to load billing data.",
        );
      } finally {
        setBillingLoading(false);
        setBillingSyncing(false);
      }
    },
    [canViewJobDetails, mode, effectiveConsignmentId],
  );

  useEffect(() => {
    if (tab === "billing" && canViewJobDetails) fetchBilling();
  }, [tab, canViewJobDetails, fetchBilling]);

  const postFiles = (consignmentId, files) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    return api.post(`/api/consignments/${consignmentId}/attachments`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const handleFilesSelected = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    const valid = [];
    picked.forEach((f) => {
      if (!ALLOWED_MIME.includes(f.type)) {
        toast.error(`${f.name}: invalid type (images, PDF, Word, Excel only)`);
      } else if (f.size > MAX_FILE_SIZE) {
        toast.error(`${f.name}: larger than 5 MB`);
      } else {
        valid.push(f);
      }
    });
    setPendingFiles((prev) => {
      const merged = [...prev, ...valid];
      if (merged.length > MAX_FILES) {
        toast.warning(`Maximum ${MAX_FILES} files per upload.`);
        return merged.slice(0, MAX_FILES);
      }
      return merged;
    });
  };

  const removePendingFile = (index) =>
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));

  const uploadPendingFiles = async () => {
    if (!effectiveConsignmentId || pendingFiles.length === 0) return;
    try {
      setUploading(true);
      const res = await postFiles(effectiveConsignmentId, pendingFiles);
      setAttachments((prev) => [...(res.data?.data || []), ...prev]);
      toast.success("Files uploaded successfully!");
      setPendingFiles([]);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to upload files.");
    } finally {
      setUploading(false);
    }
  };

  const deleteAttachment = async (att) => {
    if (!window.confirm(`Delete "${fileDisplayName(att)}"?`)) return;
    try {
      await api.delete(
        `/api/consignments/${effectiveConsignmentId}/attachments/${att.id}`,
      );
      setAttachments((prev) => prev.filter((a) => a.id !== att.id));
      toast.success("Attachment deleted.");
    } catch (err) {
      toast.error("Failed to delete attachment.");
    }
  };

  const handleRemoveShipment = (shipment) => {
    setOrders((prev) => {
      const updated = prev
        .map((order) => ({
          ...order,
          receivers: (order.receivers || []).map((receiver) => ({
            ...receiver,
            shippingdetails: (receiver.shippingdetails || [])
              .map((detail) => {
                if (detail.id !== shipment.shippingDetailId) return detail;
                const remaining = (detail.containerDetails || []).filter(
                  (cd) => cd.container?.cid !== shipment.containerCid,
                );
                return { ...detail, containerDetails: remaining };
              })
              .filter((detail) => (detail.containerDetails || []).length > 0),
          })),
        }))
        .map((order) => ({
          ...order,
          receivers: (order.receivers || []).filter(
            (r) => (r.shippingdetails || []).length > 0,
          ),
        }))
        .filter((order) => (order.receivers || []).length > 0);

      setClearedItemIds((prevSet) =>
        new Set(prevSet).add(shipment.shippingDetailId),
      );

      return updated;
    });
  };

  const PrettyList = ({ receivers, title }) => {
    return (
      <Card
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 2,
          border: "1px solid",
          borderColor: "divider",
          backgroundColor: (t) =>
            t.palette.mode === "dark" ? "#243044" : "#fafafa",
          width: 600,
          boxShadow: "none",
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              pb: 1,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{ fontWeight: "bold", color: "#f58220" }}
            >
              {title}
            </Typography>
            <Chip
              label={`(${receivers?.length || 0})`}
              size="small"
              color="primary"
              variant="outlined"
              sx={{
                fontSize: "0.7rem",
                height: 20,
                "& .MuiChip-label": { px: 0.5 },
              }}
            />
          </Box>

          <Stack spacing={1} sx={{ maxHeight: "auto", overflow: "auto" }}>
            {receivers?.length > 0 ? (
              receivers.map((receiver, rIdx) => (
                <Card
                  key={rIdx}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: 1.5,
                    border: "1px solid",
                    borderColor: "divider",
                    backgroundColor: "background.paper",
                    boxShadow: "none",
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight="medium" noWrap>
                        {receiver.receiver_name || "Unnamed Receiver"}
                      </Typography>
                    </Box>
                  </Stack>

                  <Divider sx={{ mt: 1 }} />

                  {receiver.shippingdetails?.length > 0 ? (
                    receiver.shippingdetails.map((item, sIdx) => (
                      <Box key={sIdx} sx={{ mt: 1, pl: 1 }}>
                        <Box sx={{ flexDirection: "column" }}>
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                          >
                            <Typography variant="body2" fontWeight="bold">
                              {item.category || "Unknown Category"} -{" "}
                              {item.subcategory || "Unknown Subcategory"} (
                              {item.type || "Unknown Type"}) Total:{" "}
                              {item.totalNumber ?? 0}, Weight:{" "}
                              {item.weight ?? 0}
                            </Typography>
                            <StatusChip
                              status={item.status}
                              eta={fmtEtaDMY(item.eta)}
                              size="small"
                            />
                          </Stack>
                          <Typography variant="caption" color="text.secondary">
                            Qty Total Assigned:{" "}
                            {Math.max(
                              0,
                              parseInt(item.totalNumber || 0) -
                                parseInt(item.remainingItems || 0),
                            ).toLocaleString()}{" "}
                            / Remaining Items:{" "}
                            {parseInt(
                              item.remainingItems || 0,
                            ).toLocaleString()}
                          </Typography>
                        </Box>
                        {item.containerDetails?.length > 0 ? (
                          <Stack
                            direction="row"
                            justifyContent={"space-between"}
                            alignItems={"center"}
                            display={"flex"}
                            spacing={1}
                            sx={{
                              justifyContent: "space-between",
                              flexWrap: "wrap",
                            }}
                          >
                            {item.containerDetails.map((c, cIdx) => (
                              <div
                                style={{
                                  marginTop: 5,
                                  flexDirection: "row",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  alignSelf: "center",
                                  flex: 1,
                                  display: "flex",
                                }}
                              >
                                <Chip
                                  key={cIdx}
                                  label={`${c.container.container_number} - ${c.assign_total_box} boxes (${c.assign_weight} kg)`}
                                  size="large"
                                  color="secondary"
                                  variant="outlined"
                                  sx={{ marginBottom: 2 }}
                                  spacing={1}
                                />
                                <StatusChip status={c.status} size="small" />
                              </div>
                            ))}
                          </Stack>
                        ) : (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                          >
                            No containers assigned
                          </Typography>
                        )}
                      </Box>
                    ))
                  ) : (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      No shipping details
                    </Typography>
                  )}

                  {receiver.drop_off_details?.length > 0 && (
                    <Box sx={{ mt: 1, pl: 1 }}>
                      <Typography variant="body2" fontWeight="medium">
                        Drop Off Details:
                      </Typography>
                      {receiver.drop_off_details.map((dod, dIdx) => (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          key={dIdx}
                          display="block"
                        >
                          {dod.drop_method} - {dod.dropoff_name} (
                          {dod.drop_off_mobile}) on {dod.drop_date}
                        </Typography>
                      ))}
                    </Box>
                  )}
                </Card>
              ))
            ) : (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  py: 3,
                  color: "text.secondary",
                }}
              >
                <EmojiEventsIcon
                  sx={{ fontSize: 40, color: "grey.300", mb: 1 }}
                />
                <Typography variant="body2" sx={{ fontStyle: "italic" }}>
                  No receivers available
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>
      </Card>
    );
  };

  const CombinedTooltip = ({ order }) => {
    return (
      <PrettyList receivers={order.receivers} title="Receivers & Containers" />
    );
  };

  const handleContainerToggle = (containerId) => () => {
    const currentIndex = (selectedContainers || []).indexOf(containerId);
    const newSelected = [...(selectedContainers || [])];
    if (currentIndex === -1) {
      newSelected.push(containerId);
    } else {
      newSelected.splice(currentIndex, 1);
    }
    setSelectedContainers(newSelected);
  };

  const addSelectedContainers = () => {
    const selectedData = (selectedContainers || [])
      .map((id) => (containers || []).find((c) => c.cid === id))
      .filter(Boolean);

    if (selectedData.length === 0) {
      toast.warning("No containers selected.");
      return;
    }
    const newContainers = selectedData.map((container) => ({
      containerNo: container.container_number || "",
      location: container.location || "",
      size: container.container_size || "",
      containerType: container.container_type || "",
      ownership:
        container.owner_type === "soc"
          ? "Own"
          : container.owner_type === "coc"
            ? "Hired"
            : container.owner_type,
      status: container.assignment_status,
      id: container.cid,
    }));

    setValues((prev) => ({
      ...prev,
      containers: [...(prev.containers || []), ...newContainers],
    }));

    setTouched((prev) => ({ ...prev, containers: true }));
    setErrors((prev) => ({ ...prev, containers: undefined }));

    setSelectedContainers([]);
    setContainerModalOpen(false);
    toast.success(`${newContainers.length} container(s) added successfully!`);
  };

  const validationSchema = Yup.object({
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
    vessel: Yup.string().required("Vessel is required"),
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
  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) validateField(name, value);
  };

  const handleNumberFocus = (e) => {
    e.target.select();
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
    if (touched[name]) validateField(name, parseFloat(value) || 0);
  };
  const handleDateChange = (e) => {
    const { name, value: newValue } = e.target;
    setValues((prev) => ({ ...prev, [name]: newValue }));
    if (touched[name]) validateField(name, newValue);
  };
  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, value);
  };
  const handleDateBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, values[name]);
  };
  const handleSelectBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, values[name]);
  };
  const handlePartyChange = (e) => {
    const { name, value } = e.target;
    handleChange(e);
    if (
      (name === "shipper" || name === "consignee") &&
      options.third_parties.length > 0
    ) {
      const selectedTp = options.third_parties.find(
        (tp) => tp.id.toString() === value,
      );
      if (selectedTp) {
        const nameField = name === "shipper" ? "shipperName" : "consigneeName";
        const addressField =
          name === "shipper" ? "shipperAddress" : "consigneeAddress";
        setValues((prev) => ({
          ...prev,
          [nameField]:
            selectedTp.name ||
            selectedTp.company_name ||
            selectedTp.title ||
            "",
          [addressField]: selectedTp.address || "",
        }));
      } else {
        const nameField = name === "shipper" ? "shipperName" : "consigneeName";
        const addressField =
          name === "shipper" ? "shipperAddress" : "consigneeAddress";
        setValues((prev) => ({
          ...prev,
          [nameField]: "",
          [addressField]: "",
        }));
      }
    } else if ((name === "shipper" || name === "consignee") && !value) {
      const nameField = name === "shipper" ? "shipperName" : "consigneeName";
      const addressField =
        name === "shipper" ? "shipperAddress" : "consigneeAddress";
      setValues((prev) => ({
        ...prev,
        [nameField]: "",
        [addressField]: "",
      }));
    }
  };
  const handleBankChange = (e) => {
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

  const handleLocationChange = (e) => {
    const { name, value } = e.target;
    handleChange(e);

    let optionsKey = [];
    let nameField = "";

    if (name === "origin") {
      optionsKey = options.originOptions;
      nameField = "originName";
    } else if (name === "destination") {
      optionsKey = options.destinationOptions;
      nameField = "destinationName";
    }
    if (optionsKey.length > 0) {
      const selected = optionsKey.find((opt) => opt.value === value);
      setValues((prev) => ({
        ...prev,
        [nameField]: selected ? selected.label : "",
      }));
    } else {
      setValues((prev) => ({ ...prev, [nameField]: "" }));
    }
  };

  const updateArrayField = (arrayName, index, fieldName, value) => {
    const newArray = [...(values[arrayName] || [])];
    newArray[index][fieldName] = value;
    setValues((prev) => ({ ...prev, [arrayName]: newArray }));
    if (touched[arrayName]) validateArray(arrayName);
  };

  const validateArray = async (arrayName) => {
    try {
      await validationSchema.fields[arrayName]?.validate(
        values[arrayName] || [],
      );
      setErrors((prev) => ({ ...prev, [arrayName]: undefined }));
    } catch (error) {
      setErrors((prev) => ({ ...prev, [arrayName]: error.message }));
    }
  };

  const markArrayTouched = (arrayName) => {
    if (!touched[arrayName]) {
      setTouched((prev) => ({ ...prev, [arrayName]: true }));
      validateArray(arrayName);
    }
  };

  const removeContainer = (index) => {
    setValues((prev) => ({
      ...prev,
      containers: prev.containers.filter((_, i) => i !== index),
    }));
  };

  const advanceStatus = async () => {
    if (statusLocked) {
      toast.warning(consignmentLockedMessage(savedStatus));
      return;
    }
    try {
      const res = await api.put(
        `/api/consignments/${effectiveConsignmentId}/next`,
      );
      const { message } = res.data || {};
      await loadConsignment(effectiveConsignmentId);
      toast.success(message || "Status advanced successfully!");
    } catch (err) {
      console.error("Error advancing status:", err);
      const data = err.response?.data;
      if (data?.code) {
        toast.warning(data.message);
        await loadConsignment(effectiveConsignmentId);
      } else {
        toast.error(data?.message || "Failed to advance status.");
      }
    }
  };

  const updateStatusChange = async (
    consignmentId,
    selectedStatus,
    reason = "",
  ) => {
    if (statusLocked) {
      toast.warning(consignmentLockedMessage(savedStatus));
      return;
    }
    try {
      const statusRow = statuses.find(
        (s) => s.consignment_status === values.status,
      );

      const days_offset = statusRow?.days_offset || 0;

      const res = await api.put(
        `/api/consignments/${effectiveConsignmentId}/status`,
        {
          newStatus: values.status,
          reason,
          days_offset,
        },
      );

      const { message } = res.data || {};

      const newEta = dayjs().add(days_offset, "day");

      setValues((prev) => ({
        ...prev,
        eta: dayjs(newEta),
      }));

      setEta(newEta);
      setEtaSuggestion(newEta.format("YYYY-MM-DD"));
      setSavedStatus(values.status);
      setSavedEta(newEta.format("YYYY-MM-DD"));

      toast.success(message || "Status updated successfully!");
    } catch (err) {
      console.error("Error updating status:", err);

      const data = err.response?.data;
      if (data?.code) {
        toast.warning(data.message);
        await loadConsignment(effectiveConsignmentId);
      } else {
        toast.error(data?.message || "Failed to update status.");
      }
    }
  };

  useEffect(() => {
    if (orders && orders.length > 0) {
      const allOrderIds = orders.map((order) => order.id);
      setSelectedOrders(allOrderIds);
    }
  }, []);

  const updateEtaOnly = async () => {
    if (statusLocked) {
      toast.warning(consignmentLockedMessage(savedStatus));
      return;
    }
    if (!currentEtaStr) {
      toast.warning("Select an ETA first");
      return;
    }
    try {
      const res = await api.put(
        `/api/consignments/${effectiveConsignmentId}/eta`,
        { eta: currentEtaStr },
      );
      toast.success(res.data?.message || "ETA updated successfully!");
      await loadConsignment(effectiveConsignmentId);
    } catch (err) {
      console.error("Error updating ETA:", err);
      const data = err.response?.data;
      if (data?.code) {
        toast.warning(data.message);
        await loadConsignment(effectiveConsignmentId);
      } else {
        toast.error(data?.message || "Failed to update ETA.");
      }
    }
  };

  const validateForm = async () => {
    try {
      await validationSchema.validate(values, { abortEarly: false });
      return true;
    } catch (validationError) {
      const fieldErrors = {};
      validationError.inner.forEach((err) => {
        fieldErrors[err.path] = err.message;
      });
      setErrors(fieldErrors);
      toast.error("Please fix the validation errors before submitting.");
      return false;
    }
  };

  const validateAndPrepare = async () => {
    try {
      await validationSchema.validate(values, { abortEarly: false });

      if (!flatShipments?.length) {
        toast.error(
          "No shipments/containers selected. Please select at least one container assignment.",
        );
        return null;
      }

      const uniqueContainers = Array.from(
        new Map(
          (values.containers || []).map((c) => [
            c.containerNo,
            { containerNo: c.containerNo, cid: c.id || c.cid || null },
          ]),
        ).values(),
      );

      if (uniqueContainers.length === 0) {
        toast.error("No valid containers found in selected shipments.");
        return null;
      }

      const selectedCidSet = new Set(
        (values.containers || [])
          .map((c) => c.id || c.cid)
          .filter(Boolean)
          .map((id) => parseInt(id, 10)),
      );

      const activeFlatShipments = flatShipments.filter((s) =>
        selectedCidSet.has(parseInt(s.containerCid, 10)),
      );

      if (!activeFlatShipments.length) {
        toast.error(
          "No shipments/containers selected. Please select at least one container assignment.",
        );
        return null;
      }

      const uniqueOrderIds = [
        ...new Set(activeFlatShipments.map((s) => s.orderId)),
      ];

      if (uniqueOrderIds.length === 0) {
        toast.error("No orders associated with selected shipments.");
        return null;
      }

      const assignments = activeFlatShipments.map((s) => ({
        orderId: s.orderId,
        receiverName: s.receivername || null,
        category: s.category || null,
        containerNo: s.containerNumber,
        containerCid: s.containerCid,
        shippingDetailId: s.shippingDetailId,
        assignedWeight: parseFloat(s.assignWeight || 0),
        assignedBoxes: parseInt(s.assignBoxes || 0) || null,
        remainingItems: parseInt(s.remainingItems || 0) || null,
      }));

      const submitData = {
        consignment_number: values.consignment_number?.trim() || null,
        consignment_value: parseFloat(values.consignment_value) || 0,
        net_weight: parseFloat(values.netWeight) || 0,
        gross_weight: parseFloat(values.gross_weight) || 0,
        payment_type: values.paymentType || null,
        status: values.status || "Draft",
        remarks: values.remarks || null,

        shipper_id: parseInt(values.shipper, 10) || null,
        shipper: values.shipperName?.trim() || "",
        shipper_address: values.shipperAddress || null,

        consignee_id: parseInt(values.consignee, 10) || null,
        consignee: values.consigneeName?.trim() || "",
        consignee_address: values.consigneeAddress || null,

        origin: values.originName || values.origin || null,
        destination: values.destinationName || values.destination || null,
        place_of_loading_id: parseInt(values.place_of_loading, 10) || null,
        place_of_loading: values.place_of_loading_name?.trim() || null,
        place_of_delivery_id: parseInt(values.place_of_delivery, 10) || null,
        place_of_delivery: values.place_of_delivery_name?.trim() || null,

        eform: values.eform?.trim() || null,
        eform_date: values.eform_date
          ? dayjs(values.eform_date).format("YYYY-MM-DD")
          : null,

        bank_id: parseInt(values.bank, 10) || null,
        bank: values.bankName?.trim() || "",

        currency_code: values.currency_code || "GBP",
        vessel: parseInt(values.vessel, 10) || null,
        voyage: values.voyage?.trim() || null,
        shipping_line: values.shippingLine?.trim() || null,
        seal_no: values.seal_no?.trim() || null,

        eta: values.eta ? dayjs(values.eta).format("YYYY-MM-DD") : null,

        containers: uniqueContainers,
        orders: uniqueOrderIds,
        assignments: assignments,
        cleared_item_ids: [...clearedItemIds],
        total_assigned_weight: calculatedTotals.totalAssignedWeight || 0,

        user_id,
      };
      return submitData;
    } catch (err) {
      if (err.name === "ValidationError") {
        const fieldErrors = {};
        err.inner.forEach((e) => {
          fieldErrors[e.path] = e.message;
        });
        setErrors(fieldErrors);
        toast.error("Please fix the highlighted fields.");
      } else {
        console.error("Validation/Preparation failed:", err);
        toast.error("Error preparing consignment data. Please check inputs.");
      }

      return null;
    }
  };

  const navigate = useNavigate();

  const handleCreate = async (e) => {
    if (e) e.preventDefault();

    setSaving(true);

    const submitData = await validateAndPrepare();

    if (!submitData) {
      setSaving(false);
      return;
    }

    try {
      const res = await api.post("/api/consignments", submitData);

      const { data: responseData, message } = res.data || {};

      const zoho = res.data?.zoho;
      if (pendingFiles.length > 0 && responseData?.id) {
        try {
          await postFiles(responseData.id, pendingFiles);
        } catch (uploadErr) {
          toast.warning(
            "Consignment saved, but file upload failed. Open it and upload again.",
          );
        }
      }
      if (zoho?.created?.length) {
        toast.success(`${zoho.created.length} invoice(s) uploaded to Zoho`);
      }
      if (zoho?.failed?.length) {
        toast.warning(
          `${zoho.failed.length} invoice(s) failed to upload to Zoho`,
        );
      }

      toast.success(message || "Consignment created successfully!");

      navigate("/consignments");
    } catch (err) {
      console.error("[handleCreate] Error:", err);

      if (err.name === "ValidationError") {
        const formattedErrors = {};
        err.inner.forEach((error) => {
          formattedErrors[error.path] = error.message;
        });
        setErrors(formattedErrors);
        toast.error("Please fix the validation errors");
      } else if (err.response) {
        const backendMsg =
          err.response.data?.message ||
          err.response.data?.error ||
          "Failed to create consignment";
        toast.error(backendMsg);
      } else {
        toast.error("An unexpected error occurred");
      }
    } finally {
      setSaving(false);
    }
  };
  const handleEditCon = async (e) => {
    if (e) e.preventDefault();
    if (!values.id) {
      toast.error("No consignment ID found for editing.");
      setSaving(false);
      return;
    }
    setSaving(true);
    const submitData = await validateAndPrepare();
    if (!submitData) {
      setSaving(false);
      return;
    }
    submitData.id = values.id;
    try {
      const res = await api.put(`/api/consignments/${values.id}`, submitData);
      const { data: responseData, message } = res.data || {};
      toast.success("Consignment updated successfully!");
      await loadConsignment(values.id);
      navigate(`/consignments`);
    } catch (err) {
      console.error("[handleEdit] Full error:", {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      if (err.response) {
        const {
          error: apiError,
          details,
          message: backendMessage,
        } = err.response.data || {};
        let backendValidationErrors = {};
        setErrors((prev) => ({ ...prev, ...backendValidationErrors }));
        const backendMsg =
          apiError ||
          backendMessage ||
          err.message ||
          "Failed to update consignment";
        toast.error(backendMsg);
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const getContainerError = (index) => {
    const container = values.containers?.[index] || {};
    const errors = {};
    if (!container.containerNo?.trim()) {
      errors.containerNo = "Container No. is required";
    }
    if (!container.size?.trim()) {
      errors.size = "Size is required";
    }
    const isDuplicate = (containerNo) => {
      return (values.containers || []).some(
        (c, i) =>
          i !== index &&
          c.containerNo?.trim().toUpperCase() ===
            containerNo?.trim().toUpperCase(),
      );
    };
    if (container.containerNo && isDuplicate(container.containerNo)) {
      errors.containerNo = "Container already exists in list";
    }
    return errors;
  };
  const hasErrors = Object.values(errors).some(Boolean);

  if (!loading && mode === "edit" && !canEdit) {
    return (
      <Box sx={{ p: 3, maxWidth: 560, mx: "auto", textAlign: "center" }}>
        <LockOutlinedIcon sx={{ fontSize: 56, color: "text.secondary" }} />
        <Typography variant="h6" sx={{ mt: 1, fontWeight: "bold" }}>
          Consignment locked
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 2 }}>
          {values.consignment_number ? `#${values.consignment_number} ` : ""}
          is In Transit or later, so it can only be edited by an admin or a user
          an admin has given access to. Ask an admin to grant you edit access
          from the Consignments list.
        </Typography>
        <Stack direction="row" spacing={1} justifyContent="center">
          <Button
            variant="outlined"
            onClick={() =>
              navigate(`/consignments/${effectiveConsignmentId}/view`)
            }
          >
            View consignment
          </Button>
          <Button variant="contained" onClick={() => navigate("/consignments")}>
            Back to list
          </Button>
        </Stack>
      </Box>
    );
  }

  if (loading || !places || places.length === 0) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100%",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const StyledTooltip = styled(Tooltip)(({ theme }) => ({
    [`& .MuiTooltip-tooltip`]: {
      backgroundColor: theme.palette.common.white,
      color: theme.palette.text.primary,
      boxShadow: theme.shadows[3],
      borderRadius: theme.shape.borderRadius,
      fontSize: theme.typography.body2.fontSize,
      maxWidth: "300px",
      border: `1px solid ${theme.palette.divider}`,
    },
    [`& .MuiTooltip-arrow`]: {
      color: theme.palette.common.white,
    },
  }));
  const StatusChip = ({ status, size, eta }) => {
    const colors = getStatusColors(status);
    return (
      <Chip
        label={
          eta ? (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                lineHeight: 1.25,
              }}
            >
              <span>{status}</span>
              <span
                style={{ fontSize: "0.65rem", fontWeight: 600, opacity: 0.85 }}
              >
                {eta}
              </span>
            </Box>
          ) : (
            status
          )
        }
        size={size || "small"}
        sx={{
          height: eta ? "auto" : 18,
          py: eta ? 0.5 : 0,
          fontSize: "0.85rem",
          marginLeft: 2,
          padding: eta ? undefined : 2,
          backgroundColor: colors.bg,
          color: colors.text,
          "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
        }}
      />
    );
  };

  const parseSummaryToList = (receivers) => {
    if (!receivers || !Array.isArray(receivers)) return [];
    return receivers.map((rec) => ({
      primary: rec.receiver_name,
      status: rec.shippingdetails?.[0]?.status || "Created",
    }));
  };

  const parseContainersToList = (containersStr) => {
    if (!containersStr) return [];
    return containersStr.split(", ").map((cont) => ({ primary: cont.trim() }));
  };

  const StyledTableRow = styled(TableRow)(({ theme }) => ({
    "&:nth-of-type(odd)": {
      backgroundColor: theme.palette.action.hover,
    },
    "&:last-child td, &:last-child th": {
      border: 0,
    },
    "&:hover": {
      backgroundColor: theme.palette.action.selected,
    },
  }));

  const StyledTableCell = styled(TableCell)(({ theme }) => ({
    borderBottom: `1px solid ${theme.palette.divider}`,
    fontSize: "12px",
    padding: theme.spacing(1.5, 2),
  }));
  const StyledTableHeadCell = styled(TableCell)(({ theme }) => ({
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    fontWeight: "bold",
    fontSize: "0.875rem",
    padding: theme.spacing(1.5, 2),
    borderBottom: `2px solid ${theme.palette.primary.dark}`,
  }));

  const loadImageAsBase64 = (url) =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.src = url;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve(null);
    });

  const handleFilterText = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const generateConsignmentNotePDFWithCanvas = async (
    data,
    allReceivers,
    selectedOrderObjects = includedOrders,
  ) => {
    if (!data.consignment_number) {
      toast.warning(
        "Please enter a consignment number to generate the manifest.",
      );
      return;
    }

    let total_assign_boxes_all = 0;

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        const shippingDetails = receiver.shippingdetails || [];

        shippingDetails.forEach((detail) => {
          const containerDetails = detail.containerDetails || [];

          containerDetails.forEach((container) => {
            total_assign_boxes_all += Number(container.assign_total_box) || 0;
          });
        });
      });
    });

    const uniqueCommoditiesMap = new Map();

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          const category = detail.category || "Unknown";
          const subcategory = detail.subcategory || "";
          const commodityKey = `${category}${subcategory ? ` - ${subcategory}` : ""}`;

          if (!uniqueCommoditiesMap.has(commodityKey)) {
            uniqueCommoditiesMap.set(commodityKey, {
              commodity: commodityKey,
              totalBoxes: 0,
              totalWeight: 0,
              orders: new Set(),
            });
          }

          const commodityData = uniqueCommoditiesMap.get(commodityKey);

          let assignBoxes = 0;
          detail.containerDetails?.forEach((container) => {
            assignBoxes += Number(container.assign_total_box) || 0;
          });
          commodityData.totalBoxes += assignBoxes;

          commodityData.totalWeight += detail.weight || 0;

          commodityData.orders.add(order.id);
        });
      });
    });

    const uniqueCommodities = Array.from(uniqueCommoditiesMap.values()).map(
      (item) => ({
        commodity: item.commodity,
        totalOrders: item.orders.size,
        totalPkgs: item.totalBoxes,
        totalWeight: item.totalWeight,
      }),
    );

    let manifestData = [];
    let serialNo = 1;
    const processedOrders = new Set();

    allReceivers.forEach((order) => {
      if (processedOrders.has(order.id)) return;
      processedOrders.add(order.id);
      const bookingNumber = order.booking_ref || "N/A";

      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          let containerNo = "";
          if (detail.containerDetails && detail.containerDetails.length > 0) {
            containerNo =
              detail.containerDetails[0]?.container?.container_number || "N/A";
          } else if (order.receiver_containers_json) {
            containerNo = order.receiver_containers_json;
          } else {
            containerNo = "N/A";
          }

          // Marks & Nos
          const marksNos = detail.itemRef || "N/A";

          let pkgs = 0;
          detail.containerDetails?.forEach((container) => {
            pkgs += Number(container.assign_total_box) || 0;
          });

          if (pkgs === 0) {
            pkgs = detail.totalNumber || 0;
          }

          const category = detail.category || "Unknown";
          const subcategory = detail.subcategory || "";
          const commodity = subcategory
            ? `${category} - ${subcategory}`
            : category;

          manifestData.push({
            sno: serialNo++,
            bookingNo: bookingNumber,
            containerNo: containerNo,
            sender: order.sender_name || "N/A",
            receiver: receiver.receiver_name || "N/A",
            marksNos: marksNos,
            pkgs: pkgs,
            weight: detail.weight || 0,
            commodity: commodity,
          });
        });
      });
    });

    const manifestTotals = manifestData.reduce(
      (total, item) => {
        total.totalPkgs += item.pkgs;
        total.totalWeight += item.weight;
        return total;
      },
      { totalPkgs: 0, totalWeight: 0 },
    );

    const getVesselName = (vesselId) => {
      if (!vesselId) return "N/A";
      const vesselOption = options.vesselOptions?.find(
        (v) => v.value === vesselId.toString(),
      );
      return vesselOption?.label || `Vessel ${vesselId}`;
    };

    const vesselName = getVesselName(data.vessel);

    const containerNo =
      data.containers && data.containers.length > 0
        ? data.containers[0].containerNo
        : "N/A";

    const containerSize =
      data.containers && data.containers.length > 0
        ? data.containers[0].size
        : "N/A";

    const containerType =
      data.containers && data.containers.length > 0
        ? data.containers[0].containerType
        : "N/A";

    const logoBase64 = await loadImageAsBase64(logoPic);

    const tempElement = document.createElement("div");
    tempElement.style.width = "210mm";
    tempElement.style.padding = "4mm";
    tempElement.style.backgroundColor = "white";
    tempElement.style.fontFamily =
      '"Helvetica Neue", Helvetica, Arial, sans-serif';
    tempElement.style.boxSizing = "border-box";

    tempElement.innerHTML = `<style>
        body {
            font-family: Arial, sans-serif;
            font-size: 13px;
            color: #000;
            line-height: 1.4;
            padding: 20px;
        }

        .container {
            max-width: 850px;
            margin: 0 auto;
            padding: 20px;
        }

        .header {
            text-align: center;
            margin-bottom: 20px;
        }

        .date-row {
            text-align: right;
            font-weight: bold;
            margin-bottom: 10px;
        }

        .title {
            font-weight: bold;
            text-decoration: underline;
            font-size: 16px;
        }

        /* Top Boxes */
        .top-boxes {
            display: flex;
            gap: 20px;
            margin-bottom: 30px;
        }

        .box {
            flex: 1;
            border: 1px solid #000;
        }

        .box-label {
            padding: 2px 5px;
            border-bottom: 1px solid #000;
            min-height: 35px;
        }

        .box-content {
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .highlighted {
            font-weight: bold;
        }

        /* Details Grid */
        .details-grid {
            display: grid;
            grid-template-columns: 1.2fr 1.2fr 1fr;
            gap: 15px 10px;
            margin-bottom: 40px;
        }

        .underline {
            border-bottom: 1px solid #000;
            display: inline-block;
            min-width: 80px;
        }

        /* Summary Section */
        .summary-bar {
            display: flex;
            align-items: center;
            gap: 30px;
            margin-bottom: 30px;
        }

        .summary-box {
            border: 1px solid #000;
            padding: 10px 40px;
            font-weight: bold;
        }

        .summary-text {
            font-weight: bold;
        }

        /* Certification */
        .certification-box {
            border: 1px solid #000;
            padding: 15px;
            margin-bottom: 100px;
            width: 90%;
        }

        /* Footer */
        .footer {
            display: flex;
            justify-content: space-between;
        }

        .sign-block {
            width: 300px;
        }

        .sign-line {
            border-top: 1px solid #000;
            margin-bottom: 5px;
        }

        .text-right {
            text-align: left;
        }
        
        /* New style for container info */
        .container-info {
            display: flex;
            gap: 10px;
            align-items: center;
        }
        
    </style>
</head>

<body>
    <div class="container">
        <div class="header">
            <div class="date-row">DATED: ${new Date().toLocaleString()}</div>
            <div class="title">CONSIGNMENT NOTE: ${data.consignment_number}</div>
        </div>

        <div class="top-boxes">
            <div class="box">
                <div class="box-label">Custom CRN or Customs Machine number</div>
                <div class="box-content"></div>
            </div>
            <div class="box">
                <div class="box-label">
                    <div class="container-info">
                        <span>Container No:</span>
                    </div>
                </div>
                <div class="box-content highlighted">${containerNo} ${containerSize}${containerType}</div>
            </div>
            <div class="box">
                <div class="box-label">Seal No</div>
                <div class="box-content">${data.seal_no || "N/A"}</div>
            </div>
        </div>

        <div class="details-grid">
            <div><strong>VESSEL:</strong> ${vesselName}</div>
            <div><strong>Voyage:</strong> ${data.voyage || "N/A"}</div>
            <div><strong>SHIPPING LINE:</strong> ${data.shipping_line_name || "N/A"}</div>

            <div><strong>Dest:</strong> ${data.destinationName || "N/A"}</div>
            <div><strong>Shipper:</strong> ${data.shipperName || "N/A"}</div>
            <div><strong>BOOKING NO:</strong> ${
              allReceivers.length > 0
                ? allReceivers
                    .map((order) => order.booking_ref)
                    .filter(Boolean)
                    .join(", ")
                : "N/A"
            }</div>

            <div><strong>Comm:</strong> ${uniqueCommodities.length > 0 ? uniqueCommodities.map((c) => c.commodity).join(", ") : "N/A"}</div>
            <div><strong>Origin:</strong> ${data.originName || "N/A"}</div>
            <div>
                <strong>NET Wt:</strong> <span class="underline">${data.net_weight || "0"} KGS</span>
            </div>

            <div><strong>Status:</strong> ${data.status || "N/A"}</div>
            <div><strong class="underline">TRUCK NO</strong> ${
              allReceivers.length > 0
                ? allReceivers
                    .map((order) => order.plate_no)
                    .filter(Boolean)
                    .join(", ")
                : "N/A"
            }</div>
            <div><strong>TOTAL CTNS:</strong> <span class="underline">${Number(total_assign_boxes_all).toLocaleString()}</span></div>
        </div>

        <div class="summary-bar">
            <div class="summary-box">${containerNo} ${containerSize}${containerType}</div>
            <div class="summary-text">
                PKGS: ${Number(total_assign_boxes_all).toLocaleString()} &nbsp; NET WT: ${data.net_weight || "0"} KGS
            </div>
        </div>

        <div class="certification-box">
            I / We hereby certify that goods mentioned in the accompanied packing list have been placed inside the
            container and the container has been sealed by me / us the particulars are true.
        </div>

        <div class="footer">
            <div class="sign-block">
                <div class="sign-line"></div>
                PICT/KICT/QICT Representative<br>Gate Clerk / Dmg Inspector
            </div>
            <div class="sign-block text-right">
                <div class="sign-line"></div>
                Name and Signature of Agent<br>Shipper / Consolidator with stamp
            </div>
        </div>
    </div>`;
    await showDoc(tempElement.innerHTML, {
      title: `consignment-note-${data.consignment_number}`,
      heading: "Consignment Note",
      logType: "Consignment Note",
    });
  };

  const generateManifestPDFWithCanvas = async (
    data,
    allReceivers,
    selectedOrderObjects = includedOrders,
    groupBySubcategory = false,
  ) => {
    if (!data.consignment_number) {
      toast.warn("Please enter a consignment number to generate the manifest.");
      return;
    }

    const groupedShipping = allReceivers.reduce((acc, order) => {
      acc[order.id] = order.receivers.reduce((recAcc, receiver) => {
        recAcc[receiver.id] = receiver.shippingdetails || [];
        return recAcc;
      }, {});
      return acc;
    }, {});

    let total_assign_boxes_all = 0;
    let total_assign_weight_all = 0;

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        const shippingDetails = receiver.shippingdetails || [];
        shippingDetails.forEach((detail) => {
          const containerDetails = detail.containerDetails || [];
          containerDetails.forEach((container) => {
            total_assign_boxes_all += Number(container.assign_total_box) || 0;
            total_assign_weight_all += Number(container.assign_weight) || 0;
          });
        });
      });
    });

    const logoBase64 = await loadImageAsBase64(logoPic);

    const tempElement = document.createElement("div");
    tempElement.style.width = "210mm";
    tempElement.style.padding = "4mm";
    tempElement.style.backgroundColor = "white";
    tempElement.style.fontFamily =
      '"Helvetica Neue", Helvetica, Arial, sans-serif';
    tempElement.style.boxSizing = "border-box";

    const commoditySummary = allReceivers.reduce((summary, order) => {
      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          const commodity = detail.category || "Unknown";
          const subcategory = detail.subcategory || "";
          const commodityType = detail.type || "";

          const commodityKey = groupBySubcategory
            ? `${commodity}|${subcategory}`
            : commodity;
          const displayKey =
            groupBySubcategory && subcategory
              ? `${commodity} - ${subcategory}`
              : commodity;

          if (!summary[commodityKey]) {
            summary[commodityKey] = {
              commodity: displayKey,
              commodityType: commodityType,
              totalOrders: new Set(),
              totalPkgs: 0,
              totalWeight: 0,
            };
          }

          summary[commodityKey].totalOrders.add(order.id);

          let assignBoxesForThisDetail = 0;
          let assignWeightForThisDetail = 0;

          if (detail.containerDetails && detail.containerDetails.length > 0) {
            detail.containerDetails.forEach((container) => {
              assignBoxesForThisDetail +=
                Number(container.assign_total_box) || 0;
              assignWeightForThisDetail += Number(container.assign_weight) || 0;
            });
          }

          summary[commodityKey].totalPkgs += assignBoxesForThisDetail;
          summary[commodityKey].totalWeight += assignWeightForThisDetail;
        });
      });

      return summary;
    }, {});

    Object.values(commoditySummary).forEach((item) => {
      item.totalOrders = item.totalOrders.size;
    });

    const commodityArray = Object.values(commoditySummary).sort((a, b) =>
      a.commodity.localeCompare(b.commodity),
    );

    const grandTotal = commodityArray.reduce(
      (total, item) => {
        total.totalOrders += item.totalOrders;
        total.totalPkgs += item.totalPkgs;
        total.totalWeight += item.totalWeight;
        return total;
      },
      { totalOrders: 0, totalPkgs: 0, totalWeight: 0 },
    );

    const containerGroups = {};
    let serialNo = 1;

    const containersData = data.containers || [];

    allReceivers.forEach((order) => {
      order.receivers.forEach((receiver) => {
        receiver.shippingdetails?.forEach((detail) => {
          let containerNo = "";
          let containerSize = "N/A";
          let containerType = "N/A";

          if (detail.containerDetails && detail.containerDetails.length > 0) {
            containerNo =
              detail.containerDetails[0]?.container?.container_number ||
              order.receiver_containers_json ||
              order.container_number ||
              "N/A";

            containerSize =
              detail.containerDetails[0]?.container?.size ||
              detail.containerDetails[0]?.size ||
              "N/A";

            containerType =
              detail.containerDetails[0]?.container?.containerType ||
              detail.containerDetails[0]?.containerType ||
              "N/A";
          } else {
            containerNo =
              order.receiver_containers_json || order.container_number || "N/A";
          }

          if (containerNo !== "N/A" && containersData.length > 0) {
            const matchedContainer = containersData.find(
              (c) => c.containerNo === containerNo,
            );
            if (matchedContainer) {
              containerSize = matchedContainer.size || containerSize;
              containerType = matchedContainer.containerType || containerType;
            }
          }

          if (containerSize === "N/A") {
            containerSize = order.container_size || "N/A";
          }

          const trackingId = detail.itemRef || "N/A";
          let pkgs = 0;
          let assignWeight = 0;

          detail.containerDetails?.forEach((container) => {
            pkgs += Number(container.assign_total_box) || 0;
            assignWeight += Number(container.assign_weight) || 0;
          });

          if (pkgs === 0) {
            pkgs = detail.totalNumber || 0;
          }

          const commodity = detail.category || "Unknown";
          const subcategory = detail.subcategory
            ? ` - ${detail.subcategory}`
            : "";
          const fullCommodity = `${commodity}${subcategory}`;

          if (!containerGroups[containerNo]) {
            containerGroups[containerNo] = {
              containerNumber: containerNo,
              containerSize: containerSize,
              containerType: containerType,
              data: [],
            };
          }

          containerGroups[containerNo].data.push({
            sno: serialNo++,
            groupKey: `${order.id}-${receiver.id}`,
            orderNo: order.rgl_booking_number || "N/A",
            containerNo: containerNo,
            sender: order.sender_name || "N/A",
            receiver: receiver.receivername || "N/A",
            trackingId: trackingId,
            pkgs: pkgs,
            weight: assignWeight,
            commodity: fullCommodity,
            category: detail.category || "Unknown",
            subcategory: detail.subcategory || "",
            marksAndNumber: receiver.marksandnumber || "N/A",
          });
        });
      });
    });

    Object.keys(containerGroups).forEach((containerNo) => {
      const containerData = containerGroups[containerNo].data;
      const containerTotal = containerData.reduce(
        (total, item) => {
          total.totalPkgs += item.pkgs;
          total.totalWeight += item.weight;
          return total;
        },
        { totalPkgs: 0, totalWeight: 0 },
      );

      containerGroups[containerNo].containerTotal = containerTotal;
    });

    const manifestTotals = Object.values(containerGroups).reduce(
      (total, container) => {
        total.totalPkgs += container.containerTotal.totalPkgs;
        total.totalWeight += container.containerTotal.totalWeight;
        return total;
      },
      { totalPkgs: 0, totalWeight: 0 },
    );

    const getVesselName = (vesselId) => {
      if (!vesselId) return "N/A";
      const vesselOption = options.vesselOptions?.find(
        (v) => v.value === vesselId.toString(),
      );
      return vesselOption?.label || `Vessel ${vesselId}`;
    };

    const vesselName = getVesselName(data.vessel);

    tempElement.innerHTML = `
        <style>
          * { box-sizing: border-box; }
          body { 
            font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; 
            margin: 0; padding: 0; 
            color: #2c3e50; background: white; 
            line-height: 1.4; 
            font-size: 11px; 
          }
          .header { 
            padding: 4mm 4mm; 
            display: flex; 
            justify-content: space-between; 
            align-items: start; 
          }
          .header-logo { width: 185px; opacity: 0.95;   image-rendering: optimizeQuality;-webkit-image-rendering: optimizeQuality; } 
          .header-left { display: flex; gap: 0mm; flex-direction: column; line-height: 0;}
          .header-consignment { font-size: 14px; font-weight: bold; margin: 0; }
          .header-right { text-align: right; flex-shrink: 0; }
          .header h1 { margin: 0 0 2mm 0; font-size: 20px; font-weight: 600; }
          .header p { margin: 0.5mm 0; font-size: 10px; opacity: 0.9; }
          .summary-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(85mm, 1fr)); 
            gap: 4mm; 
            margin-bottom: 8mm; 
          }
          .card { 
            background: linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%); 
            border: 1px solid #e9ecef; 
            border-radius: 8px; 
            padding: 6mm; 
            display: flex; 
            flex-direction: column; 
            justify-content: space-between; 
            box-shadow: 0 2px 8px rgba(0,0,0,0.08); 
            transition: transform 0.2s ease; /* Subtle hover for interactivity */
          }
          .card:hover { transform: translateY(-1px); }
          .card-header { 
            background: linear-gradient(135deg, #0d6c6a 0%, #1abc9c 100%); 
            color: white; 
            padding: 2mm 3mm; 
            border-radius: 6px 6px 0 0; 
            font-size: 10px; 
            font-weight: 600; 
            text-align: center; 
          }
          .card-value { 
            font-size: 12px; 
            color: #2c3e50; 
            font-weight: 500; 
            text-align: center; 
            margin-top: 1mm; 
          }
          .section { 
            margin-bottom: 4mm; 
            background: #fff; 
            border-radius: 8px; 
            box-shadow: 0 2px 10px rgba(0,0,0,0.06); 
            page-break-inside: avoid; 
          }
          .section-header { 
            padding: 1mm 3mm; 
            font-size: 15px; 
            margin: 0; 
          }
          .section-content { padding: 6mm; background: #f8f9fa; }
          .details-grid { 
            display: flex; 
            flex-Direction:colums;
            gap: 6mm; 
            font-size: 10px; 
          }
          .details-grid dt { 
            font-weight: 600; 
            color: #0d6c6a; 
            margin-bottom: 2mm; 
            font-size: 11px; 
          }
          .details-grid dd { 
            margin: 0 0 4mm 0; 
            color: #34495e; 
            padding: 2mm; 
            background: white; 
            border-left: 3px solid #1abc9c; 
            border-radius: 0 4px 4px 0; 
          }
          .remarks-box { 
            background: linear-gradient(145deg, #f8f9fa 0%, #e9ecef 100%); 
            border-radius: 8px; 
            padding: 6mm; 
            margin-bottom: 18mm; 
            font-style: italic; 
            color: #5a6c7d; 
            font-size: 10px; 
            border-left: 4px solid #f58220; 
            box-shadow: inset 0 2px 4px rgba(0,0,0,0.05); 
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            font-size: 9px; 
            border: 1px solid #909090;
          }
          th { 
            text-align: center; 
            font-weight: normal;
          }
          td { 
            padding: 2mm; 
            border-bottom: 1px solid #e9ecef; 
            vertical-align: top; 
            text-align: center;
            font-weight: 600;
          }
          tr:nth-child(even) td { background: #f8f9fa; }
          tr:last-child td { border-bottom: none; }
          tr:hover td { background: #e3f2fd; }
          .orders-title { 
            background: linear-gradient(135deg, #f58220 0%, #e67e22 100%); 
            color: white; 
            padding: 3mm 6mm; 
            font-size: 14px; 
            font-weight: 600; 
            margin-bottom: 2mm; 
            border-radius: 6px 6px 0 0; 
          }
          .receiver-detail { 
            margin-bottom: 8mm; 
            padding: 6mm; 
            background: white; 
            border-radius: 8px; 
            box-shadow: 0 2px 6px rgba(0,0,0,0.05); 
            border-left: 4px solid #1abc9c; 
          }
          .receiver-header { 
            background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); 
            color: white; 
            padding: 4mm; 
            border-radius: 6px 6px 0 0; 
            font-size: 13px; 
            font-weight: 600; 
            margin: -6mm -6mm 4mm -6mm; 
          }
          .shipping-item { 
            margin-bottom: 6mm; 
            padding: 4mm; 
            background: #f8f9fa; 
            border-radius: 6px; 
            border-left: 3px solid #f58220; 
          }
          .shipping-header { 
            font-size: 12px; 
            color: #e67e22; 
            margin-bottom: 3mm; 
            font-weight: 600; 
          }
          .container-subtable { 
            font-size: 8px; 
            margin-top: 3mm; 
          }
          .container-subtable th { 
            background: #3498db; 
            color: white; 
            padding: 2mm; 
          }
          .container-subtable td { 
            padding: 2mm; 
            border-bottom: 1px solid #bdc3c7; 
          }
          .footer { 
            margin-top: 12mm; 
            padding-top: 5mm; 
            border-top: 2px solid #0d6c6a; 
            color: #7f8c8d; 
            font-size: 10px; 
            text-align: center; 
            font-style: italic; 
          }
          .page-break { page-break-before: always; }
        </style>
        
      <div class="header">
          <div class="header-left">
            <img src="${logoBase64}" alt="Company Logo" class="header-logo" onerror="this.style.display='none';">
            <div>
                <h2>ROYAL GULF SHIPPING & LOGISTICS LLC</h2>
                <h5 style="color: gray;">Dubai • London • Karachi • Shenzhen</h5>
            </div>
            <h2>CONSOLIDATION MANIFEST - CONSIGNMENT LEVEL</h2>

          </div>
          <div class="header-right">
        <h1>Manifest Report</h1>
        <p class="header-consignment">Consignment ID: ${data.consignment_number || "N/A"}</p>
        <p>POL: ${data.originName || "N/A"}</p>
        <p>POD: ${data.destinationName || "N/A"}</p>
        <p>ETA: ${data.eta}</p>
        <p>Vessel / Voyage: ${vesselName}, ${data.voyage}</p>
        <p>Generated: ${new Date().toLocaleString()}</p>
      </div>
        </div>

        <div class="section">
    <div class="section">
            <h2 class="section-header">PARTIES</h2>
            <div style="display: flex; flex-direction: column; margin-left: 10px;">
                <div style="display: flex;gap: 50px;">
                    <h5>Shipper:</h5>
                    <h5>${data.shipperName}</h5>
                </div>
                <div style="display: flex;gap: 37px;">
                    <h5>Consignee:</h5>
                    <h5>${data.consigneeName}</h5>
                </div>
            </div>
        </div>

        <div class="section" >
        <h2 class="section-header">CONSIGNMENT SUMMARY</h2>
        <table>
            <thead>
                <tr style="border-bottom: 1px solid #909090;">
                    <th style="border: 1px solid #ddd;">TOTAL CONTAINERS</th>
                    <th style="border: 1px solid #ddd;">TOTAL ORDERS</th>
                    <th style="border: 1px solid #ddd;">TOTAL PACKAGES</th>
                    <th style="border: 1px solid #ddd;">TOTAL WEIGHT (KGS)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td style="border: 1px solid #ddd;">${data.containers?.length || 0}</td>
                    <td style="border: 1px solid #ddd;">${selectedOrderObjects?.length || allReceivers?.length || 0}</td>
                    <td style="border: 1px solid #ddd;">${Number(total_assign_boxes_all).toLocaleString()} Packages</td>
                    <td style="border: 1px solid #ddd;">${Number(total_assign_weight_all).toFixed(2)}</td>
                </tr>
            </tbody>
        </table>
    </div>

        ${
          data.containers && data.containers.length > 0
            ? `
        <div class="section">
            <h2 class="section-header">COMMODITY SUMMARY (ALL CONTAINERS)</h2>
            <small>System clubs all orders with the same commodity and shows combined packages & weight.</small>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr>
                        <th style="border: 1px solid #ddd;">COMMODITY</th>
                        <th style="border: 1px solid #ddd;">TOTAL ORDERS</th>
                        <th style="border: 1px solid #ddd;">TOTAL PKGS</th>
                        <th style="border: 1px solid #ddd;">TOTAL WEIGHT (KGS)</th>
                    </tr>
                </thead>
                <tbody>
                                    ${commodityArray
                                      .map(
                                        (item) => `
                    <tr>
                        <td style="text-align:left; border: 1px solid #ddd;font-weight: normal;">${item.commodity}</td>
                        <td style="border: 1px solid #ddd;font-weight: normal;">${item.totalOrders}</td>
                        <td style="border: 1px solid #ddd;font-weight: normal;">${item.totalPkgs.toLocaleString()}</td>
                        <td style="border: 1px solid #ddd;font-weight: normal;">${Number(item.totalWeight).toFixed(2)}</td>
                    `,
                                      )
                                      .join("")}

                    <!-- Grand Total Row -->
                    <tr style="background-color: #f5f5f5; font-weight: bold;">
                        <td style="text-align: left; padding: 12px; border: 1px solid #ddd;">TOTAL (All Commodities)</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">${grandTotal.totalOrders}</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">${grandTotal.totalPkgs.toLocaleString()}</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">
                            ${grandTotal.totalWeight}</td>
                    </tr>
                </tbody>
            </table>
        </div>`
            : ""
        }

        <div class="section" style="page-break-before: always;">
            <h2 class="section-header">DETAILED MANIFEST - CONTAINER WISE</h2>
            
            ${Object.values(containerGroups)
              .map(
                (container, containerIndex) => `
                <div style="margin-bottom: 6mm;">
                    <div class="container-header">
                        <h2><span>Container: ${container.containerNumber}</span>
                        <span>Size: ${container.containerSize}${container.containerType}</span></h2>
                    </div>
                    <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px;">
                        ${MANIFEST_COLGROUP}
                        ${manifestHead(MF_THEMES.print)}
                        <tbody>
                            ${renderGroupedManifestRows(buildGroupedManifestRows(container.data), MF_THEMES.print)}
                            <tr>
                                <td colspan="6" style="${mfStyles(MF_THEMES.print).total}text-align:right;">Container Total:</td>
                                <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${container.containerTotal.totalPkgs.toLocaleString()}</td>
                                <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${mfFmt(container.containerTotal.totalWeight)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `,
              )
              .join("")}
            <table style="margin-top:4mm;width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px;">
                ${MANIFEST_COLGROUP}
                <tbody>
                    <tr>
                        <td colspan="6" style="${mfStyles(MF_THEMES.print).total}text-align:right;">GRAND TOTAL (All Containers):</td>
                        <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${manifestTotals.totalPkgs.toLocaleString()}</td>
                        <td style="${mfStyles(MF_THEMES.print).total}text-align:right;">${mfFmt(manifestTotals.totalWeight)}</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p><strong>Generated:</strong> ${new Date().toLocaleString()} | <strong>Total Containers:</strong> ${Object.keys(containerGroups).length}</p>
            <p style="margin-top: 2mm; font-size: 9px; opacity: 0.7;">© ${new Date().getFullYear()} Royal Gulf Shipping Management System | This manifest is computer-generated and legally binding.</p>
        </div>
    </div>`;

    await showDoc(tempElement.innerHTML, {
      title: `manifest${groupBySubcategory ? "-subcategory" : ""}-${data.consignment_number}`,
      heading: groupBySubcategory ? "Manifest with Subcategory" : "Manifest",
      logType: groupBySubcategory ? "Manifest with Subcategory" : "Manifest",
    });
  };

  const generateContainersAndOrdersPDFWithCanvas = async (
    data,
    allReceivers,
    selectedOrderObjects = includedOrders,
  ) => {
    if (!data.consignment_number) {
      toast.warn("Please enter a consignment number to generate the manifest.");
      return;
    }

    const containerOrdersMap = {};

    if (data.containers && data.containers.length > 0) {
      data.containers.forEach((container) => {
        containerOrdersMap[container.containerNo] = {
          container: container,
          orders: [],
        };
      });
    } else {
      containerOrdersMap["DEFAULT"] = {
        container: {
          containerNo: "DEFAULT",
          size: "N/A",
          type: "N/A",
          seal_no: "N/A",
        },
        orders: [],
      };
    }

    if (allReceivers && allReceivers.length > 0) {
      allReceivers.forEach((order) => {
        let assignedContainerNo = null;

        if (order.receivers && order.receivers.length > 0) {
          order.receivers.forEach((receiver) => {
            if (
              receiver.shippingdetails &&
              receiver.shippingdetails.length > 0
            ) {
              receiver.shippingdetails.forEach((shippingDetail) => {
                if (
                  shippingDetail.containerDetails &&
                  shippingDetail.containerDetails.length > 0
                ) {
                  const containerDetail = shippingDetail.containerDetails[0];
                  if (
                    containerDetail.container &&
                    containerDetail.container.container_number
                  ) {
                    assignedContainerNo =
                      containerDetail.container.container_number;
                  }
                }
              });
            }
          });
        }

        if (!assignedContainerNo && order.receiver_containers_json) {
          assignedContainerNo = order.receiver_containers_json;
        }

        let containerInfo = { containerNo: "N/A", seal_no: "N/A", size: "N/A" };

        if (
          !assignedContainerNo &&
          order.receivers &&
          order.receivers.length > 0
        ) {
          const receiver = order.receivers[0];
          if (receiver.containers && receiver.containers.length > 0) {
            assignedContainerNo = receiver.containers[0];
          }
        }

        if (assignedContainerNo && containerOrdersMap[assignedContainerNo]) {
          containerOrdersMap[assignedContainerNo].orders.push(order);
        } else {
          const firstKey = Object.keys(containerOrdersMap)[0];
          if (firstKey) {
            containerOrdersMap[firstKey].orders.push(order);
          }
        }
      });
    }

    const formatDate = (dateStr) => {
      if (!dateStr) return "N/A";
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    };

    const calculateContainerStats = (orders) => {
      if (!orders || orders.length === 0) {
        return {
          totalOrders: 0,
          totalPackages: 0,
          totalWeight: 0,
          grossWeight: 0,
        };
      }

      let totalOrders = 0;
      let totalPackages = 0;
      let totalWeight = 0;

      orders.forEach((order) => {
        totalOrders++;

        if (order.receivers && order.receivers.length > 0) {
          order.receivers.forEach((receiver) => {
            if (
              receiver.shippingdetails &&
              receiver.shippingdetails.length > 0
            ) {
              receiver.shippingdetails.forEach((item) => {
                let packagesForItem = 0;
                let weightForItem = 0;

                if (item.containerDetails && item.containerDetails.length > 0) {
                  item.containerDetails.forEach((containerDetail) => {
                    packagesForItem +=
                      Number(containerDetail.assign_total_box) || 0;
                    weightForItem += Number(containerDetail.assign_weight) || 0;
                  });
                } else {
                  packagesForItem = parseInt(item.totalNumber) || 0;
                  weightForItem = parseFloat(item.weight) || 0;
                }

                totalPackages += packagesForItem;
                totalWeight += weightForItem;
              });
            }
          });
        }
      });

      // Gross weight calculation
      const totalAllContainersWeight = Object.keys(containerOrdersMap).reduce(
        (sum, key) => {
          const ordersInContainer = containerOrdersMap[key].orders;
          const containerWeight = ordersInContainer.reduce((wSum, order) => {
            let weight = 0;
            if (order.receivers && order.receivers.length > 0) {
              order.receivers.forEach((receiver) => {
                if (
                  receiver.shippingdetails &&
                  receiver.shippingdetails.length > 0
                ) {
                  receiver.shippingdetails.forEach((item) => {
                    if (
                      item.containerDetails &&
                      item.containerDetails.length > 0
                    ) {
                      item.containerDetails.forEach((containerDetail) => {
                        weight += Number(containerDetail.assign_weight) || 0;
                      });
                    } else {
                      weight += parseFloat(item.weight) || 0;
                    }
                  });
                }
              });
            }
            return wSum + weight;
          }, 0);
          return sum + containerWeight;
        },
        0,
      );

      const grossWeightRatio =
        totalAllContainersWeight > 0
          ? totalWeight / totalAllContainersWeight
          : 1;
      const grossWeight = data.gross_weight
        ? parseFloat(data.gross_weight) * grossWeightRatio
        : totalWeight;

      return {
        totalOrders: totalOrders,
        totalPackages: totalPackages,
        totalWeight: totalWeight,
        grossWeight: grossWeight,
      };
    };

    const calculateCommoditySummary = (orders) => {
      const commodityMap = {};

      if (orders && orders.length > 0) {
        orders.forEach((order) => {
          if (order.receivers && order.receivers.length > 0) {
            order.receivers.forEach((receiver) => {
              if (
                receiver.shippingdetails &&
                receiver.shippingdetails.length > 0
              ) {
                receiver.shippingdetails.forEach((item) => {
                  const commodity = item.category || "General";
                  const subcategory = item.subcategory || "";
                  const commodityType = item.type || "N/A";

                  const commodityKey = subcategory
                    ? `${commodity}|${subcategory}`
                    : commodity;
                  const displayName = subcategory
                    ? `${commodity} - ${subcategory} (${commodityType})`
                    : commodity;

                  if (!commodityMap[commodityKey]) {
                    commodityMap[commodityKey] = {
                      commodity: displayName,
                      totalOrders: new Set(),
                      totalPackages: 0,
                      totalWeight: 0,
                    };
                  }

                  commodityMap[commodityKey].totalOrders.add(order.id);

                  let packagesForItem = 0;
                  let weightForItem = 0;

                  if (
                    item.containerDetails &&
                    item.containerDetails.length > 0
                  ) {
                    item.containerDetails.forEach((containerDetail) => {
                      packagesForItem +=
                        Number(containerDetail.assign_total_box) || 0;
                      weightForItem +=
                        Number(containerDetail.assign_weight) || 0;
                    });
                  } else {
                    packagesForItem = parseInt(item.totalNumber) || 0;
                    weightForItem = parseFloat(item.weight) || 0;
                  }

                  commodityMap[commodityKey].totalPackages += packagesForItem;
                  commodityMap[commodityKey].totalWeight += weightForItem;
                });
              }
            });
          }
        });
      }

      return Object.values(commodityMap)
        .map((item) => ({
          commodity: item.commodity,
          totalOrders: item.totalOrders.size,
          totalPackages: item.totalPackages,
          totalWeight: item.totalWeight,
        }))
        .sort((a, b) =>
          a.commodity.localeCompare(b.commodity, undefined, {
            sensitivity: "base",
          }),
        );
    };

    const getDetailedManifestData = (orders) => {
      const detailedData = [];
      let serialNumber = 1;

      if (orders && orders.length > 0) {
        orders.forEach((order) => {
          if (order.receivers && order.receivers.length > 0) {
            order.receivers.forEach((receiver) => {
              if (
                receiver.shippingdetails &&
                receiver.shippingdetails.length > 0
              ) {
                receiver.shippingdetails.forEach((item) => {
                  let packages = 0;
                  let weight = 0;

                  if (
                    item.containerDetails &&
                    item.containerDetails.length > 0
                  ) {
                    item.containerDetails.forEach((containerDetail) => {
                      packages += Number(containerDetail.assign_total_box) || 0;
                      weight += Number(containerDetail.assign_weight) || 0;
                    });
                  } else {
                    packages = parseInt(item.totalNumber) || 0;
                    weight = parseFloat(item.weight) || 0;
                  }

                  const commodity = item.category || "N/A";
                  const subcategory = item.subcategory || "";
                  const fullCommodity = subcategory
                    ? `${commodity} - ${subcategory}`
                    : commodity;

                  detailedData.push({
                    sno: serialNumber++,
                    groupKey: `${order.id}-${receiver.id}`,
                    orderNumber: order.rgl_booking_number || `ORD-${order.id}`,
                    orderNo: order.rgl_booking_number || `ORD-${order.id}`,
                    sender: order.sender_name || "N/A",
                    receiver: receiver.receivername || "N/A",
                    marksNos: receiver.marksandnumber || "N/A",
                    marksAndNumber: receiver.marksandnumber || "N/A",
                    packages: packages,
                    pkgs: packages,
                    weight: weight,
                    commodity: fullCommodity,
                    category: commodity,
                    subcategory: subcategory,
                  });
                });
              }
            });
          }
        });
      }

      return detailedData;
    };

    const getVesselName = (vesselId) => {
      if (!vesselId) return "N/A";
      const vesselOption = options.vesselOptions?.find(
        (v) => v.value === vesselId.toString(),
      );
      return vesselOption?.label || `Vessel ${vesselId}`;
    };

    const vesselName = getVesselName(data.vessel);

    // Load logo as base64
    const logoBase64 = await loadImageAsBase64(logoPic);

    // Create a temporary div element
    const tempElement = document.createElement("div");
    tempElement.style.width = "210mm";
    tempElement.style.padding = "4mm";
    tempElement.style.backgroundColor = "white";
    tempElement.style.fontFamily =
      '"Helvetica Neue", Helvetica, Arial, sans-serif';
    tempElement.style.boxSizing = "border-box";

    // 6. GENERATE HTML FOR EACH CONTAINER
    let allContainersHTML = "";
    let containerCounter = 0;

    Object.keys(containerOrdersMap).forEach((containerNo) => {
      const containerData = containerOrdersMap[containerNo];
      const orders = containerData.orders;

      const containerStats = calculateContainerStats(orders);
      const commoditySummary = calculateCommoditySummary(orders);
      const detailedData = getDetailedManifestData(orders);

      containerCounter++;

      const pageBreakClass = containerCounter > 1 ? "page-break" : "";

      allContainersHTML += `
        <div class="${pageBreakClass}" style="margin-top: ${containerCounter > 1 ? "30px" : "0"}">
          <!-- Container Header -->
          <div class="container-title">
            CONTAINER ${containerCounter}: ${containerNo} | SIZE: ${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"}
          </div>
          
          <!-- TABLE 1: Container Summary -->
          <div class="section-title">CONTAINER SUMMARY - ${containerNo} (${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"})</div>
          ${
            orders.length > 0
              ? `
          <table class="data-table">
            <thead>
              <tr>
                <th style="border-right: #7e7e7e 1px solid;">ORDERS IN CONTAINER</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL PACKAGES</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL WEIGHT (KGS)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="border-right: #7e7e7e 1px solid;">${containerStats.totalOrders}</td>
                <td style="border-right: #7e7e7e 1px solid;">${containerStats.totalPackages}</td>
                <td style="border-right: #7e7e7e 1px solid;">${containerStats.totalWeight.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          `
              : `
          <div style="text-align: center; padding: 30px; background: #f9f9f9; border: 1px dashed #ccc; margin-bottom: 20px;">
            <h4 style="color: #666; font-style: italic;">NO ORDERS FOUND IN THIS CONTAINER</h4>
            <p style="color: #999;">This container has no orders assigned to it.</p>
          </div>
          `
          }
          
          <!-- TABLE 2: Container Commodity Summary -->
          ${
            orders.length > 0
              ? `
          <div class="section-title">CONTAINER COMMODITY SUMMARY - ${containerNo} (${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"})</div>

          <div class="note">Commodity-wise breakdown for this container</div>
          ${
            commoditySummary.length > 0
              ? `
          <table class="data-table">
            <thead>
              <tr>
                <th style="text-align:left; border-right: #7e7e7e 1px solid;">COMMODITY</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL ORDERS</th>
                <th style="border-right: #7e7e7e 1px solid;">TOTAL PKGS</th>
                <th>TOTAL WEIGHT (KGS)</th>
              </tr>
            </thead>
            <tbody>
              ${commoditySummary
                .map(
                  (item) => `
              <tr>
                <td style="text-align:left;border-right: #7e7e7e 1px solid;">${item.commodity}</td>

                <td style="border-right: #7e7e7e 1px solid;">${item.totalOrders}</td>
                <td style="border-right: #7e7e7e 1px solid;">${item.totalPackages}</td>
                <td>${item.totalWeight.toFixed(2)}</td>
              </tr>
              `,
                )
                .join("")}
              <tr class="total-row">
                <td class="bold" style="text-align:left;border-right: #7e7e7e 1px solid;">TOTAL</td>
                <td class="bold" style="border-right: #7e7e7e 1px solid;">${commoditySummary.reduce((sum, item) => sum + item.totalOrders, 0)}</td>
                <td class="bold" style="border-right: #7e7e7e 1px solid;">${commoditySummary.reduce((sum, item) => sum + item.totalPackages, 0)}</td>
                <td class="bold">${commoditySummary.reduce((sum, item) => sum + item.totalWeight, 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          `
              : '<p style="text-align: center; color: #666; font-style: italic;">No commodity data available</p>'
          }
          `
              : ""
          }
          
          ${
            orders.length > 0
              ? `<div class="section-title">DETAILED MANIFEST - ${containerNo} (${containerData.container.size || "N/A"}${containerData.container.containerType || "N/A"})</div>
          ${
            detailedData.length > 0
              ? `
          <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:10px;margin-bottom:25px;">
            ${MANIFEST_COLGROUP}
            ${manifestHead(MF_THEMES.container)}
            <tbody>
              ${renderGroupedManifestRows(buildGroupedManifestRows(detailedData), MF_THEMES.container)}
              <tr>
                <td colspan="6" style="${mfStyles(MF_THEMES.container).total}text-align:right;">TOTAL:</td>
                <td style="${mfStyles(MF_THEMES.container).total}text-align:right;">${detailedData.reduce((sum, item) => sum + item.packages, 0).toLocaleString()}</td>
                <td style="${mfStyles(MF_THEMES.container).total}text-align:right;">${mfFmt(detailedData.reduce((sum, item) => sum + item.weight, 0))}</td>
              </tr>
            </tbody>
          </table>
          `
              : '<p style="text-align: center; color: #666; font-style: italic;">No detailed manifest data available</p>'
          }
          `
              : ""
          }
        </div>
      `;
    });

    tempElement.innerHTML = `
    <style>
      * {
        box-sizing: border-box;
      }

      body {
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        margin: 0;
        padding: 0;
        color: #2c3e50;
        background: white;
        line-height: 1.4;
        font-size: 11px;
      }

      .header {
        display: flex;
        justify-content: space-between;
        align-items: start;
        border-bottom: 2px solid #f58220;
        margin-bottom: 20px;
        padding-bottom: 15px;
      }

      .header-logo {
        width: 185px;
        opacity: 0.95;
      }

      .header-left {
        display: flex;
        flex-direction: column;
      }

      .header-consignment {
        font-size: 14px;
        font-weight: bold;
        margin: 0;
        color: #f58220;
      }

      .header-right {
        text-align: right;
        flex-shrink: 0;
      }

      .header h2 {
        margin: 0 0 2mm 0;
        font-size: 20px;
        font-weight: 600;
      }

      .header p {
        margin: 0.5mm 0;
        font-size: 10px;
        opacity: 0.9;
      }

      .section-title {
        font-size: 16px;
        font-weight: bold;
        color: #000000;
        margin: 25px 0 10px 0;
        padding-bottom: 5px;
        border-bottom: 2px solid #f58220;
        text-transform: uppercase;
      }

      .data-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 25px;
        font-size: 11px;
        border: 1px solid #7e7e7e;
      }

      .data-table th {
        color: #000000;
        font-weight: bold;
        text-align: center;
        padding: 10px 8px;
        border-bottom: 1px solid #7e7e7e;
        text-transform: uppercase;
        background-color: #f8f9fa;
      }

      .data-table td {
        padding: 8px;
        text-align: center;
        border-right: 1px solid #e0e0e0;
      }

      .data-table tr {
        border-bottom: 1px solid #e0e0e0;
      }

      .data-table tr:hover {
        background-color: #f5f5f5;
      }

      .data-table .total-row {
        font-weight: bold;
        background-color: #e8f5e8;
      }

      .container-title {
        font-size: 15px;
        font-weight: bold;
        color: #000000;
        margin: 30px 0 15px 0;
        background: #f5f5f5;
        padding: 12px;
        border-left: 4px solid #f58220;
        border-radius: 4px;
      }

      .page-break {
        page-break-before: always;
        padding-top: 20px;
      }

      .note {
        font-size: 10px;
        color: #666666;
        font-style: italic;
        margin: 5px 0 15px 0;
      }

      .footer {
        margin-top: 40px;
        padding-top: 20px;
        text-align: center;
        color: #000000;
        font-size: 11px;
        border-top: 2px solid #f58220;
      }

      .footer-line {
        margin: 5px 0;
      }

      .shipper-info {
        display: flex;
        flex-direction: column;
        margin: 20px 0;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 6px;
      }

      .shipper-row {
        display: flex;
        margin: 5px 0;
      }

      .shipper-label {
        font-weight: bold;
        min-width: 120px;
      }
    </style>

    <div class="header">
      <div class="header-left">
        <img src="${logoBase64}" alt="Company Logo" class="header-logo" onerror="this.style.display='none';">
        <div>
          <h2 style="margin: 5px 0;">ROYAL GULF SHIPPING & LOGISTICS LLC</h2>
          <h5 style="color: gray; margin: 3px 0;">Dubai • London • Karachi • Shenzhen</h5>
        </div>
        <h2 style="color: #f58220; margin-top: 10px;">CONSOLIDATION MANIFEST - CONTAINER LEVEL</h2>
      </div>
      <div class="header-right">
        <p class="header-consignment">Consignment: ${data.consignment_number || "N/A"}</p>
        <p>Total Containers: ${data.containers ? data.containers.length : 0}</p>
        <p>POL: ${data.originName || "N/A"}</p>
        <p>POD: ${data.destinationName || "N/A"}</p>
        <p>ETD: ${formatDate(data.eta) || "N/A"}</p>
        <p>ETA: ${formatDate(data.eta) || "N/A"}</p>
        <p>Generated: ${new Date().toLocaleString()}</p>
      </div>
    </div>

    <div class="shipper-info">
      <div class="shipper-row">
        <div class="shipper-label">Shipper:</div>
        <div>${data.shipperName || "N/A"}</div>
      </div>
      <div class="shipper-row">
        <div class="shipper-label">Consignee:</div>
        <div>${data.consigneeName || "N/A"}</div>
      </div>
    </div>

    <!-- CONTAINER WISE REPORTS -->
    ${allContainersHTML || '<p style="text-align: center; color: red; font-weight: bold;">No container data available</p>'}

    <div class="footer">
      <div class="footer-line">Generated by Royal Gulf Shipping Management System</div>
      <div class="footer-line">Date: ${new Date().toLocaleDateString()} | Time: ${new Date().toLocaleTimeString()}</div>
    </div>
    `;

    await showDoc(tempElement.innerHTML, {
      title: `container-orders-${data.consignment_number}`,
      heading: "Container & Orders PDF",
      logType: "Container & Orders PDF",
    });
  };

  const isDark = theme.palette.mode === "dark";
  const teal = "#0d6c6a";
  const tealText = isDark ? "#4db6ac" : teal;
  const orange = "#f58220";
  const span = (n) => ({
    gridColumn: {
      xs: "span 12",
      sm: `span ${n === 3 ? 6 : n}`,
      md: `span ${n}`,
    },
  });
  const gridSx = {
    display: "grid",
    gridTemplateColumns: "repeat(12, 1fr)",
    gap: 2,
  };
  const outlineBtn = {
    borderColor: orange,
    color: orange,
    "&:hover": {
      borderColor: "#e65100",
      backgroundColor: alpha(orange, 0.1),
    },
  };
  const headCellSx = {
    bgcolor: teal,
    color: "#fff",
    fontWeight: "bold",
    whiteSpace: "nowrap",
  };
  const sectionTitle = (text) => (
    <Typography
      sx={{
        gridColumn: "span 12",
        mt: 1.5,
        pb: 0.75,
        fontWeight: 600,
        color: tealText,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      {text}
    </Typography>
  );
  const tabLabel = (text, count) => (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      {text}
      {count !== undefined && (
        <Box
          component="span"
          sx={{
            bgcolor: orange,
            color: "#fff",
            borderRadius: "10px",
            fontSize: 11,
            px: "7px",
            lineHeight: "18px",
          }}
        >
          {count}
        </Box>
      )}
    </Box>
  );

  const itemHeaders = [
    "Item Ref No",
    "Product",
    "Receiver",
    "Container",
    "Assign Weight & Items",
    "Status",
    "Actions",
  ];

  const orderHeaders = [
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

  const documents = [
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
        await generateManifestPDFWithCanvas(
          values,
          orders,
          includedOrders,
          true,
        );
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

  const billingTotals = billingRows.reduce(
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
  const netProfit = billingTotals.revenue - billingTotals.cost;
  const currentProfit = billingTotals.received - billingTotals.paidOut;
  const netMargin =
    billingTotals.revenue > 0
      ? (netProfit / billingTotals.revenue) * 100
      : null;

  const allInvoices = billingRows.flatMap((r) =>
    (r.invoices || []).map((d) => ({
      ...d,
      formNumber: d.formNumber || r.formNo,
    })),
  );
  const allBills = billingRows.flatMap((r) =>
    (r.vendorBills || []).map((d) => ({
      ...d,
      formNumber: d.formNumber || r.formNo,
    })),
  );

  const lastSync = (() => {
    let best = null;
    [...allInvoices, ...allBills].forEach((d) => {
      if (!d.synced_at) return;
      const t = new Date(d.synced_at).getTime();
      if (Number.isFinite(t) && (!best || t > best.at.getTime())) {
        best = { at: new Date(t), by: d.synced_by };
      }
    });
    return best;
  })();

  const financeTable = (docs, partyLabel, partyKey, kind) => {
    const groups = Object.values(
      docs.reduce((m, d) => {
        const k = d.formNumber || values.consignment_number || "N/A";
        (m[k] ||= { key: k, docs: [] }).docs.push(d);
        return m;
      }, {}),
    );
    const live = docs.filter((d) => d.status !== "void");
    const grandTotal = sumBy(live, docTotalAed);
    const grandBalance = sumBy(live, docBalanceAed);
    const grandPaid = sumBy(live, docPaidAed);
    const headCell = { bgcolor: FIN.teal, color: "#fff", fontWeight: "bold" };

    const rfdByForm = Object.fromEntries(
      orders.map((o) => [String(o.rgl_booking_number), o.rfd_date]),
    );
    const rfdOf = (key) => rfdByForm[String(key)] || null;
    const rfdTxt = (key) =>
      rfdOf(key) ? dayjs(rfdOf(key)).format("MMM DD, YYYY") : "-";

    return (
      <TableContainer
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Table size="small" sx={{ minWidth: 1100 }}>
          <TableHead>
            <TableRow>
              {[
                `Form No / ${kind} No`,
                partyLabel,
                "Date",
                "Due Date",
                "RFD Date",
                "Status",
              ].map((h) => (
                <TableCell key={h} sx={headCell}>
                  {h}
                </TableCell>
              ))}
              <TableCell align="right" sx={headCell}>
                Total (FCA)
              </TableCell>
              <TableCell align="right" sx={headCell}>
                Paid
              </TableCell>
              <TableCell align="right" sx={headCell}>
                Balance
              </TableCell>
              <TableCell align="right" sx={headCell}>
                Total
              </TableCell>
              <TableCell align="center" sx={headCell}>
                Preview
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {groups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No {kind.toLowerCase()}s found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              <>
                {groups.map((g) => {
                  const k = `f-${kind}-${g.key}`;
                  const open = expandedForms[k] ?? false;
                  const gl = g.docs.filter((d) => d.status !== "void");
                  const st = groupStatus(gl);
                  const currencies = [...new Set(gl.map((d) => d.currency))];
                  const fcaTxt =
                    currencies.length === 1 && currencies[0] !== "AED"
                      ? fmtMoney(
                          sumBy(gl, (d) => d.total),
                          currencies[0],
                        )
                      : "-";
                  return [
                    <TableRow
                      key={k}
                      hover
                      onClick={() =>
                        setExpandedForms((p) => ({ ...p, [k]: !open }))
                      }
                      sx={{ cursor: "pointer", bgcolor: FIN.grey100 }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: FIN.tealDark }}>
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <ExpandMoreIcon
                            fontSize="small"
                            sx={{
                              color: "var(--rg-tealText)",
                              transition: "transform 0.2s",
                              transform: open
                                ? "rotate(0deg)"
                                : "rotate(-90deg)",
                            }}
                          />
                          {groupLabel(g, g.key)}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={`${g.docs.length} ${kind.toLowerCase()}${g.docs.length > 1 ? "s" : ""}`}
                          sx={{
                            bgcolor: FIN.tealMid,
                            color: FIN.tealDark,
                            fontWeight: 700,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!open
                          ? pickDate(
                              gl.map((d) => d.date),
                              "max",
                            )
                          : ""}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!open
                          ? pickDate(
                              gl.map((d) => d.dueDate),
                              "min",
                            )
                          : ""}
                      </TableCell>
                      <TableCell>{rfdTxt(g.key)}</TableCell>
                      <TableCell>
                        {!open && (
                          <Chip
                            label={st.label}
                            size="small"
                            variant="outlined"
                            color={st.color}
                          />
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {!open ? fcaTxt : ""}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmtMoney(sumBy(gl, docPaidAed), "AED")}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmtMoney(sumBy(gl, docBalanceAed), "AED")}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmtMoney(sumBy(gl, docTotalAed), "AED")}
                      </TableCell>
                      <TableCell />
                    </TableRow>,
                    ...(open
                      ? g.docs.map((d) => (
                          <TableRow hover key={d.id}>
                            <TableCell sx={{ pl: 7, fontWeight: 600 }}>
                              {d.number}
                              {d.orderMismatch && consOf(d) && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: "block",
                                    color: "text.secondary",
                                    fontWeight: 400,
                                  }}
                                >
                                  Matched by consignment {consOf(d)}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>{d[partyKey]}</TableCell>
                            <TableCell>
                              {d.date
                                ? dayjs(d.date).format("MMM DD, YYYY")
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {d.dueDate
                                ? dayjs(d.dueDate).format("MMM DD, YYYY")
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {rfdTxt(g.key)}
                              {overdueNote(d, kind, rfdOf(g.key))}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={statusLabel(d, rfdOf(g.key))}
                                size="small"
                                variant="outlined"
                                color={docStatusColor(d.status)}
                              />
                            </TableCell>
                            <TableCell align="right">
                              {d.currency === "AED"
                                ? "-"
                                : fmtMoney(d.total, d.currency)}
                            </TableCell>
                            <TableCell align="right">
                              {d.totalAed == null || d.balanceAed == null
                                ? "-"
                                : fmtAed(d.totalAed - d.balanceAed)}
                            </TableCell>
                            <TableCell align="right">
                              {fmtAed(d.balanceAed)}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {fmtAed(d.totalAed)}
                            </TableCell>
                            <TableCell align="center">
                              <IconButton
                                size="small"
                                disabled={pdfLoadingId === d.id}
                                onClick={() => openDocPdf(kind, d)}
                              >
                                {pdfLoadingId === d.id ? (
                                  <CircularProgress size={18} />
                                ) : (
                                  <VisibilityIcon fontSize="small" />
                                )}
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))
                      : []),
                  ];
                })}
                <TableRow sx={{ bgcolor: FIN.tealLight }}>
                  <TableCell
                    colSpan={6}
                    align="right"
                    sx={{ fontWeight: 700, color: FIN.tealDark }}
                  >
                    Grand Total (AED)
                  </TableCell>
                  <TableCell />
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 700, color: FIN.tealDark }}
                  >
                    {fmtMoney(grandPaid, "AED")}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 700, color: FIN.tealDark }}
                  >
                    {fmtMoney(grandBalance, "AED")}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 700, color: FIN.tealDark }}
                  >
                    {fmtMoney(grandTotal, "AED")}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const openDocPdf = async (kind, doc) => {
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

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const stat = (label, value, color) => (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        p: 2,
        bgcolor: "action.hover",
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        sx={{ fontWeight: 700, fontSize: 18, color: color || "text.primary" }}
      >
        {value}
      </Typography>
    </Box>
  );

  const financeCards = () => {
    const liveInv = allInvoices.filter((d) => d.status !== "void");
    const liveBills = allBills.filter((d) => d.status !== "void");
    const receipts = liveInv.filter((d) => docPaidAed(d) > 0).length;
    const payments = liveBills.filter((d) => docPaidAed(d) > 0).length;
    const marginTxt = netMargin === null ? "-" : `${netMargin.toFixed(1)}%`;

    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, 1fr)",
            sm: "repeat(3, 1fr)",
            lg: "repeat(5, 1fr)",
          },
          gap: 1.5,
        }}
      >
        <FinStatCard
          color="#2563eb"
          icon={<DescriptionOutlinedIcon />}
          value={fmtMoney(billingTotals.revenue, "AED")}
          label="Total Invoice"
          sub={`${liveInv.length} Invoices`}
        />
        <FinStatCard
          color="#d97706"
          icon={<ReceiptLongOutlinedIcon />}
          value={fmtMoney(billingTotals.cost, "AED")}
          label="Total Bills"
          sub={`${liveBills.length} Bills`}
        />
        <FinStatCard
          color="#16a34a"
          icon={<AccountBalanceWalletOutlinedIcon />}
          value={fmtMoney(billingTotals.received, "AED")}
          label="Total Received"
          sub={`${receipts} Receipts`}
        />
        <FinStatCard
          color="#7c3aed"
          icon={<CreditCardOutlinedIcon />}
          value={fmtMoney(billingTotals.paidOut, "AED")}
          label="Total Bills Paid"
          sub={`${payments} Payments`}
        />
        <FinStatCard
          color="#059669"
          icon={<TrendingUpIcon />}
          value={fmtMoney(netProfit, "AED")}
          label="Net Profit"
          sub={`${marginTxt} Margin`}
        />
      </Box>
    );
  };

  // Customer-facing documents show places.port; falls back to the full name.
  const getPortNameByName = (name) => {
    if (!name) return "N/A";
    const p = (places || []).find(
      (x) =>
        (x.name || "").trim().toLowerCase() ===
        String(name).trim().toLowerCase(),
    );
    return (p?.port || "").trim() || name;
  };

  const buildHblOrders = (hblFilter) => {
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

  const buildHblDoc = (all) => {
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

  const hblOutput = (all, mode) =>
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

  const mblOutput = (mode) =>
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

  const statusColors = getStatusColors(values.status);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ bgcolor: "background.default", pb: 4, minHeight: "100%" }}>
        <Slide in timeout={1000}>
          <Box sx={{ mx: "auto", p: 2 }}>
            <form onSubmit={mode === "edit" ? handleEditCon : handleCreate}>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 1.5,
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1.5,
                }}
              >
                <Box>
                  <Typography
                    variant="h4"
                    sx={{ color: tealText, fontWeight: "bold", fontSize: 24 }}
                  >
                    {mode === "add" ? "Add" : "Edit"} Consignment Details
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    flexWrap="wrap"
                    sx={{ color: "text.secondary", fontSize: 13 }}
                  >
                    {values.consignment_number && (
                      <span>#{values.consignment_number}</span>
                    )}
                    {values.originName && values.destinationName && (
                      <span>
                        · {values.originName.split(",")[0]} →{" "}
                        {values.destinationName.split(",")[0]}
                      </span>
                    )}
                    {values.status && (
                      <Chip
                        label={values.status}
                        size="small"
                        sx={{
                          bgcolor: statusColors.bg,
                          color: statusColors.text,
                        }}
                      />
                    )}
                  </Stack>
                </Box>
                <LoadingBtn
                  variant="outlined"
                  startIcon={<DescriptionIcon />}
                  loading={busyAction === "note-pdf"}
                  onClick={() =>
                    runAction("note-pdf", async () => {
                      docModeRef.current = "preview";
                      await generateConsignmentNotePDFWithCanvas(
                        values,
                        includedOrders,
                      );
                    })
                  }
                  disabled={
                    saving || !!busyAction || !values.consignment_number
                  }
                  sx={outlineBtn}
                >
                  Consignment Note PDF
                </LoadingBtn>
              </Box>

              <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                TabIndicatorProps={{ sx: { display: "none" } }}
                sx={{
                  bgcolor: teal,
                  borderRadius: "10px 10px 0 0",
                  px: 0.75,
                  pt: 0.75,
                  minHeight: 0,
                  "& .MuiTabs-scrollButtons": { color: "#cfe6e6" },
                  "& .MuiTab-root": {
                    color: "#cfe6e6",
                    textTransform: "none",
                    fontWeight: 500,
                    fontSize: 14,
                    minHeight: 44,
                    borderRadius: "8px 8px 0 0",
                    "&:hover": { bgcolor: "rgba(255,255,255,.1)" },
                  },
                  "& .MuiTab-root.Mui-selected": {
                    bgcolor: "background.paper",
                    color: tealText,
                    fontWeight: 600,
                  },
                }}
              >
                <Tab value="details" label={tabLabel("📦 Details")} />
                <Tab
                  value="containers"
                  label={tabLabel(
                    "🚛 Containers",
                    (values.containers || []).length,
                  )}
                />
                <Tab
                  value="shipments"
                  label={tabLabel(
                    "🛒 Shipments",
                    new Set(flatShipments.map((s) => s.shippingDetailId)).size,
                  )}
                />
                {canViewJobDetails && (
                  <Tab value="billing" label={tabLabel("💰 Finance")} />
                )}
                <Tab
                  value="documents"
                  label={tabLabel("📄 Documents", documents.length)}
                />
                <Tab
                  value="attachments"
                  label={tabLabel(
                    "📎 Attachments",
                    attachments.length + pendingFiles.length,
                  )}
                />
              </Tabs>

              <Box
                sx={{
                  bgcolor: "background.paper",
                  border: 1,
                  borderTop: 0,
                  borderColor: "divider",
                  borderRadius: "0 0 10px 10px",
                  p: { xs: 1.75, sm: 2.5 },
                }}
              >
                {tab === "details" && (
                  <>
                    <Box sx={gridSx}>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="consignment_number"
                          value={values.consignment_number}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Consignment #"
                          startAdornment={
                            <DescriptionIcon sx={{ mr: 1, color: orange }} />
                          }
                          readOnly={mode === "edit"}
                          required
                          error={
                            touched.consignment_number &&
                            Boolean(errors.consignment_number)
                          }
                          helperText={
                            touched.consignment_number &&
                            errors.consignment_number
                              ? errors.consignment_number
                              : "Enter unique consignment number"
                          }
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="eform"
                          value={values.eform}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Eform #"
                          inputProps={{
                            pattern: "^[A-Z]{3}-\\d{6}$",
                            placeholder: "ABC-123456",
                          }}
                          required
                          error={touched.eform && Boolean(errors.eform)}
                          helperText={
                            touched.eform && errors.eform ? errors.eform : ""
                          }
                          tooltip="Format: ABC-123456"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomDatePicker
                          name="eform_date"
                          tooltip="Select Date"
                          value={values.eform_date}
                          onChange={handleDateChange}
                          onBlur={() => handleDateBlur("eform_date")}
                          label="Eform Date"
                          required
                          error={
                            touched.eform_date && Boolean(errors.eform_date)
                          }
                          helperText={
                            touched.eform_date && errors.eform_date
                              ? errors.eform_date
                              : ""
                          }
                          slotProps={{
                            textField: {
                              InputProps: {
                                startAdornment: (
                                  <DateRangeIcon
                                    sx={{ mr: 1, color: orange }}
                                  />
                                ),
                              },
                            },
                          }}
                        />
                      </Box>
                      {mode === "edit" && (
                        <Box sx={span(3)}>
                          <DatePicker
                            label="ETA"
                            value={values.eta ? dayjs(values.eta) : null}
                            onChange={(value) => {
                              if (value && value?.isValid()) {
                                const formatted = value.format("YYYY-MM-DD");
                                setEta(formatted);
                                setValues((prev) => ({
                                  ...prev,
                                  eta: formatted,
                                }));
                              } else {
                                setEta(null);
                              }
                            }}
                            inputFormat="YYYY-MM-DD"
                            slotProps={{
                              textField: {
                                fullWidth: true,
                                error: etaOutOfRange,
                                helperText: etaOutOfRange
                                  ? `Allowed: ${etaLimits.min} to ${etaLimits.max}`
                                  : etaLoading
                                    ? "Calculating ETA..."
                                    : etaSuggestion && eta !== etaSuggestion
                                      ? `Suggested: ${dayjs(etaSuggestion).isValid() ? dayjs(etaSuggestion).format("MMM DD, YYYY") : "Invalid date"} based on status (edited)`
                                      : etaSuggestion
                                        ? `Suggested: ${dayjs(etaSuggestion).isValid() ? dayjs(etaSuggestion).format("MMM DD, YYYY") : "Invalid date"} based on status`
                                        : "Set ETA based on status",
                              },
                            }}
                            disabled={
                              statusLocked ||
                              ["Delivered", "Cancelled"].includes(values.status)
                            }
                            {...(etaPending
                              ? {}
                              : {
                                  minDate: dayjs(etaLimits.min),
                                  maxDate: dayjs(etaLimits.max),
                                })}
                            name="eta"
                          />
                        </Box>
                      )}

                      {statusLocked && (
                        <Box sx={span(12)}>
                          <Alert severity="info" icon={<LockOutlinedIcon />}>
                            {consignmentLockedMessage(savedStatus)}
                          </Alert>
                        </Box>
                      )}
                      <Box sx={{ ...span(6), display: "flex", gap: 1 }}>
                        <CustomSelect
                          name="status"
                          value={values.status}
                          onChange={handleStatusChange}
                          label="Status"
                          options={(mode === "add"
                            ? [{ value: "Draft", label: "Draft" }]
                            : values.status &&
                                !(options.statusOptions || []).some(
                                  (o) => o.value === values.status,
                                )
                              ? [
                                  {
                                    value: values.status,
                                    label: values.status,
                                  },
                                  ...(options.statusOptions || []),
                                ]
                              : options.statusOptions || []
                          ).map((opt) => {
                            // forward-only: earlier statuses are disabled
                            const backward =
                              mode === "edit" &&
                              isBackwardStatus(
                                statusRankMap,
                                savedStatus,
                                opt.value,
                              );
                            return opt.value === "Delivered"
                              ? {
                                  ...opt,
                                  disabled: hasDeliveredShipment || backward,
                                  label: "Delivered",
                                }
                              : { ...opt, disabled: backward };
                          })}
                          disabled={mode === "add" || statusLocked}
                          tooltip={
                            statusLocked
                              ? consignmentLockedMessage(savedStatus)
                              : ""
                          }
                          error={touched.status && Boolean(errors.status)}
                          helperText={
                            touched.status && errors.status ? errors.status : ""
                          }
                          loading={etaLoading}
                        />
                        {mode === "edit" && (
                          <>
                            <LoadingBtn
                              variant="outlined"
                              size="small"
                              loading={busyAction === "status-change"}
                              disabled={!!busyAction || statusLocked}
                              onClick={() =>
                                runAction("status-change", advanceStatus)
                              }
                              sx={{ ...outlineBtn, maxHeight: 56 }}
                            >
                              Change
                            </LoadingBtn>
                            <LoadingBtn
                              variant="outlined"
                              size="small"
                              loading={busyAction === "status-update"}
                              disabled={!!busyAction || statusLocked}
                              onClick={() =>
                                runAction("status-update", () =>
                                  updateStatusChange(),
                                )
                              }
                              sx={{ ...outlineBtn, maxHeight: 56 }}
                            >
                              Update
                            </LoadingBtn>
                            <LoadingBtn
                              variant="outlined"
                              size="small"
                              loading={busyAction === "eta-update"}
                              disabled={
                                !!busyAction ||
                                statusLocked ||
                                etaPending ||
                                !etaChanged ||
                                etaOutOfRange
                              }
                              onClick={() =>
                                runAction("eta-update", updateEtaOnly)
                              }
                              sx={{ ...outlineBtn, maxHeight: 56 }}
                            >
                              Update ETA
                            </LoadingBtn>
                          </>
                        )}
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="remarks"
                          value={values.remarks}
                          onChange={handleChange}
                          label="Remarks"
                          multiline
                          startAdornment={
                            <AttachFileIcon sx={{ mr: 1, color: orange }} />
                          }
                        />
                      </Box>

                      {sectionTitle("Parties")}
                      <Box sx={span(6)}>
                        <CustomSelect
                          name="shipper"
                          value={values.shipper}
                          onChange={handlePartyChange}
                          onBlur={() => handleSelectBlur("shipper")}
                          label="Shipper"
                          options={options.shipperOptions || []}
                          required
                          error={touched.shipper && Boolean(errors.shipper)}
                          helperText={
                            touched.shipper && errors.shipper
                              ? errors.shipper
                              : ""
                          }
                          tooltip="Select shipper"
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomSelect
                          name="consignee"
                          value={values.consignee}
                          onChange={handlePartyChange}
                          onBlur={() => handleSelectBlur("consignee")}
                          label="Consignee"
                          options={options.consigneeOptions || []}
                          required
                          error={touched.consignee && Boolean(errors.consignee)}
                          helperText={
                            touched.consignee && errors.consignee
                              ? errors.consignee
                              : ""
                          }
                          tooltip="Select consignee"
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="shipperAddress"
                          value={values.shipperAddress}
                          label="Shipper Address"
                          multiline
                          rows={3}
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="consigneeAddress"
                          value={values.consigneeAddress}
                          label="Consignee Address"
                          multiline
                          rows={3}
                        />
                      </Box>

                      {sectionTitle("Route & Vessel")}
                      <Box sx={span(6)}>
                        <CustomSelect
                          name="origin"
                          value={values.origin}
                          onChange={handleLocationChange}
                          onBlur={() => handleSelectBlur("origin")}
                          label="Origin"
                          options={options.originOptions || []}
                          disabled={
                            !options.originOptions ||
                            options.originOptions.length === 0
                          }
                          required
                          error={touched.origin && Boolean(errors.origin)}
                          helperText={
                            touched.origin && errors.origin ? errors.origin : ""
                          }
                          tooltip="Select origin port"
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomSelect
                          name="destination"
                          value={values.destination}
                          onChange={handleLocationChange}
                          onBlur={() => handleSelectBlur("destination")}
                          label="Destination"
                          options={options.destinationOptions || []}
                          disabled={
                            !options.destinationOptions ||
                            options.destinationOptions.length === 0
                          }
                          required
                          error={
                            touched.destination && Boolean(errors.destination)
                          }
                          helperText={
                            touched.destination && errors.destination
                              ? errors.destination
                              : ""
                          }
                          tooltip="Select destination port"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <Autocomplete
                          freeSolo
                          fullWidth
                          options={(options.shippingLineOptions || []).map(
                            (o) => o.label,
                          )}
                          value={values.shippingLine || ""}
                          onChange={(_, v) =>
                            handleChange({
                              target: { name: "shippingLine", value: v || "" },
                            })
                          }
                          onInputChange={(_, v, reason) => {
                            if (reason === "input") {
                              handleChange({
                                target: { name: "shippingLine", value: v },
                              });
                            }
                          }}
                          renderInput={(params) => (
                            <TextField {...params} label="Shipping Line" />
                          )}
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomSelect
                          name="vessel"
                          value={values.vessel ?? ""}
                          onChange={handleChange}
                          onBlur={() => handleSelectBlur("vessel")}
                          label="Vessel"
                          options={options.vesselOptions || []}
                          required
                          error={touched.vessel && Boolean(errors.vessel)}
                          helperText={
                            touched.vessel && errors.vessel ? errors.vessel : ""
                          }
                          tooltip="Select vessel"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="voyage"
                          value={values.voyage}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Voyage"
                          startAdornment={
                            <DirectionsBoatIcon sx={{ mr: 1, color: orange }} />
                          }
                          required
                          error={touched.voyage && Boolean(errors.voyage)}
                          helperText={
                            touched.voyage && errors.voyage ? errors.voyage : ""
                          }
                          tooltip="Enter voyage number (min 3 chars)"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="seal_no"
                          value={values.seal_no}
                          onChange={handleChange}
                          label="Seal No"
                          startAdornment={
                            <LocalPrintshopIcon sx={{ mr: 1, color: orange }} />
                          }
                        />
                      </Box>

                      {sectionTitle("Payment & Weight")}
                      <Box sx={span(3)}>
                        <FormControl fullWidth error={!!errors.paymentType}>
                          <InputLabel id="paymentType-label">
                            Payment Terms*
                          </InputLabel>
                          <Select
                            labelId="paymentType-label"
                            label="Payment Terms*"
                            name="paymentType"
                            value={values.paymentType || ""}
                            onChange={(e) => {
                              const newValue = e.target.value || "";
                              setValues((prev) => ({
                                ...prev,
                                paymentType: newValue,
                              }));
                              if (touched.paymentType) {
                                validateField("paymentType", newValue);
                              }
                              setTouched((prev) => ({
                                ...prev,
                                paymentType: true,
                              }));
                            }}
                          >
                            {options.paymentTypeOptions?.map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            )) || null}
                          </Select>
                          <FormHelperText
                            sx={{
                              color: errors.paymentType
                                ? "error.main"
                                : "text.secondary",
                            }}
                          >
                            {errors.paymentType || "(Required)"}
                          </FormHelperText>
                        </FormControl>
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="consignment_value"
                          value={values.consignment_value}
                          onChange={handleNumberChange}
                          onBlur={handleBlur}
                          onFocus={handleNumberFocus}
                          label="Consignment Value"
                          type="number"
                          required
                          endAdornment={
                            <FormControl size="small" sx={{ minWidth: 60 }}>
                              <Select
                                name="currency_code"
                                value={
                                  (options.currencyOptions || []).length > 0 &&
                                  (options.currencyOptions || []).some(
                                    (opt) => opt.value === values.currency_code,
                                  )
                                    ? values.currency_code
                                    : ""
                                }
                                onChange={handleChange}
                              >
                                {(options.currencyOptions || [])?.length > 0 ? (
                                  (options.currencyOptions || []).map((opt) => (
                                    <MenuItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </MenuItem>
                                  ))
                                ) : (
                                  <MenuItem value="">Select Currency</MenuItem>
                                )}
                              </Select>
                            </FormControl>
                          }
                          error={
                            touched.consignment_value &&
                            Boolean(errors.consignment_value)
                          }
                          helperText={
                            touched.consignment_value &&
                            errors.consignment_value
                              ? errors.consignment_value
                              : ""
                          }
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomSelect
                          name="bank"
                          value={values.bank}
                          onChange={handleBankChange}
                          onBlur={() => handleSelectBlur("bank")}
                          label="Bank"
                          options={options.bankOptions || []}
                          required
                          error={touched.bank && Boolean(errors.bank)}
                          helperText={
                            touched.bank && errors.bank ? errors.bank : ""
                          }
                          tooltip="Select associated bank"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="netWeight"
                          value={values.netWeight || 0}
                          label="Net Weight"
                          type="number"
                          required
                          readOnly
                          endAdornment={
                            <Typography variant="body2" color="text.secondary">
                              KGS
                            </Typography>
                          }
                          helperText="Auto-calculated from selected orders"
                        />
                      </Box>
                    </Box>
                    {selectedOrders.length > 0 && (
                      <Alert
                        severity="info"
                        icon={<InfoIcon />}
                        sx={{ mt: 2, borderLeft: `4px solid ${orange}` }}
                      >
                        <AlertTitle>Weight Summary</AlertTitle>
                        Based on <strong>{selectedOrders.length}</strong>{" "}
                        selected order(s):{" "}
                        <strong>{calculatedTotals.netWeight} KGS</strong> net
                      </Alert>
                    )}
                  </>
                )}

                {tab === "containers" && (
                  <>
                    <TableContainer
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 2,
                      }}
                    >
                      <Table
                        sx={{ minWidth: 760 }}
                        aria-label="Containers table"
                      >
                        <TableHead>
                          <TableRow>
                            {[
                              "Container No.",
                              "Location",
                              "Size",
                              "Type",
                              "Ownership",
                              "Status",
                              "Actions",
                            ].map((h) => (
                              <TableCell key={h} sx={headCellSx}>
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {(values.containers || []).length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={7}
                                align="center"
                                sx={{ py: 4 }}
                              >
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  No containers added. Click "Select from List"
                                  to get started.
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ) : (
                            (values.containers || []).map(
                              (container, index) => (
                                <Fade
                                  in
                                  key={`${container.containerNo || "new"}-${index}`}
                                  timeout={300 * index}
                                >
                                  <TableRow hover>
                                    <TableCell>
                                      {container.containerNo}
                                    </TableCell>
                                    <TableCell>{container.location}</TableCell>
                                    <TableCell>{container.size}</TableCell>
                                    <TableCell>
                                      {container.containerType}
                                    </TableCell>
                                    <TableCell>{container.ownership}</TableCell>
                                    <TableCell>
                                      {container.status || "Available"}
                                    </TableCell>
                                    <TableCell>
                                      <Button
                                        color="error"
                                        variant="contained"
                                        size="small"
                                        onClick={() => removeContainer(index)}
                                      >
                                        Remove
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                </Fade>
                              ),
                            )
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    <LoadingBtn
                      fullWidth
                      startIcon={<AddIcon />}
                      onClick={() => {
                        setContainerModalOpen(true);
                        fetchContainers();
                      }}
                      variant="contained"
                      loading={containersLoading}
                      sx={{
                        mt: 1.5,
                        backgroundColor: teal,
                        color: "white",
                        "&:hover": { backgroundColor: "#0a5553" },
                      }}
                    >
                      {containersLoading ? "Loading..." : "Select from List"}
                    </LoadingBtn>
                    {touched.containers && errors.containers && (
                      <Alert severity="error" sx={{ mt: 1 }}>
                        {errors.containers}
                      </Alert>
                    )}
                  </>
                )}

                {tab === "shipments" && (
                  <>
                    <Box
                      sx={{
                        display: "flex",
                        gap: 2,
                        mb: 2,
                        flexDirection: { xs: "column", sm: "row" },
                      }}
                    >
                      <TextField
                        size="small"
                        sx={{ maxWidth: 800 }}
                        placeholder="Search Item Ref No, Booking Ref or Form No"
                        value={shipmentSearch}
                        onChange={(e) => setShipmentSearch(e.target.value)}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" />
                            </InputAdornment>
                          ),
                        }}
                      />
                      <FormControl size="small" sx={{ minWidth: 220 }}>
                        <InputLabel id="shipment-status-label">
                          Status
                        </InputLabel>
                        <Select
                          labelId="shipment-status-label"
                          label="Status"
                          value={shipmentStatus}
                          onChange={(e) => setShipmentStatus(e.target.value)}
                        >
                          <MenuItem value="">All</MenuItem>
                          {shipmentStatusOptions.map((st) => (
                            <MenuItem key={st} value={st}>
                              {st}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ alignSelf: "center", whiteSpace: "nowrap" }}
                      >
                        {orderRows.length} orders ·{" "}
                        {
                          new Set(
                            filteredShipments.map((s) => s.shippingDetailId),
                          ).size
                        }{" "}
                        items
                      </Typography>
                    </Box>
                    <TableContainer
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 2,
                        maxHeight: 580,
                      }}
                    >
                      <Table
                        stickyHeader
                        sx={{ minWidth: 760 }}
                        aria-label="shipments-by-order-table"
                      >
                        <TableHead>
                          <TableRow>
                            {orderHeaders.map((h, i) => (
                              <TableCell key={i} sx={headCellSx}>
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {orderRows.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={orderHeaders.length}
                                align="center"
                                sx={{ py: 6 }}
                              >
                                <Typography
                                  variant="body1"
                                  color="text.secondary"
                                >
                                  {flatShipments.length === 0
                                    ? "No shipments with container assignments found"
                                    : "No orders match your search or filter"}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ) : (
                            orderRows.map((row) => {
                              const open =
                                expandedOrders.has(row.orderId) ||
                                !!shipmentSearch.trim();
                              return (
                                <React.Fragment key={row.orderId}>
                                  <TableRow
                                    hover
                                    onClick={() => toggleOrder(row.orderId)}
                                    sx={{ cursor: "pointer" }}
                                  >
                                    <TableCell padding="checkbox">
                                      <IconButton size="small">
                                        <ExpandMoreIcon
                                          fontSize="small"
                                          sx={{
                                            transform: open
                                              ? "rotate(180deg)"
                                              : "none",
                                            transition: "transform .2s",
                                          }}
                                        />
                                      </IconButton>
                                    </TableCell>
                                    <TableCell>{row.bookingRef}</TableCell>
                                    <TableCell>
                                      {row.formNo && row.formNo !== "-" ? (
                                        <Link
                                          href={`/orders?search=${encodeURIComponent(row.formNo)}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          underline="hover"
                                          onClick={(e) => e.stopPropagation()}
                                          sx={{
                                            fontWeight: 600,
                                            color: (t) =>
                                              t.palette.mode === "dark"
                                                ? "#8eebe9"
                                                : teal,
                                          }}
                                        >
                                          {row.formNo}
                                        </Link>
                                      ) : (
                                        row.formNo
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      {String(row.pol).substring(0, 15)}
                                    </TableCell>
                                    <TableCell>
                                      {String(row.pod).substring(0, 15)}
                                    </TableCell>
                                    <TableCell>
                                      {String(row.sender).substring(0, 15)}
                                    </TableCell>
                                    <TableCell>
                                      {[...row.receivers]
                                        .join(", ")
                                        .substring(0, 30)}
                                    </TableCell>
                                    <TableCell>{row.items.size}</TableCell>
                                    <TableCell>
                                      <Stack
                                        direction="row"
                                        spacing={0.5}
                                        flexWrap="wrap"
                                        useFlexGap
                                      >
                                        {[...row.containers].map((c) => (
                                          <Chip
                                            key={c}
                                            label={c}
                                            size="small"
                                            variant="outlined"
                                            sx={{
                                              borderColor: orange,
                                              color: orange,
                                            }}
                                          />
                                        ))}
                                      </Stack>
                                    </TableCell>
                                    <TableCell>
                                      {row.weight > 0
                                        ? `${row.weight.toLocaleString()} kg`
                                        : "-"}{" "}
                                      {row.boxes > 0
                                        ? `${row.boxes.toLocaleString()} boxes`
                                        : "-"}
                                    </TableCell>
                                    <TableCell>
                                      {[...row.statuses].map((st) => (
                                        <StatusChip
                                          key={st}
                                          status={st}
                                          eta={fmtEtaDMY(
                                            row.statusEtas.get(st),
                                          )}
                                          size="small"
                                        />
                                      ))}
                                    </TableCell>
                                  </TableRow>
                                  <TableRow>
                                    <TableCell
                                      colSpan={orderHeaders.length}
                                      sx={{
                                        p: 0,
                                        borderBottom: open ? undefined : 0,
                                      }}
                                    >
                                      <Collapse
                                        in={open}
                                        timeout="auto"
                                        unmountOnExit
                                      >
                                        <Box
                                          sx={{
                                            p: 1.5,
                                            bgcolor: "action.hover",
                                          }}
                                        >
                                          <Table size="small">
                                            <TableHead>
                                              <TableRow>
                                                {itemHeaders.map((h) => (
                                                  <TableCell
                                                    key={h}
                                                    sx={headCellSx}
                                                  >
                                                    {h}
                                                  </TableCell>
                                                ))}
                                              </TableRow>
                                            </TableHead>
                                            <TableBody>
                                              {row.shipments.map((shipment) => (
                                                <TableRow
                                                  key={`${shipment.shippingDetailId}-${shipment.containerCid}`}
                                                >
                                                  <TableCell>
                                                    {shipment.itemRef}
                                                  </TableCell>
                                                  <TableCell>
                                                    <Typography
                                                      variant="body2"
                                                      fontWeight="medium"
                                                    >
                                                      {shipment.category}
                                                    </Typography>
                                                    <Typography
                                                      variant="caption"
                                                      color="text.secondary"
                                                    >
                                                      {shipment.subcategory}
                                                    </Typography>
                                                  </TableCell>
                                                  <TableCell>
                                                    {String(
                                                      shipment.receiverName ??
                                                        "-",
                                                    ).substring(0, 15)}
                                                  </TableCell>
                                                  <TableCell>
                                                    <Chip
                                                      label={
                                                        shipment.containerNumber
                                                      }
                                                      size="small"
                                                      variant="outlined"
                                                      sx={{
                                                        borderColor: orange,
                                                        color: orange,
                                                      }}
                                                    />
                                                  </TableCell>
                                                  <TableCell>
                                                    {shipment.assignWeight > 0
                                                      ? `${shipment.assignWeight.toLocaleString()} kg`
                                                      : "-"}{" "}
                                                    {shipment.assignBoxes > 0
                                                      ? `${shipment.assignBoxes.toLocaleString()} ${shipment.type}`
                                                      : "-"}
                                                  </TableCell>
                                                  <TableCell>
                                                    <StatusChip
                                                      status={
                                                        shipment.receiverStatus
                                                      }
                                                      eta={fmtEtaDMY(
                                                        shipment.itemEta,
                                                      )}
                                                      size="small"
                                                    />
                                                  </TableCell>
                                                  <TableCell>
                                                    <Button
                                                      color="error"
                                                      variant="contained"
                                                      size="small"
                                                      onClick={() =>
                                                        handleRemoveShipment(
                                                          shipment,
                                                        )
                                                      }
                                                    >
                                                      Remove
                                                    </Button>
                                                  </TableCell>
                                                </TableRow>
                                              ))}
                                            </TableBody>
                                          </Table>
                                        </Box>
                                      </Collapse>
                                    </TableCell>
                                  </TableRow>
                                </React.Fragment>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </>
                )}
                {tab === "billing" && canViewJobDetails && (
                  <>
                    {mode !== "edit" ? (
                      <Typography color="text.secondary">
                        Save the consignment first to see its Finance and
                        invoices.
                      </Typography>
                    ) : (
                      <Stack spacing={3}>
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1.5,
                            }}
                          >
                            <Box
                              sx={{
                                width: 36,
                                height: 36,
                                borderRadius: "50%",
                                bgcolor: FIN.tealLight,
                                display: "grid",
                                placeItems: "center",
                              }}
                            >
                              💰
                            </Box>
                            <Typography
                              variant="h6"
                              fontWeight={700}
                              color={tealText}
                            >
                              Finance
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "flex-end",
                              gap: 0.5,
                            }}
                          >
                            <LoadingBtn
                              size="small"
                              variant="outlined"
                              onClick={() => fetchBilling(true)}
                              loading={billingSyncing}
                              disabled={billingLoading}
                              startIcon={<UpdateIcon />}
                              sx={{
                                borderColor: teal,
                                color: (t) =>
                                  t.palette.mode === "dark" ? "#8eebe9" : teal,
                              }}
                            >
                              Sync Zoho
                            </LoadingBtn>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Last synced:{" "}
                              {lastSync
                                ? `${dayjs(lastSync.at).format("MMM DD, YYYY hh:mm A")}${
                                    lastSync.by ? ` by ${lastSync.by}` : ""
                                  }`
                                : "N/A"}
                            </Typography>
                          </Box>
                        </Box>

                        {billingRows.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            {billingLoading || billingSyncing
                              ? "Loading billing data..."
                              : "No invoices or bills found for this consignment. Click Sync Zoho to fetch them."}
                          </Typography>
                        ) : (
                          <>
                            {billingTotals.missing > 0 ? (
                              <Alert severity="warning">
                                {billingTotals.missing} order(s) have documents
                                without an exchange rate. Click "Sync Zoho" to
                                load it.
                              </Alert>
                            ) : (
                              financeCards()
                            )}

                            <Divider />

                            <Box
                              sx={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 1,
                              }}
                            >
                              <ToggleButtonGroup
                                size="small"
                                exclusive
                                value={financeView}
                                onChange={(_, v) => v && setFinanceView(v)}
                              >
                                <ToggleButton
                                  value="invoices"
                                  sx={{ textTransform: "none", px: 2.5 }}
                                >
                                  Invoices ({allInvoices.length})
                                </ToggleButton>
                                <ToggleButton
                                  value="bills"
                                  sx={{ textTransform: "none", px: 2.5 }}
                                >
                                  Bills ({allBills.length})
                                </ToggleButton>
                              </ToggleButtonGroup>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                Click a form number to collapse or expand. Void
                                documents are excluded from totals.
                              </Typography>
                            </Box>

                            {financeView === "invoices"
                              ? financeTable(
                                  allInvoices,
                                  "Customer",
                                  "customer",
                                  "Invoice",
                                )
                              : financeTable(
                                  allBills,
                                  "Vendor",
                                  "vendor",
                                  "Bill",
                                )}
                          </>
                        )}
                      </Stack>
                    )}
                  </>
                )}
                {tab === "documents" && (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(240px, 1fr))",
                      gap: 2,
                    }}
                  >
                    {documents.map((doc) => (
                      <Box
                        key={doc.title}
                        sx={{
                          border: 1,
                          borderColor: "divider",
                          borderRadius: 2.5,
                          p: 2,
                          display: "flex",
                          flexDirection: "column",
                          gap: 0.75,
                        }}
                      >
                        <Box
                          sx={{
                            width: 38,
                            height: 38,
                            borderRadius: 2,
                            bgcolor: alpha(orange, 0.14),
                            display: "grid",
                            placeItems: "center",
                            fontSize: 19,
                          }}
                        >
                          {doc.icon}
                        </Box>
                        <Typography sx={{ fontWeight: 600, fontSize: 15 }}>
                          {doc.title}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ flex: 1, mb: 1 }}
                        >
                          {doc.text}
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1 }}>
                          <LoadingBtn
                            variant="outlined"
                            size="small"
                            loading={busyAction === `${doc.title}-preview`}
                            onClick={() =>
                              runAction(`${doc.title}-preview`, () =>
                                doc.run("preview"),
                              )
                            }
                            disabled={
                              saving ||
                              !!busyAction ||
                              !values.consignment_number
                            }
                            sx={outlineBtn}
                            fullWidth
                          >
                            Preview
                          </LoadingBtn>
                          <LoadingBtn
                            variant="contained"
                            size="small"
                            loading={busyAction === `${doc.title}-download`}
                            onClick={() =>
                              runAction(`${doc.title}-download`, () =>
                                doc.run("download"),
                              )
                            }
                            disabled={
                              saving ||
                              !!busyAction ||
                              !values.consignment_number
                            }
                            sx={{
                              backgroundColor: orange,
                              "&:hover": { backgroundColor: "#e65100" },
                            }}
                            fullWidth
                          >
                            Download
                          </LoadingBtn>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}
                {tab === "attachments" && (
                  <Stack spacing={2}>
                    <Box
                      sx={{
                        border: 2,
                        borderStyle: "dashed",
                        borderColor: "divider",
                        borderRadius: 2,
                        p: 3,
                        textAlign: "center",
                      }}
                    >
                      <CloudUploadOutlinedIcon
                        sx={{ fontSize: 40, color: orange }}
                      />
                      <Typography sx={{ fontWeight: 600, mt: 0.5 }}>
                        Upload consignment documents
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1.5 }}
                      >
                        Images, PDF, Word or Excel · max 5 MB each · up to 5
                        files at a time
                      </Typography>
                      <Button
                        component="label"
                        variant="outlined"
                        sx={outlineBtn}
                      >
                        Choose Files
                        <input
                          hidden
                          multiple
                          type="file"
                          accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx"
                          onChange={handleFilesSelected}
                        />
                      </Button>
                    </Box>

                    {pendingFiles.length > 0 && (
                      <Box>
                        <Typography sx={{ fontWeight: 600, mb: 1 }}>
                          Ready to upload ({pendingFiles.length})
                        </Typography>
                        <List dense disablePadding>
                          {pendingFiles.map((f, i) => (
                            <ListItem
                              key={`${f.name}-${i}`}
                              secondaryAction={
                                <IconButton
                                  size="small"
                                  onClick={() => removePendingFile(i)}
                                >
                                  <DeleteIconMui fontSize="small" />
                                </IconButton>
                              }
                            >
                              <ListItemIcon sx={{ minWidth: 36 }}>
                                <InsertDriveFileOutlinedIcon fontSize="small" />
                              </ListItemIcon>
                              <ListItemText
                                primary={f.name}
                                secondary={`${(f.size / 1024).toFixed(0)} KB`}
                              />
                            </ListItem>
                          ))}
                        </List>
                        {mode === "edit" ? (
                          <LoadingBtn
                            variant="contained"
                            loading={uploading}
                            onClick={uploadPendingFiles}
                            sx={{
                              mt: 1,
                              backgroundColor: teal,
                              "&:hover": { backgroundColor: "#0a5553" },
                            }}
                          >
                            Upload {pendingFiles.length} file(s)
                          </LoadingBtn>
                        ) : (
                          <Alert severity="info" sx={{ mt: 1 }}>
                            These files will be uploaded when you click "Add
                            Consignment".
                          </Alert>
                        )}
                      </Box>
                    )}

                    {mode === "edit" && (
                      <TableContainer
                        sx={{
                          border: 1,
                          borderColor: "divider",
                          borderRadius: 2,
                        }}
                      >
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              {[
                                "File",
                                "Uploaded By",
                                "Uploaded At",
                                "Actions",
                              ].map((h) => (
                                <TableCell key={h} sx={headCellSx}>
                                  {h}
                                </TableCell>
                              ))}
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {attachments.length === 0 ? (
                              <TableRow>
                                <TableCell
                                  colSpan={4}
                                  align="center"
                                  sx={{ py: 4 }}
                                >
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    No attachments uploaded yet.
                                  </Typography>
                                </TableCell>
                              </TableRow>
                            ) : (
                              attachments.map((a) => (
                                <TableRow hover key={a.id}>
                                  <TableCell>
                                    <Box
                                      sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1,
                                      }}
                                    >
                                      <InsertDriveFileOutlinedIcon
                                        fontSize="small"
                                        sx={{ color: orange }}
                                      />
                                      {fileDisplayName(a)}
                                    </Box>
                                  </TableCell>
                                  <TableCell>{a.created_by}</TableCell>
                                  <TableCell>
                                    {dayjs(a.created_at).format(
                                      "MMM DD, YYYY HH:mm",
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      size="small"
                                      startIcon={<OpenInNewIcon />}
                                      onClick={() =>
                                        window.open(a.view_url, "_blank")
                                      }
                                      sx={{ mr: 1 }}
                                    >
                                      View
                                    </Button>
                                    <Button
                                      size="small"
                                      color="error"
                                      variant="contained"
                                      onClick={() => deleteAttachment(a)}
                                    >
                                      Delete
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Stack>
                )}
              </Box>

              <Box
                sx={{
                  position: "sticky",
                  bottom: 0,
                  zIndex: 2,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 1.25,
                  px: 2,
                  py: 1.5,
                  mt: 2,
                  bgcolor: "background.paper",
                  borderTop: 1,
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <Button
                  variant="outlined"
                  onClick={resetForm}
                  sx={{
                    borderColor: "divider",
                    color: "text.secondary",
                    "&:hover": { borderColor: "text.secondary" },
                  }}
                >
                  Reset
                </Button>
                <LoadingBtn
                  type="submit"
                  variant="contained"
                  loading={saving}
                  disabled={!!busyAction}
                  sx={{
                    backgroundColor: orange,
                    color: "white",
                    px: 4,
                    "&:hover": { backgroundColor: "#e65100" },
                  }}
                >
                  {saving
                    ? "Saving..."
                    : mode === "edit"
                      ? "Update Consignment"
                      : "Add Consignment"}
                </LoadingBtn>
              </Box>

              <Dialog
                open={containerModalOpen}
                onClose={() => setContainerModalOpen(false)}
                maxWidth="xl"
                fullWidth
              >
                <DialogContent>
                  {containersLoading ? (
                    <Typography>Loading containers...</Typography>
                  ) : (
                    <ContainerModule
                      isConsignment={true}
                      containers={containers || []}
                      selectedContainers={selectedContainers || []}
                      onToggle={handleContainerToggle}
                    />
                  )}
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setContainerModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={addSelectedContainers}
                    disabled={(selectedContainers || []).length === 0}
                    variant="contained"
                  >
                    Add Selected ({(selectedContainers || []).length})
                  </Button>
                </DialogActions>
              </Dialog>
              <Dialog
                open={Boolean(previewDoc)}
                onClose={closePreview}
                maxWidth="lg"
                fullWidth
              >
                {previewDoc && (
                  <>
                    <DialogTitle>
                      {previewDoc.kind} Preview · {previewDoc.doc.number}
                    </DialogTitle>
                    <DialogContent dividers sx={{ p: 0 }}>
                      <iframe
                        title="document-preview"
                        src={previewDoc.url}
                        style={{ width: "100%", height: "75vh", border: 0 }}
                      />
                    </DialogContent>
                    <DialogActions>
                      <Button onClick={closePreview}>Close</Button>
                    </DialogActions>
                  </>
                )}
              </Dialog>
              <Dialog
                open={hblModalOpen}
                onClose={() => !busyAction && setHblModalOpen(false)}
                maxWidth="md"
                fullWidth
              >
                <DialogTitle>House Bill of Lading</DialogTitle>
                <DialogContent>
                  <Stack spacing={2} sx={{ mt: 1 }}>
                    <FormControl fullWidth>
                      <InputLabel id="hbl-company-label">Company</InputLabel>
                      <Select
                        labelId="hbl-company-label"
                        label="Company"
                        value={hblCompanyId}
                        onChange={(e) => setHblCompanyId(e.target.value)}
                      >
                        {[...(companies || [])].reverse().map((c) => (
                          <MenuItem key={c.id} value={c.id}>
                            {c.company}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <FormControl fullWidth>
                      <InputLabel id="hbl-order-label">
                        Order Form Number
                      </InputLabel>
                      <Select
                        labelId="hbl-order-label"
                        label="Order Form Number"
                        value={hblOrderId}
                        onChange={(e) => {
                          setHblOrderId(e.target.value);
                          setHblItemId("all");
                        }}
                      >
                        {hblOrderOptions.map((o) => (
                          <MenuItem key={o.value} value={o.value}>
                            {o.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth disabled={!hblOrderId}>
                      <InputLabel id="hbl-item-label">Order Item</InputLabel>
                      <Select
                        labelId="hbl-item-label"
                        label="Order Item"
                        value={hblItemId}
                        onChange={(e) => setHblItemId(e.target.value)}
                      >
                        <MenuItem value="all">All Items</MenuItem>
                        {hblItemOptions.map((o) => (
                          <MenuItem key={o.value} value={o.value}>
                            {o.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <RichTextEditor
                      label="Custom text (optional)"
                      helperText="Appears below the goods description, above the container list, on every page of the HBL"
                      value={hblCustomText}
                      onChange={setHblCustomText}
                      disabled={!!busyAction}
                    />
                  </Stack>
                </DialogContent>
                <DialogActions>
                  <Button
                    onClick={() => setHblModalOpen(false)}
                    disabled={!!busyAction}
                  >
                    Cancel
                  </Button>
                  <LoadingBtn
                    variant="outlined"
                    onClick={() => hblOutput(true, "preview")}
                    disabled={!hblCompanyId || !!busyAction}
                    loading={busyAction === "hbl-all-preview"}
                    sx={outlineBtn}
                  >
                    Preview All
                  </LoadingBtn>
                  <LoadingBtn
                    variant="outlined"
                    onClick={() => hblOutput(true, "download")}
                    disabled={!hblCompanyId || !!busyAction}
                    loading={busyAction === "hbl-all-download"}
                    sx={outlineBtn}
                  >
                    Download All
                  </LoadingBtn>
                  <LoadingBtn
                    variant="contained"
                    onClick={() => hblOutput(false, "preview")}
                    disabled={!hblCompanyId || !hblOrderId || !!busyAction}
                    loading={busyAction === "hbl-one-preview"}
                    sx={{
                      backgroundColor: orange,
                      "&:hover": { backgroundColor: "#e65100" },
                    }}
                  >
                    Preview
                  </LoadingBtn>
                  <LoadingBtn
                    variant="contained"
                    onClick={() => hblOutput(false, "download")}
                    disabled={!hblCompanyId || !hblOrderId || !!busyAction}
                    loading={busyAction === "hbl-one-download"}
                    sx={{
                      backgroundColor: orange,
                      "&:hover": { backgroundColor: "#e65100" },
                    }}
                  >
                    Download
                  </LoadingBtn>
                </DialogActions>
              </Dialog>
              <Dialog
                open={Boolean(docPreview)}
                onClose={closeDoc}
                maxWidth="lg"
                fullWidth
              >
                <DialogTitle
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography fontWeight={700}>
                    {docPreview?.heading}
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <LoadingBtn
                      variant="contained"
                      size="small"
                      loading={docDownloading}
                      startIcon={<DownloadIcon />}
                      onClick={() => downloadDoc(docPreview)}
                      sx={{
                        backgroundColor: orange,
                        "&:hover": { backgroundColor: "#e65100" },
                      }}
                    >
                      Download
                    </LoadingBtn>
                    <IconButton onClick={closeDoc}>
                      <CloseIcon />
                    </IconButton>
                  </Box>
                </DialogTitle>
                <DialogContent
                  dividers
                  sx={{
                    p: 0,
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#2f3b52" : "#e9e9e9",
                  }}
                >
                  {docPreview && (
                    <iframe
                      title="document-preview"
                      src={`${docPreview.url}#view=FitH`}
                      style={{ width: "100%", height: "75vh", border: 0 }}
                    />
                  )}
                </DialogContent>
              </Dialog>
              <Dialog
                open={mblModalOpen}
                onClose={() => !busyAction && setMblModalOpen(false)}
                maxWidth="md"
                fullWidth
              >
                <DialogTitle>Master Bill of Lading</DialogTitle>
                <DialogContent>
                  <Stack spacing={2} sx={{ mt: 1 }}>
                    <FormControl fullWidth>
                      <InputLabel id="mbl-company-label">Company</InputLabel>
                      <Select
                        labelId="mbl-company-label"
                        label="Company"
                        value={mblCompanyId}
                        onChange={(e) => setMblCompanyId(e.target.value)}
                      >
                        {[...(companies || [])].reverse().map((c) => (
                          <MenuItem key={c.id} value={c.id}>
                            {c.company}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <FormControl fullWidth>
                      <InputLabel id="mbl-variant-label">Variant</InputLabel>
                      <Select
                        labelId="mbl-variant-label"
                        label="Variant"
                        value={mblVariant}
                        onChange={(e) => setMblVariant(e.target.value)}
                      >
                        <MenuItem value="original">Original</MenuItem>
                        <MenuItem value="copy">Copy</MenuItem>
                        <MenuItem value="certified">
                          Certified True Copy
                        </MenuItem>
                      </Select>
                    </FormControl>
                    <RichTextEditor
                      label="Custom text (optional)"
                      helperText="Shown between the Shipped on Board line and the container count, on every item page"
                      value={mblCustomText}
                      onChange={setMblCustomText}
                      disabled={!!busyAction}
                    />
                  </Stack>
                </DialogContent>
                <DialogActions>
                  <Button
                    onClick={() => setMblModalOpen(false)}
                    disabled={!!busyAction}
                  >
                    Cancel
                  </Button>
                  <LoadingBtn
                    variant="outlined"
                    onClick={() => mblOutput("preview")}
                    disabled={!mblCompanyId || !!busyAction}
                    loading={busyAction === "mbl-preview"}
                    sx={outlineBtn}
                  >
                    Preview
                  </LoadingBtn>
                  <LoadingBtn
                    variant="contained"
                    onClick={() => mblOutput("download")}
                    disabled={!mblCompanyId || !!busyAction}
                    loading={busyAction === "mbl-download"}
                    sx={{
                      backgroundColor: orange,
                      "&:hover": { backgroundColor: "#e65100" },
                    }}
                  >
                    Download
                  </LoadingBtn>
                </DialogActions>
              </Dialog>
            </form>
          </Box>
        </Slide>
      </Box>
    </LocalizationProvider>
  );
};
export default ConsignmentPage;
