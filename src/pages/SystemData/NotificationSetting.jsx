import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  Button,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Divider,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import DialogActions from "@mui/material/DialogActions";
import DialogContentText from "@mui/material/DialogContentText";
import ScheduleIcon from "@mui/icons-material/Schedule";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import MarkEmailUnreadOutlinedIcon from "@mui/icons-material/MarkEmailUnreadOutlined";
import { toast } from "react-toastify";
import { api } from "../../api";
import {
  EMAIL_TEMPLATES,
  TEMPLATE_BY_EMAIL_TYPE,
  KYC_TEMPLATE_BY_COMPANY,
} from "../../constants/emailTemplate";

const TABS = [
  {
    index: 0,
    key: "emails",
    label: "Emails",
    batchKey: "emails",
    endpoint: "api/notifications",
  },
  {
    index: 1,
    key: "subscriptions",
    label: "Subscriptions",
    endpoint: "api/notifications/subscriptions",
  },
  {
    index: 2,
    key: "kyc",
    label: "KYC Emails",
    batchKey: "kyc",
    endpoint: "api/kyc/emails",
    resendEndpoint: "api/kyc/emails",
    deleteEndpoint: "api/kyc/emails",
  },
  {
    index: 3,
    key: "signing",
    label: "Signing Emails",
    batchKey: "signing",
    endpoint: "api/notifications/signing-emails",
    resendEndpoint: "api/notifications/signing-emails",
    deleteEndpoint: "api/notifications/signing-emails",
  },
  {
    index: 4,
    key: "invoice",
    label: "Invoice Emails",
    batchKey: "invoice",
    endpoint: "api/notifications/invoice-emails",
    resendEndpoint: "api/notifications/invoice-emails",
    deleteEndpoint: "api/notifications/invoice-emails",
  },
  {
    index: 5,
    key: "report",
    label: "Report Emails",
    endpoint: "api/notifications/report-emails",
    resendEndpoint: "api/notifications/report-emails",
    deleteEndpoint: "api/notifications/report-emails",
  },
];

const HIDDEN_COLUMNS = new Set([
  "id",
  "total_qty",
  "total_weight",
  "sender_name",
  "company",
  "company_logo_url",
  "subject",
  "message",
  "items",
  "item_status",
  "recipient_id",
  "public_ref",
  "party_uuid",
  "order_id",
]);
const DATE_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "sent_at",
  "booking_submitted_at",
  "submitted_at",
  "report_day",
]);

const EMAIL_STATUS_COLORS = {
  sent: {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  pending: {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00"),
  },
  failed: {
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
    text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
  },
  processing: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e3f2fd"),
    text: (t) => (t.palette.mode === "dark" ? "#8ebaeb" : "#1565c0"),
  },
  skipped: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

const COMPANY_COLORS = {
  RGSL: {
    bg: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e6f3f1"),
    text: (t) => (t.palette.mode === "dark" ? "#90eadf" : "#0f4f47"),
  },
  MF: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#eef0fb"),
    text: (t) => (t.palette.mode === "dark" ? "#979de3" : "#1a2060"),
  },
  CAS: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e8eef5"),
    text: (t) => (t.palette.mode === "dark" ? "#8ebdeb" : "#03182d"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

const EMAIL_TYPE_COLORS = {
  order_created: {
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#ede7f6"),
    text: (t) => (t.palette.mode === "dark" ? "#ad96e3" : "#512da8"),
  },
  order_update: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    text: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
  },
  order_status_update: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    text: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
  },
  container_assigned: {
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
    text: (t) => (t.palette.mode === "dark" ? "#cf90ea" : "#7b1fa2"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

const RECIPIENT_TYPE_COLORS = {
  receiver: {
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#fce4ec"),
    text: (t) => (t.palette.mode === "dark" ? "#eb8eb3" : "#c2185b"),
  },
  sender: {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#f1f8e9"),
    text: (t) => (t.palette.mode === "dark" ? "#bbdc9d" : "#689f38"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

const getColors = (map, key) => map[key] || map.default;

const formatLabel = (key) => {
  if (!key) return "";
  return String(key)
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

const formatDate = (val) => {
  if (!val) return "-";
  const d = new Date(val);
  return isNaN(d.getTime()) ? val : d.toLocaleString();
};

const FORM_BASE_URL = import.meta.env.VITE_FORM_URL || "http://localhost:5174";
const KYC_PATH_BY_COMPANY = { RGSL: "rgsl", MF: "mf", CAS: "cas" };

const STATUS_ACTION_LINKS = {
  "order created": {
    recipientType: "sender",
    heading: "Want to schedule your drop-off?",
    links: [
      {
        path: "drop-off-request",
        text: "Schedule Drop-off",
        description:
          "Choose a pickup date and zone so we can collect your shipment from your address.",
      },
    ],
  },
  "shipment delivered": {
    recipientType: "receiver",
    heading: "Your shipment has arrived. What would you like to do next?",
    links: [
      {
        path: "purchase-storage",
        text: "Arrange Storage",
        description:
          "Need more time before collecting? Request storage space for your goods.",
      },
      {
        path: "request-delivery",
        text: "Request Delivery",
        description:
          "Want it brought to you? Request delivery to your address.",
      },
    ],
  },
};

const buildActionLinksHtml = (statusLabel, itemRef, recipientType) => {
  const config =
    STATUS_ACTION_LINKS[
      String(statusLabel || "")
        .trim()
        .toLowerCase()
    ];

  if (!config) return "";

  if (
    !config ||
    config.recipientType !== String(recipientType || "").toLowerCase()
  ) {
    return "";
  }

  const width = Math.floor(100 / config.links.length);
  const cells = config.links
    .map(
      (link) =>
        `<td style="vertical-align:top;width:${width}%;padding:0 10px 0 0"><p style="margin:0 0 6px;font-size:13px;color:#475569">${link.description}</p><a class="cta" style="margin:0" href="${FORM_BASE_URL}/${link.path}/${encodeURIComponent(itemRef)}" target="_blank" rel="noopener noreferrer">${link.text}</a></td>`,
    )
    .join("");

  return `<div style="margin-top:18px"><p style="margin:0;font-weight:700;color:#0f172a">${config.heading}</p><table role="presentation" style="width:100%;margin-top:14px;border-collapse:collapse"><tr>${cells}</tr></table></div>`;
};

const resolveStatusLabel = (row) =>
  row.email_type === "order_created"
    ? "Order Created"
    : row.item_status ||
      row.status_label ||
      formatLabel(row.email_type || "Status Update");

const buildTemplateData = (row) => {
  const label = resolveStatusLabel(row);
  const isCreatedEmail = row.email_type === "order_created";
  const isCreatedLabel = label.toLowerCase() === "order created";

  return {
    recipientName: row.recipient_name || "Customer",
    statusLabel: label,
    statusMsg:
      "Sample message — the exact wording is generated when the email is sent.",
    refId: row.tracking_id || "—",
    orderId: row.order_form_no || "—",
    route: "Sample Route (e.g. Dubai, UAE → Karachi, PK)",
    eta: "Sample ETA",
    lastUpdated: formatDate(row.created_at),
    year: new Date().getFullYear(),
    trackLink: `https://trackorder.royalgulfshipping.com/?ref=${encodeURIComponent(row.tracking_id || "")}`,
    actionLinks:
      isCreatedEmail === isCreatedLabel
        ? buildActionLinksHtml(
            label,
            row.tracking_id || "—",
            row.recipient_type,
          )
        : "",
  };
};

const buildKycTemplateData = (row) => ({
  recipientName: row.customer_name || "Valued Customer",
  formUrl:
    KYC_PATH_BY_COMPANY[row.company] && row.customer_id && row.form_token
      ? `${FORM_BASE_URL}/${KYC_PATH_BY_COMPANY[row.company]}/${row.customer_id}/${row.form_token}`
      : "#",
  year: new Date().getFullYear(),
});

const buildItemsSectionHtml = (items) => {
  if (!Array.isArray(items) || items.length === 0) return "";
  const rows = items
    .map(
      (it) => `
        <tr>
          <td>${it.category || "—"}</td>
          <td>${it.subcategory || "—"}</td>
          <td>${it.type || "—"}</td>
          <td>${it.qty ?? "—"}</td>
          <td>${it.weight ?? "—"} KG</td>
          <td>${it.placeOfLoading || "—"}</td>
          <td>${it.placeOfDestination || "—"}</td>
        </tr>`,
    )
    .join("");
  return `<div class="info-box" style="margin-top: 16px;">
      <div class="info-title"><i class="fas fa-boxes-stacked"></i> Items</div>
      <table class="items-table" role="presentation">
        <thead><tr><th>Category</th><th>Subcategory</th><th>Type</th><th>Qty</th><th>Weight</th><th>Loading</th><th>Destination</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
};

const buildConfirmationTemplateData = (row) => ({
  recipientName: row.recipient_name || "Customer",
  introText: `${row.company || "Royal Gulf Shipping & Logistics"} has prepared a booking confirmation in which you are named as the ${row.party_type === "sender" ? "sender" : "receiver"}${
    (row.party_type === "sender" ? row.receiver_name : row.sender_name)
      ? `, ${row.party_type === "sender" ? "shipping to" : "receiving from"} ${row.party_type === "sender" ? row.receiver_name : row.sender_name}`
      : ""
  }. Please review the details below and complete your form using the button.`,
  messageSection: row.message
    ? `<div class="info-box" style="margin-top:0;margin-bottom:24px"><p style="margin:0;white-space:pre-line">${row.message}</p></div>`
    : "",
  companyName:
    row.company || row.company_name || "Royal Gulf Shipping & Logistics",
  companyLogo:
    row.company_logo_url ||
    "https://royalgulfshipping.com/wp-content/uploads/2025/09/royalgulflogo-1.jpeg",
  subject: row.subject || "Order Confirmation",
  message: row.message || "Sample message — actual content shown at send time.",
  mode: row.mode || "—",
  totalQty: row.total_qty ?? "—",
  totalWeight: row.total_weight ?? "—",
  lastUpdated: formatDate(row.created_at),
  itemsSection: buildItemsSectionHtml(row.items),
  viewLink:
    row.form_id && row.party_uuid
      ? `${FORM_BASE_URL}/booking-confirmation/${row.party_uuid}/${row.party_type}`
      : "#",
  year: new Date().getFullYear(),
});

const buildInvoiceTemplateData = (row) => ({
  recipientName: row.recipient_name || "Valued Customer",
  invoiceId: row.invoice_id || "—",
  itemRef: row.item_ref || "—",
  amount: row.amount ? ` AED ${row.amount}` : "—",
  invoiceLink:
    row.public_ref || row.invoice_id
      ? `${FORM_BASE_URL}/invoice-payment/${encodeURIComponent(row.public_ref || row.invoice_id)}`
      : "#",
  lastUpdated: formatDate(row.created_at),
  year: new Date().getFullYear(),
});

const renderTemplate = (templateKey, data) => {
  const template = EMAIL_TEMPLATES[templateKey];
  if (!template) return null;
  return template
    .replace("<head>", '<head><base target="_blank">')
    .replace(/{{\s*(\w+)\s*}}/g, (_, key) =>
      data[key] !== undefined && data[key] !== null ? String(data[key]) : "",
    );
};

const BATCH_SIZE = 20;
const PAUSE_MINUTES = 15;

const QUEUE_DESCRIPTIONS = {
  emails: "Order and shipment status notifications",
  kyc: "KYC form request emails to customers",
  confirmation: "Booking confirmation emails with OTP",
  invoice: "Invoice payment emails",
  signing: "Document signing emails with secure link and verification code",
};

const formatDuration = (totalMinutes) => {
  if (totalMinutes < 1) return "less than a minute";
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
};

const DetailRow = ({ icon, label, value }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1.25 }}>
    <Box sx={{ color: "#f58220", display: "flex" }}>{icon}</Box>
    <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
      {label}
    </Typography>
    <Typography variant="body2" sx={{ fontWeight: 600 }}>
      {value}
    </Typography>
  </Box>
);

const NotificationSettings = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sendingId, setSendingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [previewRow, setPreviewRow] = useState(null);
  const [detailsRow, setDetailsRow] = useState(null);
  const [batch, setBatch] = useState({ pending: 0, job: null });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);
  const [reportDetail, setReportDetail] = useState(null);
  const [reportView, setReportView] = useState("email");

  const currentTab = TABS[activeTab];
  const isEmailsTab = currentTab.key === "emails";
  const isKycTab = currentTab.key === "kyc";
  const isConfirmationTab = currentTab.key === "confirmation";
  const isInvoiceTab = currentTab.key === "invoice";
  const isSigningTab = currentTab.key === "signing";
  const isReportTab = currentTab.key === "report";
  const hasRowActions =
    isEmailsTab ||
    isKycTab ||
    isConfirmationTab ||
    isInvoiceTab ||
    isReportTab ||
    isSigningTab;

  const batchKey = currentTab.batchKey;
  const batchRunning = batch.job?.status === "running";
  const totalBatches = Math.ceil(batch.pending / BATCH_SIZE);
  const estimatedMinutes =
    Math.max(totalBatches - 1, 0) * PAUSE_MINUTES + (batch.pending * 1) / 60;

  useEffect(() => {
    fetchData(currentTab);
    setSearch("");
    setStatusFilter("all");
    setPage(0);
  }, [activeTab]);

  useEffect(() => {
    setPage(0);
  }, [search, statusFilter]);

  useEffect(() => {
    setReportDetail(null);
    setReportView("email");
    if (!previewRow || (!isReportTab && !isSigningTab)) return;
    let cancelled = false;
    api
      .get(`${currentTab.endpoint}/${previewRow.id}`)
      .then(({ data }) => {
        if (!cancelled && data.success) setReportDetail(data);
      })
      .catch(() => toast.error("Failed to load the email preview"));
    return () => {
      cancelled = true;
    };
  }, [previewRow]);

  const downloadReportPdf = async (file) => {
    try {
      const res = await api.get(
        `${currentTab.endpoint}/${previewRow.id}/attachments/${file.id}/pdf`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.file_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download the PDF");
    }
  };

  const handleChangePage = (_, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const fetchData = async (tab) => {
    setLoading(true);
    setError(null);
    setRows([]);
    try {
      const res = await api.get(tab.endpoint);
      const payload = res.data;

      if (!payload?.success) {
        throw new Error(payload?.message || payload?.error || "API error");
      }

      setRows(payload.notifications || []);
    } catch (err) {
      if (err.response?.status === 404) {
        setRows([]);
      } else {
        setError(
          err.response?.data?.message || err.message || "Failed to load data",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const mergeRow = (rowId, updatedRow) => {
    if (!updatedRow) return;
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, ...updatedRow } : r)),
    );
  };

  const handleResend = async (rowId) => {
    setSendingId(rowId);
    try {
      const base = currentTab.resendEndpoint || currentTab.endpoint;
      const res = await api.post(`${base}/${rowId}/resend`);
      if (res.data?.success) {
        mergeRow(
          rowId,
          res.data.row || { status: "sent", sent_at: new Date().toISOString() },
        );
        toast.success("Email sent");
      } else {
        mergeRow(rowId, res.data?.row);
        throw new Error(res.data?.message || "Failed to send");
      }
    } catch (err) {
      mergeRow(rowId, err.response?.data?.row);
      toast.error(
        err.response?.data?.message || err.message || "Failed to send email",
      );
    } finally {
      setSendingId(null);
    }
  };

  const fetchBatchStatus = async (key, { refreshRows = false } = {}) => {
    try {
      const { data } = await api.get(`api/notifications/batch/${key}/status`);
      if (data.success) {
        setBatch({ pending: data.pending, job: data.job });
        if (refreshRows) {
          const res = await api.get(currentTab.endpoint);
          if (res.data?.success) setRows(res.data.notifications || []);
        }
      }
    } catch {
      /* ignore polling errors */
    }
  };

  useEffect(() => {
    setBatch({ pending: 0, job: null });
    if (!batchKey) return;
    fetchBatchStatus(batchKey);
  }, [activeTab]);

  useEffect(() => {
    if (!batchKey || !batchRunning) return;
    const t = setInterval(
      () => fetchBatchStatus(batchKey, { refreshRows: true }),
      15000,
    );
    return () => clearInterval(t);
  }, [batchKey, batchRunning, activeTab]);

  const handleStartBatch = async () => {
    setBatchBusy(true);
    try {
      const { data } = await api.post(
        `api/notifications/batch/${batchKey}/start`,
      );
      toast.success(data.message || "Batch sending started");
      setConfirmOpen(false);
      await fetchBatchStatus(batchKey);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to start batch");
    } finally {
      setBatchBusy(false);
    }
  };

  const handleStopBatch = async () => {
    setBatchBusy(true);
    try {
      const { data } = await api.post(
        `api/notifications/batch/${batchKey}/stop`,
      );
      toast.success(data.message);
      await fetchBatchStatus(batchKey);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to stop batch");
    } finally {
      setBatchBusy(false);
    }
  };

  const columns = useMemo(
    () =>
      rows.length > 0
        ? Object.keys(rows[0]).filter((k) => !HIDDEN_COLUMNS.has(k))
        : [],
    [rows],
  );

  const filteredRows = useMemo(() => {
    let result = rows;

    if (isEmailsTab && statusFilter === "sent") {
      result = result.filter((r) => String(r.status).toLowerCase() === "sent");
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((row) =>
        Object.values(row).some(
          (v) =>
            v !== null &&
            v !== undefined &&
            String(v).toLowerCase().includes(q),
        ),
      );
    }

    return result;
  }, [rows, search, statusFilter, isEmailsTab]);

  const paginatedRows = useMemo(
    () =>
      filteredRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredRows, page, rowsPerPage],
  );

  const renderCell = (row, col) => {
    const value = row[col];

    if (DATE_COLUMNS.has(col)) {
      return (
        <Typography variant="body2" color="text.secondary">
          {formatDate(value)}
        </Typography>
      );
    }

    if (col === "status") {
      const status = String(value || "").toLowerCase();
      const { bg, text } = getColors(EMAIL_STATUS_COLORS, status);
      return (
        <Chip
          label={formatLabel(status) || "—"}
          size="small"
          variant="outlined"
          sx={{
            bgcolor: bg,
            color: text,
            borderColor: text,
            fontWeight: 500,
          }}
        />
      );
    }

    if (col === "email_type") {
      const type = String(value || "");
      const { bg, text } = getColors(EMAIL_TYPE_COLORS, type);
      return (
        <Chip
          label={formatLabel(type) || "—"}
          size="small"
          variant="outlined"
          sx={{
            bgcolor: bg,
            color: text,
            borderColor: text,
            fontWeight: 500,
          }}
        />
      );
    }

    if (col === "company") {
      const code = String(value || "");
      const { bg, text } = getColors(COMPANY_COLORS, code);
      return (
        <Chip
          label={code || "—"}
          size="small"
          variant="outlined"
          sx={{ bgcolor: bg, color: text, borderColor: text, fontWeight: 500 }}
        />
      );
    }

    if (col === "recipient_type" || col === "party_type") {
      const type = String(value || "").toLowerCase();
      const { bg, text } = getColors(RECIPIENT_TYPE_COLORS, type);
      return (
        <Chip
          label={formatLabel(type) || "—"}
          size="small"
          variant="outlined"
          sx={{
            bgcolor: bg,
            color: text,
            borderColor: text,
            fontWeight: 500,
          }}
        />
      );
    }

    if (value === null || value === undefined) {
      return (
        <Typography variant="body2" color="text.disabled">
          —
        </Typography>
      );
    }

    if (typeof value === "object") {
      return (
        <Typography variant="body2" color="text.secondary">
          {JSON.stringify(value)}
        </Typography>
      );
    }

    return <Typography variant="body2">{String(value)}</Typography>;
  };

  const previewTemplateKey = previewRow
    ? isReportTab || isSigningTab
      ? null
      : isKycTab
        ? KYC_TEMPLATE_BY_COMPANY[previewRow.company] || "kyc_rgsl"
        : isConfirmationTab
          ? "confirmation_email"
          : isInvoiceTab
            ? "invoice_email"
            : TEMPLATE_BY_EMAIL_TYPE[previewRow.email_type] || "shipment_update"
    : null;

  const reportHtml = reportDetail?.email
    ? reportView === "email"
      ? reportDetail.email.body_html
      : reportDetail.attachments.find((a) => String(a.id) === reportView)
          ?.report_html || ""
    : "";

  const previewHtml = isSigningTab
    ? reportDetail?.html || null
    : isReportTab
      ? reportHtml || null
      : previewRow
        ? renderTemplate(
            previewTemplateKey,
            isKycTab
              ? buildKycTemplateData(previewRow)
              : isConfirmationTab
                ? buildConfirmationTemplateData(previewRow)
                : isInvoiceTab
                  ? buildInvoiceTemplateData(previewRow)
                  : buildTemplateData(previewRow),
          )
        : null;

  const handleDelete = async (id) => {
    if (
      isEmailsTab ||
      isKycTab ||
      isConfirmationTab ||
      isInvoiceTab ||
      isReportTab ||
      isSigningTab
    ) {
      const row = rows.find((r) => r.id === id);
      if (row && String(row.status).toLowerCase() === "sent") {
        return toast.error("Sent emails cannot be deleted.");
      }
    }

    setDeletingId(id);
    try {
      const base = currentTab.deleteEndpoint || "api/notifications";
      const { data } = await api.delete(`${base}/${id}/delete`);

      if (!data.success) {
        return toast.error(data.message);
      }

      setRows((prev) => prev.filter((row) => row.id !== id));

      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong!");
    } finally {
      setDeletingId(null);
    }
  };

  const renderDetailValue = (key, value) => {
    if (DATE_COLUMNS.has(key)) {
      return <Typography variant="body2">{formatDate(value)}</Typography>;
    }
    if (key === "status") {
      const status = String(value || "").toLowerCase();
      const { bg, text } = getColors(EMAIL_STATUS_COLORS, status);
      return (
        <Chip
          label={formatLabel(status) || "—"}
          size="small"
          variant="outlined"
          sx={{ bgcolor: bg, color: text, borderColor: text, fontWeight: 500 }}
        />
      );
    }
    if (key === "company") {
      const code = String(value || "");
      const { bg, text } = getColors(COMPANY_COLORS, code);
      return (
        <Chip
          label={code || "—"}
          size="small"
          variant="outlined"
          sx={{ bgcolor: bg, color: text, borderColor: text, fontWeight: 500 }}
        />
      );
    }
    if (key === "items") {
      if (!Array.isArray(value) || value.length === 0) {
        return (
          <Typography variant="body2" color="text.disabled">
            —
          </Typography>
        );
      }
      return (
        <TableContainer component={Paper} variant="outlined" sx={{ mt: 0.5 }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: "action.hover" }}>
                <TableCell>Category</TableCell>
                <TableCell>Subcategory</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Weight</TableCell>
                <TableCell>Loading</TableCell>
                <TableCell>Destination</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {value.map((it, i) => (
                <TableRow key={i}>
                  <TableCell>{it.category || "—"}</TableCell>
                  <TableCell>{it.subcategory || "—"}</TableCell>
                  <TableCell>{it.type || "—"}</TableCell>
                  <TableCell align="right">{it.qty ?? "—"}</TableCell>
                  <TableCell align="right">{it.weight ?? "—"} KG</TableCell>
                  <TableCell>{it.placeOfLoading || "—"}</TableCell>
                  <TableCell>{it.placeOfDestination || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      );
    }
    if (value === null || value === undefined || value === "") {
      return (
        <Typography variant="body2" color="text.disabled">
          —
        </Typography>
      );
    }
    if (key === "company_logo_url") {
      return (
        <Box
          component="img"
          src={value}
          alt="Logo"
          sx={{ height: 32, objectFit: "contain" }}
        />
      );
    }
    return (
      <Typography
        variant="body2"
        sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
      >
        {String(value)}
      </Typography>
    );
  };

  return (
    <Box sx={{ maxWidth: "100%", mx: "auto", py: 4, px: { xs: 2, md: 4 } }}>
      <Typography variant="h4" fontWeight="bold" color="#f58220">
        Email Notifications
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        View queued emails and manage notification subscriptions.
      </Typography>

      <Tabs
        value={activeTab}
        onChange={(_, v) => setActiveTab(v)}
        sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}
      >
        {TABS.map((t) => (
          <Tab key={t.index} label={t.label} />
        ))}
      </Tabs>

      <Box sx={{ display: "flex", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <TextField
          size="small"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 260 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />

        {isEmailsTab && (
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="sent">Sent</MenuItem>
            </Select>
          </FormControl>
        )}
        {batchKey && (
          <Box
            sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 2 }}
          >
            {batchRunning && (
              <Typography variant="body2" color="text.secondary">
                Running · {batch.pending} pending · batch #
                {batch.job.batches_run + 1} · sent {batch.job.total_sent},
                failed {batch.job.total_failed}
              </Typography>
            )}
            {batchRunning ? (
              <Button
                variant="outlined"
                color="error"
                startIcon={<StopCircleOutlinedIcon />}
                disabled={batchBusy}
                onClick={handleStopBatch}
              >
                Stop Sending
              </Button>
            ) : (
              <Button
                variant="contained"
                startIcon={<SendIcon />}
                disabled={batchBusy || batch.pending === 0}
                onClick={() => setConfirmOpen(true)}
                sx={{ bgcolor: "#f58220", "&:hover": { bgcolor: "#d96f12" } }}
              >
                Send Batch Emails ({batch.pending})
              </Button>
            )}
          </Box>
        )}
      </Box>

      {loading ? (
        <Box sx={{ textAlign: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : filteredRows.length === 0 ? (
        <Alert severity="info">
          No {currentTab.label.toLowerCase()} found.
        </Alert>
      ) : (
        <Paper sx={{ borderRadius: 2 }} variant="outlined">
          <TableContainer sx={{ overflowX: "auto", borderRadius: 2 }}>
            <Table sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "action.hover" }}>
                  <TableCell sx={{ whiteSpace: "nowrap" }} width={70}>
                    <strong>S. No</strong>
                  </TableCell>
                  {columns.map((col) => (
                    <TableCell key={col} sx={{ whiteSpace: "nowrap" }}>
                      <strong>{formatLabel(col)}</strong>
                    </TableCell>
                  ))}
                  {hasRowActions && (
                    <TableCell
                      align="right"
                      sx={{ whiteSpace: "nowrap" }}
                      width={220}
                    />
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedRows.map((row, idx) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Typography variant="body2" color="text.secondary">
                        {page * rowsPerPage + idx + 1}
                      </Typography>
                    </TableCell>
                    {columns.map((col) => (
                      <TableCell key={col} sx={{ whiteSpace: "nowrap" }}>
                        {renderCell(row, col)}
                      </TableCell>
                    ))}
                    {isEmailsTab && (
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<VisibilityOutlinedIcon />}
                          onClick={() => setPreviewRow(row)}
                          sx={{ mr: 1 }}
                        >
                          View
                        </Button>

                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<EmailOutlinedIcon />}
                          disabled={
                            sendingId === row.id || deletingId === row.id
                          }
                          onClick={() => handleResend(row.id)}
                          sx={{ mr: 1 }}
                        >
                          {sendingId === row.id ? "Sending..." : "Email"}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteOutlineIcon />}
                          disabled={
                            sendingId === row.id ||
                            deletingId === row.id ||
                            String(row.status).toLowerCase() === "sent"
                          }
                          onClick={() => handleDelete(row.id)}
                        >
                          {deletingId === row.id ? "Deleting..." : "Delete"}
                        </Button>
                      </TableCell>
                    )}
                    {(isKycTab ||
                      isConfirmationTab ||
                      isInvoiceTab ||
                      isReportTab ||
                      isSigningTab) && (
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {isConfirmationTab && (
                          <Button
                            size="small"
                            variant="text"
                            startIcon={<InfoOutlinedIcon />}
                            onClick={() => setDetailsRow(row)}
                            sx={{ mr: 1 }}
                          >
                            {" "}
                            Details
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<VisibilityOutlinedIcon />}
                          onClick={() => setPreviewRow(row)}
                          sx={{ mr: 1 }}
                        >
                          View
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<EmailOutlinedIcon />}
                          disabled={
                            sendingId === row.id || deletingId === row.id
                          }
                          onClick={() => handleResend(row.id)}
                          sx={{ mr: 1 }}
                        >
                          {sendingId === row.id
                            ? "Sending..."
                            : String(row.status).toLowerCase() === "pending"
                              ? "Send"
                              : "Resend"}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<DeleteOutlineIcon />}
                          disabled={
                            sendingId === row.id ||
                            deletingId === row.id ||
                            String(row.status).toLowerCase() === "sent"
                          }
                          onClick={() => handleDelete(row.id)}
                        >
                          {deletingId === row.id ? "Deleting..." : "Delete"}
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
      <TablePagination
        component="div"
        count={filteredRows.length}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[10, 25, 50, 100]}
      />

      <Dialog
        open={Boolean(previewRow)}
        onClose={() => setPreviewRow(null)}
        maxWidth="lg"
        fullWidth
        PaperProps={{ sx: { height: "85vh" } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pr: 1,
          }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Email Preview
            </Typography>
            {previewRow && (
              <Typography variant="caption" color="text.secondary">
                {previewRow.email_type
                  ? `${formatLabel(previewRow.email_type)} • `
                  : ""}
                To:{" "}
                {previewRow.recipient_email ||
                  previewRow.customer_email ||
                  previewRow.recipient_email_address ||
                  "—"}
              </Typography>
            )}
          </Box>
          <IconButton onClick={() => setPreviewRow(null)} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{ p: 0, display: "flex", flexDirection: "column" }}
        >
          {isReportTab ? (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                flexWrap: "wrap",
                px: 2,
                py: 1,
                bgcolor: "action.hover",
              }}
            >
              <Button
                size="small"
                variant={reportView === "email" ? "contained" : "outlined"}
                onClick={() => setReportView("email")}
              >
                Email
              </Button>
              {(reportDetail?.attachments || []).map((a) => (
                <Button
                  key={a.id}
                  size="small"
                  variant={
                    reportView === String(a.id) ? "contained" : "outlined"
                  }
                  onClick={() => setReportView(String(a.id))}
                >
                  {a.file_name.replace(/\.pdf$/i, "")}
                </Button>
              ))}
              {reportView !== "email" && (
                <Button
                  size="small"
                  sx={{ ml: "auto" }}
                  onClick={() =>
                    downloadReportPdf(
                      reportDetail.attachments.find(
                        (a) => String(a.id) === reportView,
                      ),
                    )
                  }
                >
                  Download PDF
                </Button>
              )}
              <Typography variant="caption" color="text.secondary">
                Saved when the email was queued — this is exactly what will be
                sent.
              </Typography>
            </Box>
          ) : isSigningTab ? (
            <Alert severity="info" sx={{ borderRadius: 0 }}>
              Preview only. The signing link and verification code are created
              when the email is sent.
            </Alert>
          ) : (
            <Alert severity="info" sx={{ borderRadius: 0 }}>
              Preview only. Fields like status message, ETA and route are
              generated at send time — sample values are shown here.
            </Alert>
          )}
          {(isReportTab || isSigningTab) && !reportDetail ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : previewHtml ? (
            <iframe
              title="email-preview"
              srcDoc={previewHtml}
              style={{ flex: 1, width: "100%", border: "none" }}
              sandbox="allow-popups allow-popups-to-escape-sandbox"
            />
          ) : (
            <Box sx={{ p: 3 }}>
              <Alert severity="warning">
                No template available for "{previewRow?.email_type}".
              </Alert>
            </Box>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(detailsRow)}
        onClose={() => setDetailsRow(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pr: 1,
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Full Record
          </Typography>
          <IconButton onClick={() => setDetailsRow(null)} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          {detailsRow && (
            <Box sx={{ divide: "y" }}>
              {Object.entries(detailsRow)
                .filter(([key]) => key !== "id")
                .map(([key, value]) => (
                  <Box
                    key={key}
                    sx={{
                      display: "flex",
                      flexDirection: key === "items" ? "column" : "row",
                      px: 2.5,
                      py: 1.25,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                      gap: key === "items" ? 1 : 2,
                      "&:last-of-type": { borderBottom: "none" },
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        width: 160,
                        flexShrink: 0,
                        fontWeight: 700,
                        color: "text.secondary",
                        textTransform: "uppercase",
                        letterSpacing: "0.03em",
                        pt: 0.25,
                      }}
                    >
                      {formatLabel(key)}
                    </Typography>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      {renderDetailValue(key, value)}
                    </Box>
                  </Box>
                ))}
            </Box>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={confirmOpen}
        onClose={() => !batchBusy && setConfirmOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#523e35" : "#fff3e0",
                color: "#f58220",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <SendIcon />
            </Box>
            <Box>
              <Typography
                variant="h6"
                sx={{ fontWeight: 700, lineHeight: 1.2 }}
              >
                Start batch sending?
              </Typography>
              <Typography variant="caption" color="text.secondary">
                This will run in the background
              </Typography>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent>
          <Box
            sx={{
              mt: 1,
              p: 2,
              borderRadius: 2,
              bgcolor: "action.hover",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
            >
              Email queue
            </Typography>
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {currentTab.label}
              </Typography>
              <Chip
                label={`${batch.pending} pending`}
                size="small"
                sx={{
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#523e35" : "#fff3e0",
                  color: (t) =>
                    t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00",
                  fontWeight: 600,
                }}
              />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {QUEUE_DESCRIPTIONS[batchKey]}
            </Typography>
          </Box>

          <Box sx={{ mt: 1.5 }}>
            <DetailRow
              icon={<MarkEmailUnreadOutlinedIcon fontSize="small" />}
              label="Emails per batch"
              value={BATCH_SIZE}
            />
            <Divider />
            <DetailRow
              icon={<ScheduleIcon fontSize="small" />}
              label="Pause between batches"
              value={`${PAUSE_MINUTES} min`}
            />
            <Divider />
            <DetailRow
              icon={<LayersOutlinedIcon fontSize="small" />}
              label="Total batches"
              value={totalBatches}
            />
            <Divider />
            <DetailRow
              icon={<ScheduleIcon fontSize="small" />}
              label="Estimated time"
              value={`~${formatDuration(estimatedMinutes)}`}
            />
          </Box>

          <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
            Only <strong>pending</strong> emails are sent. Sent emails are never
            resent, even if the server restarts. You can stop sending at any
            time.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setConfirmOpen(false)}
            disabled={batchBusy}
            color="inherit"
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleStartBatch}
            disabled={batchBusy}
            startIcon={
              batchBusy ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <SendIcon />
              )
            }
            sx={{ bgcolor: "#f58220", "&:hover": { bgcolor: "#d96f12" } }}
          >
            {batchBusy ? "Starting..." : `Send ${currentTab.label}`}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default NotificationSettings;
