import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import SyncIcon from "@mui/icons-material/Sync";
import SyncProblemOutlinedIcon from "@mui/icons-material/SyncProblemOutlined";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { FinStatCard } from "../../components/finance/FinancePage.parts";
import { T, fmtAed } from "../../utils/finance/FinancePage.helpers";
import { downloadWorkbook } from "../../utils/reports/exportWorkbook";
import {
  downloadBlob,
  fileNameFromResponse,
} from "../../utils/reports/downloadBlob";
import ReportDownloadMenu from "../common/ReportDownloadMenu";
import {
  SYNC_BATCH_SIZE,
  runBatchSync,
} from "../../utils/finance/batchZohoSync";

const OK = "#2e7d32";
const BAD = "#c62828";
const WARN = "#ed6c02";

const fmtDate = (v) => (v ? dayjs(v).format("DD MMM YYYY") : "");
const fmtDateTime = (v) => (v ? dayjs(v).format("DD MMM YYYY, HH:mm") : "");
const fmtRange = (a, b) =>
  !a ? "" : a === b ? fmtDate(a) : `${fmtDate(a)} to ${fmtDate(b)}`;
const draftText = (n) => (n ? ` (${n} draft)` : "");

const orderText = (n) => `${n} order${n === 1 ? "" : "s"}`;

const GAP_FILTERS = [
  { key: "all", label: "All", test: () => true },
  {
    key: "neither",
    label: "No invoice & no bill",
    test: (r) => !r.invoiceCount && !r.billCount,
  },
  { key: "noInvoice", label: "No invoice", test: (r) => !r.invoiceCount },
  { key: "noBill", label: "No bill", test: (r) => !r.billCount },
  {
    key: "complete",
    label: "Invoice & bill present",
    test: (r) => r.invoiceCount > 0 && r.billCount > 0,
  },
];

const SYNC_FILTERS = [
  { key: "all", label: "All", test: () => true },
  {
    key: "pending",
    label: "Not synced",
    test: (r) => r.syncState === "pending",
  },
  {
    key: "partial",
    label: "Partly synced",
    test: (r) => r.syncState === "partial",
  },
  {
    key: "synced",
    label: "Fully synced",
    test: (r) => r.syncState === "synced",
  },
];

const describeSync = (r) =>
  r.syncState === "synced"
    ? "Invoices and bills found in Zoho."
    : r.syncState === "partial"
      ? r.invoiceCount
        ? "Invoices found. No bill in Zoho for this consignment."
        : "Bills found. No invoice in Zoho for this consignment."
      : "Nothing pulled from Zoho yet. Run Sync to check.";

const SYNC_LEGEND = [
  ["synced", "Invoices and bills both found in Zoho."],
  [
    "partial",
    "Only one found. The other may not be raised yet, or is not linked to this consignment number in Zoho.",
  ],
  ["pending", "Nothing pulled from Zoho yet."],
];

const SYNC_META = {
  pending: { label: "Not synced", color: BAD },
  partial: { label: "Partly synced", color: WARN },
  synced: { label: "Fully synced", color: OK },
};

const StatePill = ({ color, children }) => (
  <Chip
    size="small"
    label={children}
    sx={{
      fontWeight: 700,
      bgcolor: `${color}1a`,
      color,
      border: `1px solid ${color}55`,
    }}
  />
);

const DocCell = ({ count, drafts, total, noun }) =>
  count ? (
    <Box>
      <Typography sx={{ fontWeight: 700, fontSize: 13, color: OK }}>
        {count} {noun}
        {count > 1 ? "s" : ""}
        {draftText(drafts)}
      </Typography>
      <Typography variant="caption" sx={{ color: T.grey600 }}>
        {fmtAed(total)}
      </Typography>
    </Box>
  ) : (
    <StatePill color={BAD}>Missing</StatePill>
  );

const SyncCell = ({ count, drafts, first, last, by, at, empty }) =>
  count ? (
    <Box>
      <Typography sx={{ fontWeight: 600, fontSize: 13 }}>
        {fmtRange(first, last)}
      </Typography>
      <Typography variant="caption" sx={{ color: T.grey600, display: "block" }}>
        {count} document{count > 1 ? "s" : ""}
        {draftText(drafts)}
      </Typography>
      <Typography variant="caption" sx={{ color: T.grey600, display: "block" }}>
        {by ? `Synced by ${by}` : "Synced by system"}
        {at ? ` · ${fmtDateTime(at)}` : ""}
      </Typography>
    </Box>
  ) : (
    <Typography variant="body2" sx={{ color: T.grey600 }}>
      {empty}
    </Typography>
  );

const HEAD_SX = {
  fontWeight: 700,
  bgcolor: T.teal,
  color: "#fff",
  whiteSpace: "nowrap",
};

export default function FinanceReportsModal({ open, onClose }) {
  const { isSuperAdmin, isAdmin } = useAuth();
  const allowed = isSuperAdmin() || isAdmin();

  const [filters, setFilters] = useState({
    from: dayjs().startOf("month").format("YYYY-MM-DD"),
    to: dayjs().format("YYYY-MM-DD"),
    numberFrom: "",
    numberTo: "",
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("gaps");
  const [chip, setChip] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [confirmSync, setConfirmSync] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [syncMap, setSyncMap] = useState({});
  const [syncSummary, setSyncSummary] = useState(null);
  const stopRef = useRef(false);

  const invalid =
    (filters.from && filters.to && filters.from > filters.to) ||
    (!filters.from &&
      !filters.to &&
      !filters.numberFrom.trim() &&
      !filters.numberTo.trim());

  const requestReport = (f) =>
    api.get("/api/zoho-invoice/finance/consignment-report", {
      params: {
        from: f.from || undefined,
        to: f.to || undefined,
        numberFrom: f.numberFrom?.trim() || undefined,
        numberTo: f.numberTo?.trim() || undefined,
      },
    });

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await requestReport(filters);
      setReport(data);
      setChip("all");
      setPage(0);
      setSyncMap({});
      setSyncSummary(null);
    } catch (err) {
      setReport(null);
      setError(err.response?.data?.message || "Failed to build the report.");
    } finally {
      setLoading(false);
    }
  };

  const chips = tab === "gaps" ? GAP_FILTERS : SYNC_FILTERS;
  const active = chips.find((c) => c.key === chip) || chips[0];

  const rows = useMemo(
    () => (report?.rows || []).filter(active.test),
    [report, active],
  );

  const syncTargets = useMemo(
    () => rows.filter((r) => r.syncState !== "synced"),
    [rows],
  );

  const startSync = async () => {
    setConfirmSync(false);
    const items = syncTargets.map((r) => ({
      id: r.id,
      consignmentNumber: r.consignmentNumber,
    }));
    if (!items.length) return;

    stopRef.current = false;
    setSyncing(true);
    setSyncSummary(null);
    setSyncMap({});
    setSyncProgress({
      batch: 0,
      totalBatches: Math.ceil(items.length / SYNC_BATCH_SIZE),
      done: 0,
      failed: 0,
      total: items.length,
    });

    let outcome = { stopped: false };
    let done = 0;
    let failed = 0;
    try {
      outcome = await runBatchSync({
        items,
        shouldStop: () => stopRef.current,
        onBatchStart: (batch, totalBatches, list) => {
          setSyncProgress((p) => ({ ...p, batch, totalBatches }));
          setSyncMap((m) => ({
            ...m,
            ...Object.fromEntries(list.map((i) => [i.id, "running"])),
          }));
        },
        onResult: (r) => {
          done += 1;
          if (!r.ok) failed += 1;
          setSyncMap((m) => ({ ...m, [r.id]: r.ok ? "ok" : "fail" }));
          setSyncProgress((p) => ({
            ...p,
            done: p.done + 1,
            failed: p.failed + (r.ok ? 0 : 1),
          }));
        },
      });
    } finally {
      setSyncing(false);
    }

    let empty = 0;
    try {
      const { data } = await requestReport(report.filters);
      setReport(data);
      const attempted = new Set(items.map((i) => i.id));
      empty = data.rows.filter(
        (r) => attempted.has(r.id) && r.syncState === "pending",
      ).length;
    } catch {
      toast.error("Sync finished, but the report could not be refreshed.");
    }

    setSyncSummary({
      total: items.length,
      done,
      failed,
      empty: Math.max(0, empty - failed),
      stopped: outcome.stopped,
    });
    setSyncProgress(null);
  };

  const countOf = (c) => (report?.rows || []).filter(c.test).length;

  const switchTab = (_, v) => {
    setTab(v);
    setChip("all");
    setPage(0);
  };

  const periodLabel = () => {
    const f = report?.filters || filters;
    const parts = [];
    if (f.from || f.to)
      parts.push(
        `Consignments created ${f.from ? fmtDate(f.from) : "start"} to ${f.to ? fmtDate(f.to) : "today"}`,
      );
    if (f.numberFrom || f.numberTo)
      parts.push(
        `Numbers ${f.numberFrom || "first"} to ${f.numberTo || "last"}`,
      );
    return parts.join(" · ");
  };

  const downloadPdf = async () => {
    if (!report) return;
    setPdfBusy(true);
    try {
      const f = report.filters;
      const res = await api.get(
        "/api/zoho-invoice/finance/consignment-report/pdf",
        {
          responseType: "blob",
          params: {
            from: f.from || undefined,
            to: f.to || undefined,
            numberFrom: f.numberFrom || undefined,
            numberTo: f.numberTo || undefined,
            tab,
            chip: active.key,
          },
        },
      );
      downloadBlob(
        res.data,
        fileNameFromResponse(
          res,
          `${tab === "gaps" ? "Billing-gaps" : "Zoho-sync-status"}-${dayjs().format("YYYY-MM-DD")}.pdf`,
        ),
      );
    } catch {
      toast.error("Failed to generate the PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  const exportExcel = () => {
    if (!rows.length) return;
    const stamp = `${periodLabel()} · Generated ${dayjs(report.generatedAt).format("DD MMM YYYY, HH:mm")} · Filter: ${active.label}`;
    const sheet =
      tab === "gaps"
        ? {
            name: "Billing gaps",
            title: "Consignments without Invoices or Bills",
            subtitle: stamp,
            headers: [
              "Consignment",
              "Containers",
              "Status",
              "Created",
              "Invoices",
              "Invoice total (AED)",
              "Bills",
              "Bill total (AED)",
              "Gap",
            ],
            rows: rows.map((r) => [
              r.consignmentNumber,
              r.containers
                .map((c) => `${c.containerNumber} - ${orderText(c.orders)}`)
                .join("\n"),
              r.status || "",
              fmtDate(r.createdDate),
              `${r.invoiceCount}${draftText(r.invoiceDraftCount)}`,
              r.invoiceCount ? r.invoiceTotalAed : "",
              `${r.billCount}${draftText(r.billDraftCount)}`,
              r.billCount ? r.billTotalAed : "",
              !r.invoiceCount && !r.billCount
                ? "No invoice and no bill"
                : !r.invoiceCount
                  ? "No invoice"
                  : !r.billCount
                    ? "No bill"
                    : "None",
            ]),
          }
        : {
            name: "Zoho sync status",
            title: "Zoho Sync Status by Consignment",
            subtitle: stamp,
            headers: [
              "Consignment",
              "Containers",
              "Status",
              "Sync status",
              "Meaning",
              "Invoices",
              "Invoice date",
              "Invoices synced by",
              "Invoices synced at",
              "Bills",
              "Bill date",
              "Bills synced by",
              "Bills synced at",
            ],
            rows: rows.map((r) => [
              r.consignmentNumber,
              r.containers
                .map((c) => `${c.containerNumber} - ${orderText(c.orders)}`)
                .join("\n"),
              r.status || "",
              SYNC_META[r.syncState].label,
              describeSync(r),
              `${r.invoiceCount}${draftText(r.invoiceDraftCount)}`,
              fmtRange(r.invoiceFirstDate, r.invoiceLastDate),
              r.invoiceCount ? r.invoiceSyncedBy || "System" : "",
              fmtDateTime(r.invoiceSyncedAt),
              `${r.billCount}${draftText(r.billDraftCount)}`,
              fmtRange(r.billFirstDate, r.billLastDate),
              r.billCount ? r.billSyncedBy || "System" : "",
              fmtDateTime(r.billSyncedAt),
            ]),
          };
    downloadWorkbook(
      `${tab === "gaps" ? "Billing-gaps" : "Zoho-sync-status"}-${dayjs().format("YYYY-MM-DD")}.xlsx`,
      [sheet],
    );
    toast.success("Report downloaded.");
  };

  if (!allowed) return null;

  const s = report?.summary;
  const visibleRows = rows.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  return (
    <Dialog
      open={open}
      onClose={syncing ? undefined : onClose}
      fullWidth
      maxWidth="xl"
      PaperProps={{ sx: { height: "92vh", borderRadius: 3 } }}
    >
      <DialogTitle
        component="div"
        sx={{ borderBottom: `1px solid ${T.grey200}`, py: 1.5 }}
      >
        <Stack direction="row" alignItems="center" gap={1.5}>
          <Box sx={{ flex: 1 }}>
            <Typography
              variant="h5"
              fontWeight={700}
              color="var(--rg-tealText)"
            >
              Finance Reports
            </Typography>
            <Typography variant="body2" sx={{ color: T.grey600 }}>
              Pick a period or a consignment number range, then generate.
              Amounts in AED.
            </Typography>
          </Box>
          <IconButton
            onClick={onClose}
            disabled={syncing}
            aria-label="Close report"
          >
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 2, md: 3 }, bgcolor: T.grey50 }}>
        <Box sx={{ pt: 2.5 }}>
          <Paper
            variant="outlined"
            sx={{ p: 2, mb: 2.5, borderRadius: 2.5, borderColor: T.grey200 }}
          >
            <Stack
              direction="row"
              flexWrap="wrap"
              alignItems="flex-end"
              gap={2}
            >
              <TextField
                size="small"
                type="date"
                label="Start date"
                InputLabelProps={{ shrink: true }}
                value={filters.from}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, from: e.target.value }))
                }
                helperText="Consignment created date"
                sx={{ width: { xs: "100%", sm: 190 } }}
              />
              <TextField
                size="small"
                type="date"
                label="End date"
                InputLabelProps={{ shrink: true }}
                value={filters.to}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, to: e.target.value }))
                }
                error={
                  !!(filters.from && filters.to && filters.from > filters.to)
                }
                helperText=" "
                sx={{ width: { xs: "100%", sm: 190 } }}
              />
              <TextField
                size="small"
                label="Consignment from"
                placeholder="C1200"
                value={filters.numberFrom}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, numberFrom: e.target.value }))
                }
                helperText="Optional"
                sx={{ width: { xs: "100%", sm: 170 } }}
              />
              <TextField
                size="small"
                label="Consignment to"
                placeholder="C1350"
                value={filters.numberTo}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, numberTo: e.target.value }))
                }
                helperText="Optional"
                sx={{ width: { xs: "100%", sm: 170 } }}
              />
              <Button
                variant="contained"
                onClick={generate}
                disabled={loading || !!invalid}
                startIcon={
                  loading ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <AssessmentOutlinedIcon />
                  )
                }
                sx={{
                  bgcolor: T.teal,
                  textTransform: "none",
                  fontWeight: 700,
                  px: 3,
                  mb: 2.9,
                  "&:hover": { bgcolor: T.tealDark },
                }}
              >
                Generate report
              </Button>
            </Stack>
          </Paper>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {!report && !error && !loading && (
            <Paper
              variant="outlined"
              sx={{
                p: 6,
                textAlign: "center",
                borderRadius: 2.5,
                borderColor: T.grey200,
              }}
            >
              <AssessmentOutlinedIcon sx={{ fontSize: 44, color: T.grey600 }} />
              <Typography sx={{ fontWeight: 700, mt: 1 }}>
                No report yet
              </Typography>
              <Typography variant="body2" sx={{ color: T.grey600 }}>
                Choose the period or consignment range above and press Generate
                report.
              </Typography>
            </Paper>
          )}

          {report && (
            <>
              {report.truncated && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  The range is large, so only the first 5000 consignments are
                  shown. Narrow the range for a complete report.
                </Alert>
              )}

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "repeat(2, 1fr)",
                    md: "repeat(5, 1fr)",
                  },
                  gap: 1.5,
                  mb: 2.5,
                }}
              >
                <FinStatCard
                  icon={<DescriptionOutlinedIcon />}
                  value={s.total}
                  label="Consignments"
                  sub="In selected range"
                  color={T.teal}
                />
                <FinStatCard
                  icon={<CheckCircleOutlineIcon />}
                  value={s.complete}
                  label="Invoice & bill present"
                  sub={`${s.total ? Math.round((s.complete / s.total) * 100) : 0}% of range`}
                  color={OK}
                />
                <FinStatCard
                  icon={<ReceiptLongOutlinedIcon />}
                  value={s.noInvoice}
                  label="No invoice"
                  sub="Needs invoice"
                  color={WARN}
                />
                <FinStatCard
                  icon={<ReceiptLongOutlinedIcon />}
                  value={s.noBill}
                  label="No vendor bill"
                  sub="Needs bill"
                  color={WARN}
                />
                <FinStatCard
                  icon={<SyncProblemOutlinedIcon />}
                  value={s.pending}
                  label="Not synced with Zoho"
                  sub={`${s.partial} partly synced`}
                  color={BAD}
                />
              </Box>

              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 2.5,
                  borderColor: T.grey200,
                  overflow: "hidden",
                }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  flexWrap="wrap"
                  gap={1}
                  sx={{ px: 2, pt: 1, borderBottom: `1px solid ${T.grey200}` }}
                >
                  <Tabs
                    value={tab}
                    onChange={switchTab}
                    TabIndicatorProps={{ sx: { bgcolor: T.teal } }}
                    sx={{
                      "& .Mui-selected": { color: `${T.teal} !important` },
                    }}
                  >
                    <Tab
                      value="gaps"
                      label="Missing invoices & bills"
                      sx={{ textTransform: "none", fontWeight: 700 }}
                    />
                    <Tab
                      value="sync"
                      label="Zoho sync status"
                      sx={{ textTransform: "none", fontWeight: 700 }}
                    />
                  </Tabs>
                  <ReportDownloadMenu
                    onPdf={downloadPdf}
                    onExcel={exportExcel}
                    disabled={!rows.length}
                    busy={pdfBusy}
                  />
                </Stack>

                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ p: 2 }}>
                  {chips.map((c) => (
                    <Chip
                      key={c.key}
                      clickable
                      onClick={() => {
                        setChip(c.key);
                        setPage(0);
                      }}
                      label={`${c.label} (${countOf(c)})`}
                      sx={{
                        fontWeight: 600,
                        ...(active.key === c.key
                          ? {
                              bgcolor: T.teal,
                              color: "#fff",
                              "&:hover": { bgcolor: T.tealDark },
                            }
                          : { bgcolor: T.grey100 }),
                      }}
                    />
                  ))}
                </Stack>

                {tab === "sync" && (
                  <Box sx={{ px: 2, pb: 2 }}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      flexWrap="wrap"
                      gap={1.5}
                    >
                      <Box
                        sx={{
                          flex: 1,
                          minWidth: 280,
                          bgcolor: T.grey50,
                          border: `1px solid ${T.grey200}`,
                          borderRadius: 2,
                          px: 1.5,
                          py: 1,
                        }}
                      >
                        {SYNC_LEGEND.map(([k, text]) => (
                          <Stack
                            key={k}
                            direction="row"
                            alignItems="center"
                            gap={1}
                            sx={{ py: 0.25 }}
                          >
                            <StatePill color={SYNC_META[k].color}>
                              {SYNC_META[k].label}
                            </StatePill>
                            <Typography
                              variant="caption"
                              sx={{ color: T.grey600 }}
                            >
                              {text}
                            </Typography>
                          </Stack>
                        ))}
                        <Typography
                          variant="caption"
                          sx={{ color: T.grey600, display: "block", mt: 0.5 }}
                        >
                          Sync fetches from Zoho {SYNC_BATCH_SIZE} consignments
                          at a time.
                        </Typography>
                      </Box>
                      <Button
                        variant="contained"
                        onClick={() => setConfirmSync(true)}
                        disabled={syncing || !syncTargets.length}
                        startIcon={
                          syncing ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <SyncIcon />
                          )
                        }
                        sx={{
                          bgcolor: T.teal,
                          textTransform: "none",
                          fontWeight: 700,
                          "&:hover": { bgcolor: T.tealDark },
                        }}
                      >
                        Sync with Zoho ({syncTargets.length})
                      </Button>
                    </Stack>

                    {syncProgress && (
                      <Paper
                        variant="outlined"
                        sx={{ mt: 1.5, p: 1.5, borderColor: T.grey200 }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          flexWrap="wrap"
                          gap={1}
                          sx={{ mb: 1 }}
                        >
                          <Typography sx={{ fontWeight: 700, fontSize: 13 }}>
                            Batch {syncProgress.batch} of{" "}
                            {syncProgress.totalBatches} · {syncProgress.done} of{" "}
                            {syncProgress.total} done
                            {syncProgress.failed
                              ? ` · ${syncProgress.failed} failed`
                              : ""}
                          </Typography>
                          <Button
                            size="small"
                            onClick={() => {
                              stopRef.current = true;
                            }}
                            sx={{ textTransform: "none", color: BAD }}
                          >
                            Stop after this batch
                          </Button>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={(syncProgress.done / syncProgress.total) * 100}
                          sx={{
                            height: 8,
                            borderRadius: 4,
                            bgcolor: T.grey100,
                            "& .MuiLinearProgress-bar": { bgcolor: T.teal },
                          }}
                        />
                      </Paper>
                    )}

                    {syncSummary && (
                      <Alert
                        severity={syncSummary.failed ? "warning" : "success"}
                        onClose={() => setSyncSummary(null)}
                        sx={{ mt: 1.5 }}
                      >
                        {syncSummary.stopped
                          ? "Sync stopped. "
                          : "Sync finished. "}
                        {syncSummary.done - syncSummary.failed} of{" "}
                        {syncSummary.total} consignments synced
                        {syncSummary.empty
                          ? `, ${syncSummary.empty} have no invoices or bills in Zoho`
                          : ""}
                        {syncSummary.failed
                          ? `, ${syncSummary.failed} failed (marked in the list, run Sync again to retry)`
                          : ""}
                        .
                      </Alert>
                    )}
                  </Box>
                )}

                <TableContainer sx={{ maxHeight: 560 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      {tab === "gaps" ? (
                        <TableRow>
                          <TableCell sx={HEAD_SX}>Consignment</TableCell>
                          <TableCell sx={HEAD_SX}>Containers</TableCell>
                          <TableCell sx={HEAD_SX}>Status</TableCell>
                          <TableCell sx={HEAD_SX}>Created</TableCell>
                          <TableCell sx={HEAD_SX}>Customer invoices</TableCell>
                          <TableCell sx={HEAD_SX}>Vendor bills</TableCell>
                          <TableCell sx={HEAD_SX}>Result</TableCell>
                        </TableRow>
                      ) : (
                        <TableRow>
                          <TableCell sx={HEAD_SX}>Consignment</TableCell>
                          <TableCell sx={HEAD_SX}>Containers</TableCell>
                          <TableCell sx={HEAD_SX}>Sync status</TableCell>
                          <TableCell sx={HEAD_SX}>Zoho invoices</TableCell>
                          <TableCell sx={HEAD_SX}>Zoho bills</TableCell>
                        </TableRow>
                      )}
                    </TableHead>
                    <TableBody>
                      {visibleRows.map((r) => (
                        <TableRow key={r.id} hover>
                          <TableCell
                            sx={{ fontWeight: 700, whiteSpace: "nowrap" }}
                          >
                            {r.consignmentNumber}
                            {tab === "sync" && (
                              <Typography
                                variant="caption"
                                sx={{ color: T.grey600, display: "block" }}
                              >
                                {r.status || ""}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ whiteSpace: "nowrap" }}>
                            {r.containers.map((c) => (
                              <Typography
                                key={c.containerNumber}
                                sx={{ fontSize: 13 }}
                              >
                                <Box component="span" sx={{ fontWeight: 700 }}>
                                  {c.containerNumber}
                                </Box>
                                <Box
                                  component="span"
                                  sx={{ color: T.grey600, ml: 0.75 }}
                                >
                                  · {orderText(c.orders)}
                                </Box>
                              </Typography>
                            ))}
                            {!r.containers.length && (
                              <Typography
                                variant="body2"
                                sx={{ color: T.grey600 }}
                              >
                                No containers
                              </Typography>
                            )}
                          </TableCell>
                          {tab === "gaps" ? (
                            <>
                              <TableCell>{r.status || ""}</TableCell>
                              <TableCell sx={{ whiteSpace: "nowrap" }}>
                                {fmtDate(r.createdDate)}
                              </TableCell>
                              <TableCell>
                                <DocCell
                                  count={r.invoiceCount}
                                  drafts={r.invoiceDraftCount}
                                  total={r.invoiceTotalAed}
                                  noun="invoice"
                                />
                              </TableCell>
                              <TableCell>
                                <DocCell
                                  count={r.billCount}
                                  drafts={r.billDraftCount}
                                  total={r.billTotalAed}
                                  noun="bill"
                                />
                              </TableCell>
                              <TableCell>
                                {!r.invoiceCount && !r.billCount ? (
                                  <StatePill color={BAD}>
                                    No invoice & no bill
                                  </StatePill>
                                ) : !r.invoiceCount ? (
                                  <StatePill color={WARN}>No invoice</StatePill>
                                ) : !r.billCount ? (
                                  <StatePill color={WARN}>No bill</StatePill>
                                ) : (
                                  <StatePill color={OK}>Complete</StatePill>
                                )}
                              </TableCell>
                            </>
                          ) : (
                            <>
                              <TableCell>
                                {syncMap[r.id] === "running" ? (
                                  <Stack
                                    direction="row"
                                    alignItems="center"
                                    gap={0.75}
                                  >
                                    <CircularProgress
                                      size={14}
                                      sx={{ color: T.teal }}
                                    />
                                    <Typography
                                      variant="caption"
                                      sx={{ fontWeight: 700, color: T.teal }}
                                    >
                                      Syncing
                                    </Typography>
                                  </Stack>
                                ) : syncMap[r.id] === "fail" ? (
                                  <StatePill color={BAD}>Sync failed</StatePill>
                                ) : (
                                  <StatePill
                                    color={SYNC_META[r.syncState].color}
                                  >
                                    {SYNC_META[r.syncState].label}
                                  </StatePill>
                                )}
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: T.grey600,
                                    display: "block",
                                    mt: 0.5,
                                    maxWidth: 220,
                                    lineHeight: 1.35,
                                  }}
                                >
                                  {describeSync(r)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <SyncCell
                                  count={r.invoiceCount}
                                  drafts={r.invoiceDraftCount}
                                  first={r.invoiceFirstDate}
                                  last={r.invoiceLastDate}
                                  by={r.invoiceSyncedBy}
                                  at={r.invoiceSyncedAt}
                                  empty={
                                    r.syncState === "pending"
                                      ? "Not pulled yet"
                                      : "No invoice found in Zoho"
                                  }
                                />
                              </TableCell>
                              <TableCell>
                                <SyncCell
                                  count={r.billCount}
                                  drafts={r.billDraftCount}
                                  first={r.billFirstDate}
                                  last={r.billLastDate}
                                  by={r.billSyncedBy}
                                  at={r.billSyncedAt}
                                  empty={
                                    r.syncState === "pending"
                                      ? "Not pulled yet"
                                      : "No bill found in Zoho"
                                  }
                                />
                              </TableCell>
                            </>
                          )}
                        </TableRow>
                      ))}
                      {!visibleRows.length && (
                        <TableRow>
                          <TableCell
                            colSpan={tab === "gaps" ? 7 : 5}
                            align="center"
                            sx={{ py: 5, color: T.grey600 }}
                          >
                            No consignments match this filter.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination
                  component="div"
                  count={rows.length}
                  page={page}
                  onPageChange={(_, p) => setPage(p)}
                  rowsPerPage={rowsPerPage}
                  onRowsPerPageChange={(e) => {
                    setRowsPerPage(parseInt(e.target.value, 10));
                    setPage(0);
                  }}
                  rowsPerPageOptions={[25, 50, 100]}
                />
              </Paper>
              <Typography
                variant="caption"
                sx={{ color: T.grey600, display: "block", mt: 1 }}
              >
                Generated{" "}
                {dayjs(report.generatedAt).format("DD MMM YYYY, HH:mm")}. Draft
                documents are included; void documents are not counted.
              </Typography>
            </>
          )}
        </Box>
      </DialogContent>
      <Dialog open={confirmSync} onClose={() => setConfirmSync(false)}>
        <DialogTitle>Sync with Zoho</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Fetch invoices and bills from Zoho for {syncTargets.length}{" "}
            consignment{syncTargets.length === 1 ? "" : "s"}, {SYNC_BATCH_SIZE}{" "}
            at a time. Documents found are saved in the portal and recorded as
            synced by you. Keep this window open until it finishes.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmSync(false)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={startSync}
            sx={{
              bgcolor: T.teal,
              textTransform: "none",
              fontWeight: 700,
              "&:hover": { bgcolor: T.tealDark },
            }}
          >
            Start sync
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
