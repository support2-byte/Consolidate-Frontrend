import { Fragment, useState, useEffect, useMemo } from "react";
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
  Collapse,
  Divider,
  Tooltip,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import StopCircleOutlinedIcon from "@mui/icons-material/StopCircleOutlined";
import DialogActions from "@mui/material/DialogActions";
import ScheduleIcon from "@mui/icons-material/Schedule";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import MarkEmailUnreadOutlinedIcon from "@mui/icons-material/MarkEmailUnreadOutlined";
import PlaylistAddOutlinedIcon from "@mui/icons-material/PlaylistAddOutlined";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import {
  TEMPLATE_BY_EMAIL_TYPE,
  KYC_TEMPLATE_BY_COMPANY,
} from "../../documents/emailTemplate";
import {
  BATCH_SIZE,
  COMPANY_COLORS,
  DATE_COLUMNS,
  EMAIL_STATUS_COLORS,
  EMAIL_TYPE_COLORS,
  HIDDEN_COLUMNS,
  PAUSE_MINUTES,
  QUEUE_DESCRIPTIONS,
  RECIPIENT_TYPE_COLORS,
  TABS,
  buildConfirmationTemplateData,
  buildInvoiceTemplateData,
  buildKycTemplateData,
  buildTemplateData,
  formatDate,
  formatDuration,
  formatLabel,
  getColors,
  renderTemplate,
} from "../../utils/notifications/NotificationSetting.helpers";
import { DetailRow } from "../../components/notifications/NotificationSetting.parts";

const STORAGE_FILTERS_DEFAULT = {
  status: "all",
  severity: "all",
  reminderDate: "all",
  recipientType: "all",
};

const STORAGE_MAIN_COLUMNS = [
  "order_number",
  "recipient_name",
  "recipient_type",
  "reminder_date",
  "status",
  "free_days_left",
  "billable_days",
  "accrued_amount",
  "sent_count",
];

const STORAGE_EXCLUDED_COLUMNS = new Set([
  "id",
  "order_id",
  "item_ref_tip",
  "recipient_email",
  "item",
  "rfd_date",
]);

const formatDay = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
  if (!m) return "—";
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString(
    "en-GB",
    { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" },
  );
};

const STORAGE_DETAIL_FIELDS = [
  { key: "pending_qty", label: "Pending qty" },
  { key: "elapsed_days", label: "Days in storage" },
  { key: "attempts", label: "Attempts" },
  { key: "created_at", label: "Queued at" },
  { key: "sent_at", label: "Sent at" },
];

const NotificationSettings = () => {
  const [expandedRows, setExpandedRows] = useState({});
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
  const [generating, setGenerating] = useState(false);
  const [storageFilters, setStorageFilters] = useState(STORAGE_FILTERS_DEFAULT);
  const [historyRow, setHistoryRow] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const currentTab = TABS[activeTab];
  const isEmailsTab = currentTab.key === "emails";
  const isKycTab = currentTab.key === "kyc";
  const isConfirmationTab = currentTab.key === "confirmation";
  const isInvoiceTab = currentTab.key === "invoice";
  const isSigningTab = currentTab.key === "signing";
  const isReportTab = currentTab.key === "report";
  const isStorageTab = currentTab.key === "storage";
  const hasRowActions =
    isEmailsTab ||
    isKycTab ||
    isConfirmationTab ||
    isInvoiceTab ||
    isReportTab ||
    isSigningTab ||
    isStorageTab;

  const batchKey = currentTab.batchKey;
  const batchRunning = batch.job?.status === "running";
  const totalBatches = Math.ceil(batch.pending / BATCH_SIZE);
  const estimatedMinutes =
    Math.max(totalBatches - 1, 0) * PAUSE_MINUTES + (batch.pending * 1) / 60;

  useEffect(() => {
    fetchData(currentTab);
    setSearch("");
    setStatusFilter("all");
    setStorageFilters(STORAGE_FILTERS_DEFAULT);
    setPage(0);
  }, [activeTab]);

  useEffect(() => {
    setPage(0);
  }, [search, statusFilter, storageFilters]);

  useEffect(() => {
    setReportDetail(null);
    setReportView("email");
    if (!previewRow || (!isReportTab && !isSigningTab && !isStorageTab)) return;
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

  useEffect(() => {
    setHistoryRows([]);
    if (!historyRow) return;
    let cancelled = false;
    setHistoryLoading(true);
    api
      .get(`${currentTab.endpoint}/history`, {
        params: { email: historyRow.recipient_email },
      })
      .then(({ data }) => {
        if (!cancelled && data.success) setHistoryRows(data.rows || []);
      })
      .catch(() => toast.error("Failed to load sent history"))
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [historyRow]);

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
    } catch {}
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

  const handleCopyText = async (text) => {
    try {
      await navigator.clipboard.writeText(String(text));
      toast.success(`Copied ${text}`);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleGenerateReminders = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post(
        "api/notifications/storage-reminder-emails/generate",
      );
      toast.success(data.message || "Reminders queued");
      await fetchData(currentTab);
      await fetchBatchStatus(batchKey);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to generate reminders",
      );
    } finally {
      setGenerating(false);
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

  const visibleColumns = useMemo(
    () =>
      isStorageTab
        ? STORAGE_MAIN_COLUMNS.filter((c) => columns.includes(c))
        : columns,
    [columns, isStorageTab],
  );

  const detailColumns = useMemo(
    () =>
      isStorageTab
        ? columns.filter(
            (c) =>
              !STORAGE_MAIN_COLUMNS.includes(c) &&
              !STORAGE_EXCLUDED_COLUMNS.has(c) &&
              c !== "last_error",
          )
        : [],
    [columns, isStorageTab],
  );

  const toggleRow = (id) =>
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));

  const reminderDates = useMemo(
    () =>
      [...new Set(rows.map((r) => r.reminder_date).filter(Boolean))].sort(
        (a, b) => b.localeCompare(a),
      ),
    [rows],
  );

  const storageFiltersActive =
    JSON.stringify(storageFilters) !== JSON.stringify(STORAGE_FILTERS_DEFAULT);

  const filteredRows = useMemo(() => {
    let result = rows;

    if (isStorageTab) {
      const f = storageFilters;
      result = result.filter((r) => {
        const status = String(r.status).toLowerCase();
        const days = Number(r.billable_days) || 0;
        if (f.status !== "all" && status !== f.status) return false;
        if (f.reminderDate !== "all" && r.reminder_date !== f.reminderDate)
          return false;
        if (f.severity === "none" && days !== 0) return false;
        if (f.severity === "low" && (days < 1 || days > 3)) return false;
        if (f.severity === "medium" && (days < 4 || days > 9)) return false;
        if (f.severity === "high" && days < 10) return false;
        if (f.recipientType !== "all" && r.recipient_type !== f.recipientType)
          return false;
        return true;
      });
    }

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
  }, [rows, search, statusFilter, isEmailsTab, isStorageTab, storageFilters]);

  const paginatedRows = useMemo(
    () =>
      filteredRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredRows, page, rowsPerPage],
  );

  const renderCell = (row, col) => {
    const value = row[col];

    if (isStorageTab && col === "recipient_name") {
      return (
        <Box sx={{ maxWidth: 240 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
            {value || "—"}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {row.recipient_email || ""}
          </Typography>
        </Box>
      );
    }

    if (isStorageTab && col === "order_number") {
      return (
        <Box sx={{ maxWidth: 260 }}>
          {value ? (
            <Tooltip title={row.order_id ? "Open order" : "Click to copy"}>
              <Box
                component="span"
                onClick={(e) => {
                  e.stopPropagation();
                  if (row.order_id)
                    window.open(
                      `/orders/${row.order_id}`,
                      "_blank",
                      "noopener",
                    );
                  else handleCopyText(value);
                }}
                sx={{
                  cursor: "pointer",
                  fontWeight: 700,
                  "&:hover": {
                    color: (t) =>
                      t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                    textDecoration: "underline",
                  },
                }}
              >
                {value}
              </Box>
            </Tooltip>
          ) : (
            "-"
          )}
          <Typography
            variant="caption"
            sx={{ display: "block", color: "#e65100", fontWeight: 600 }}
          >
            RFD {formatDay(row.rfd_date)}
          </Typography>
          <Tooltip title={row.item_ref_tip || ""} arrow>
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              sx={{ display: "block" }}
            >
              {row.item || "—"}
            </Typography>
          </Tooltip>
        </Box>
      );
    }

    if (isStorageTab && (col === "billable_days" || col === "accrued_amount")) {
      const days = Number(row.billable_days) || 0;
      const tone =
        days >= 10
          ? { bg: "#fdecea", text: "#c62828" }
          : days >= 4
            ? { bg: "#fff3e0", text: "#e65100" }
            : days >= 1
              ? { bg: "#fffde7", text: "#9a6b00" }
              : { bg: "#e8f5e9", text: "#2e7d32" };
      if (col === "billable_days") {
        return (
          <Chip
            label={`${days} day${days === 1 ? "" : "s"}`}
            size="small"
            variant="outlined"
            sx={{
              bgcolor: tone.bg,
              color: tone.text,
              borderColor: tone.text,
              fontWeight: 600,
            }}
          />
        );
      }
      return (
        <Typography variant="body2" sx={{ color: tone.text, fontWeight: 700 }}>
          AED{" "}
          {Number(value || 0).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Typography>
      );
    }

    if (isStorageTab && col === "sent_count") {
      const count = Number(value) || 0;
      return (
        <Tooltip title={count ? "View sent history" : "Nothing sent yet"} arrow>
          <span>
            <Chip
              label={`${count} sent`}
              size="small"
              variant="outlined"
              disabled={!count}
              onClick={(e) => {
                e.stopPropagation();
                setHistoryRow(row);
              }}
              sx={{
                fontWeight: 600,
                bgcolor: count ? "#e3f2fd" : "transparent",
                color: count ? "#1565c0" : "text.secondary",
                borderColor: count ? "#1565c0" : "divider",
                cursor: count ? "pointer" : "default",
              }}
            />
          </span>
        </Tooltip>
      );
    }

    if (isStorageTab && col === "free_days_left") {
      if (value === null || value === undefined) return "—";
      const left = Number(value) || 0;
      const expired = Number(row.billable_days) > 0;
      const tone = expired
        ? { bg: "#fdecea", text: "#c62828", label: "Expired" }
        : left === 0
          ? { bg: "#fff3e0", text: "#e65100", label: "Ends today" }
          : left <= 2
            ? {
                bg: "#fffde7",
                text: "#9a6b00",
                label: `${left} day${left === 1 ? "" : "s"} left`,
              }
            : { bg: "#e8f5e9", text: "#2e7d32", label: `${left} days left` };
      return (
        <Chip
          label={tone.label}
          size="small"
          variant="outlined"
          sx={{
            bgcolor: tone.bg,
            color: tone.text,
            borderColor: tone.text,
            fontWeight: 600,
          }}
        />
      );
    }

    if (isStorageTab && col === "elapsed_days") {
      return (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {value} days
        </Typography>
      );
    }

    if (isStorageTab && col === "pending_qty") {
      return (
        <Typography variant="body2" sx={{ color: "#0d6c6a", fontWeight: 600 }}>
          {value}
        </Typography>
      );
    }

    if (isStorageTab && col === "item") {
      return (
        <Tooltip title={row.item_ref_tip || ""} arrow>
          <Typography variant="body2" component="span">
            {value || "—"}
          </Typography>
        </Tooltip>
      );
    }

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
    ? isReportTab || isSigningTab || isStorageTab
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

  const previewHtml =
    isSigningTab || isStorageTab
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
      isSigningTab ||
      isStorageTab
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

        {isStorageTab && (
          <>
            <TextField
              select
              size="small"
              label="Status"
              value={storageFilters.status}
              onChange={(e) =>
                setStorageFilters((f) => ({ ...f, status: e.target.value }))
              }
              sx={{ minWidth: 130 }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="processing">Processing</MenuItem>
              <MenuItem value="sent">Sent</MenuItem>
              <MenuItem value="failed">Failed</MenuItem>
              <MenuItem value="skipped">Skipped</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="Reminder Date"
              value={storageFilters.reminderDate}
              onChange={(e) =>
                setStorageFilters((f) => ({
                  ...f,
                  reminderDate: e.target.value,
                }))
              }
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">All dates</MenuItem>
              {reminderDates.map((d) => (
                <MenuItem key={d} value={d}>
                  {d}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Billable Days"
              value={storageFilters.severity}
              onChange={(e) =>
                setStorageFilters((f) => ({ ...f, severity: e.target.value }))
              }
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="none">0 days (free storage)</MenuItem>
              <MenuItem value="low">1-3 days</MenuItem>
              <MenuItem value="medium">4-9 days</MenuItem>
              <MenuItem value="high">10+ days</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="Recipient"
              value={storageFilters.recipientType}
              onChange={(e) =>
                setStorageFilters((f) => ({
                  ...f,
                  recipientType: e.target.value,
                }))
              }
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="receiver">Receiver</MenuItem>
              <MenuItem value="sender">Sender</MenuItem>
            </TextField>
            {storageFiltersActive && (
              <Button
                size="small"
                color="inherit"
                onClick={() => setStorageFilters(STORAGE_FILTERS_DEFAULT)}
              >
                Clear filters
              </Button>
            )}
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ alignSelf: "center" }}
            >
              {filteredRows.length} of {rows.length}
            </Typography>
          </>
        )}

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
            {isStorageTab && (
              <Button
                variant="outlined"
                startIcon={
                  generating ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <PlaylistAddOutlinedIcon />
                  )
                }
                disabled={generating || batchBusy || batchRunning}
                onClick={handleGenerateReminders}
              >
                {generating ? "Generating..." : "Generate Reminders Now"}
              </Button>
            )}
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
                  {isStorageTab && <TableCell width={48} />}
                  {!isStorageTab && (
                    <TableCell sx={{ whiteSpace: "nowrap" }} width={70}>
                      <strong>S. No</strong>
                    </TableCell>
                  )}
                  {visibleColumns.map((col) => (
                    <TableCell key={col} sx={{ whiteSpace: "nowrap" }}>
                      <strong>
                        {isStorageTab && col === "order_number"
                          ? "Order / RFD / Item"
                          : formatLabel(col)}
                      </strong>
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
                  <Fragment key={row.id}>
                    <TableRow
                      hover
                      onClick={
                        isStorageTab ? () => toggleRow(row.id) : undefined
                      }
                      sx={isStorageTab ? { cursor: "pointer" } : undefined}
                    >
                      {isStorageTab && (
                        <TableCell sx={{ px: 1, color: "text.secondary" }}>
                          {expandedRows[row.id] ? (
                            <KeyboardArrowUpIcon fontSize="small" />
                          ) : (
                            <KeyboardArrowDownIcon fontSize="small" />
                          )}
                        </TableCell>
                      )}
                      {!isStorageTab && (
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          <Typography variant="body2" color="text.secondary">
                            {page * rowsPerPage + idx + 1}
                          </Typography>
                        </TableCell>
                      )}
                      {visibleColumns.map((col) => (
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
                        isSigningTab ||
                        isStorageTab) && (
                        <TableCell
                          align="right"
                          sx={{ whiteSpace: "nowrap" }}
                          onClick={(e) => e.stopPropagation()}
                        >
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
                          {!isStorageTab && (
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
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                    {isStorageTab && (
                      <TableRow>
                        <TableCell
                          colSpan={visibleColumns.length + 2}
                          sx={{
                            py: 0,
                            borderBottom: expandedRows[row.id]
                              ? undefined
                              : "none",
                          }}
                        >
                          <Collapse in={!!expandedRows[row.id]} unmountOnExit>
                            <Box
                              sx={{
                                my: 1.5,
                                p: 2,
                                borderRadius: 2,
                                borderLeft: "4px solid #0d6c6a",
                                bgcolor: (t) =>
                                  t.palette.mode === "dark"
                                    ? "rgba(13,108,106,0.12)"
                                    : "#f1f8f7",
                              }}
                            >
                              <Box
                                sx={{
                                  display: "grid",
                                  gridTemplateColumns: {
                                    xs: "repeat(2, minmax(0, 1fr))",
                                    md: "repeat(5, minmax(0, 1fr))",
                                  },
                                  gap: 2,
                                }}
                              >
                                {STORAGE_DETAIL_FIELDS.filter((f) =>
                                  detailColumns.includes(f.key),
                                ).map((f) => (
                                  <Box key={f.key} sx={{ minWidth: 0 }}>
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        display: "block",
                                        fontWeight: 700,
                                        letterSpacing: 0.4,
                                        textTransform: "uppercase",
                                        color: "text.secondary",
                                      }}
                                    >
                                      {f.label}
                                    </Typography>
                                    <Box sx={{ mt: 0.25, fontWeight: 600 }}>
                                      {row[f.key] === null ||
                                      row[f.key] === undefined ||
                                      row[f.key] === ""
                                        ? "—"
                                        : renderCell(row, f.key)}
                                    </Box>
                                  </Box>
                                ))}
                              </Box>
                              {row.last_error && (
                                <Alert
                                  severity="warning"
                                  variant="outlined"
                                  sx={{ mt: 2, py: 0 }}
                                >
                                  {row.last_error}
                                </Alert>
                              )}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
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
          ) : isStorageTab ? (
            <Alert severity="info" sx={{ borderRadius: 0 }}>
              Saved when the reminder was queued — this is exactly what will be
              sent.
            </Alert>
          ) : (
            <Alert severity="info" sx={{ borderRadius: 0 }}>
              Preview only. Fields like status message, ETA and route are
              generated at send time — sample values are shown here.
            </Alert>
          )}
          {(isReportTab || isSigningTab || isStorageTab) && !reportDetail ? (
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
        open={Boolean(historyRow)}
        onClose={() => setHistoryRow(null)}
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
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Sent history
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {historyRow?.recipient_name || "—"} ·{" "}
              {historyRow?.recipient_email} · {historyRows.length} sent
            </Typography>
          </Box>
          <IconButton onClick={() => setHistoryRow(null)} size="small">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{ p: 0, height: "60vh", overflowY: "auto" }}
        >
          {historyLoading ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : historyRows.length === 0 ? (
            <Box sx={{ p: 3 }}>
              <Alert severity="info">No reminders have been sent yet.</Alert>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>#</TableCell>
                    <TableCell>Sent At</TableCell>
                    <TableCell>Order</TableCell>
                    <TableCell>Item</TableCell>
                    <TableCell>To</TableCell>
                    <TableCell>Billable Days</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell align="right" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {historyRows.map((h, idx) => {
                    const { bg, text } = getColors(
                      RECIPIENT_TYPE_COLORS,
                      String(h.recipient_type || "").toLowerCase(),
                    );
                    return (
                      <TableRow key={h.id} hover>
                        <TableCell>{historyRows.length - idx}</TableCell>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {formatDate(h.sent_at)}
                        </TableCell>
                        <TableCell
                          sx={{ whiteSpace: "nowrap", fontWeight: 600 }}
                        >
                          {h.order_number || "—"}
                        </TableCell>
                        <TableCell>{h.item || "—"}</TableCell>
                        <TableCell>
                          <Chip
                            label={formatLabel(h.recipient_type) || "—"}
                            size="small"
                            variant="outlined"
                            sx={{ bgcolor: bg, color: text, borderColor: text }}
                          />
                        </TableCell>
                        <TableCell>{Number(h.billable_days) || 0}</TableCell>
                        <TableCell
                          sx={{ whiteSpace: "nowrap", fontWeight: 600 }}
                        >
                          AED{" "}
                          {Number(h.accrued_amount || 0).toLocaleString(
                            "en-US",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            },
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="text"
                            startIcon={<VisibilityOutlinedIcon />}
                            onClick={() => setPreviewRow(h)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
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
