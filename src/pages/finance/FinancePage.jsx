import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TablePagination,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { DocTable } from "../../components/finance/DocTable";
import FinanceReportsModal from "../../components/finance/FinanceReportsModal";
import { FinStatCard } from "../../components/finance/FinancePage.parts";
import {
  T,
  docPaidAed,
  docTotalAed,
  fmtAed,
  quickRanges,
  sumBy,
} from "../../utils/finance/FinancePage.helpers";

export default function FinanceOverview() {
  const { isSuperAdmin, isAdmin } = useAuth();
  const allowed = isSuperAdmin() || isAdmin();

  const ranges = useMemo(quickRanges, []);
  const [range, setRange] = useState({ from: "", to: "" });
  const [rfdOnly, setRfdOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [view, setView] = useState("invoices");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [previewingId, setPreviewingId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [reportsOpen, setReportsOpen] = useState(false);

  const invalidRange = range.from && range.to && range.from > range.to;

  const load = useCallback(async () => {
    if (!allowed || invalidRange) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/api/zoho-invoice/finance/overview", {
        params: {
          from: range.from || undefined,
          to: range.to || undefined,
          rfdOnly: rfdOnly || undefined,
        },
      });
      setOrders(data.orders || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load finance overview.",
      );
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [allowed, invalidRange, range.from, range.to, rfdOnly]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => setPage(0), [search, view, orders]);

  const openPreview = async (kind, doc) => {
    setPreviewingId(doc.id);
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
      setPreviewingId(null);
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    const has = (v) =>
      String(v ?? "")
        .toLowerCase()
        .includes(q);
    return orders.filter(
      (o) =>
        has(o.formNo) ||
        has(o.bookingRef) ||
        [...o.invoices, ...o.vendorBills].some(
          (d) =>
            has(d.number) ||
            has(d.customer) ||
            has(d.vendor) ||
            has(d.consignmentNumber),
        ),
    );
  }, [orders, search]);

  const invoices = useMemo(() => visible.flatMap((o) => o.invoices), [visible]);
  const bills = useMemo(() => visible.flatMap((o) => o.vendorBills), [visible]);

  const stats = useMemo(() => {
    const liveInv = invoices.filter((d) => d.status !== "void");
    const liveBills = bills.filter((d) => d.status !== "void");
    const invoiceTotal = sumBy(liveInv, docTotalAed);
    const vendorTotal = sumBy(liveBills, docTotalAed);
    return {
      liveInv,
      liveBills,
      invoiceTotal,
      vendorTotal,
      received: sumBy(liveInv, docPaidAed),
      paidOut: sumBy(liveBills, docPaidAed),
      net: invoiceTotal - vendorTotal,
      missing: [...liveInv, ...liveBills].filter((d) => d.totalAed == null)
        .length,
    };
  }, [invoices, bills]);

  const isInvoices = view === "invoices";
  const groups = useMemo(
    () =>
      visible
        .map((o) => ({
          orderId: o.orderId,
          formNo: o.formNo,
          bookingRef: o.bookingRef,
          rfdDate: o.rfdDate,
          docs: isInvoices ? o.invoices : o.vendorBills,
        }))
        .filter((g) => g.docs.length > 0),
    [visible, isInvoices],
  );

  if (!allowed)
    return (
      <Box sx={{ p: { xs: 0.5, sm: 3 } }}>
        <Alert severity="error">You do not have access to this page.</Alert>
      </Box>
    );

  const margin =
    stats.invoiceTotal > 0
      ? `${((stats.net / stats.invoiceTotal) * 100).toFixed(1)}% Margin`
      : "- Margin";
  const activeQuick = ranges.find(
    (r) => r.from === range.from && r.to === range.to,
  )?.key;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        gap={1}
        sx={{ mb: 2.5 }}
      >
        <Box sx={{ flex: 1, minWidth: 260 }}>
          <Typography variant="h5" fontWeight={700} color="var(--rg-tealText)">
            Finance Overview
          </Typography>
          <Typography variant="body2" sx={{ color: T.grey600 }}>
            All orders · amounts in AED · date range filters by invoice date /
            bill date
          </Typography>
        </Box>
        <Button
          variant="contained"
          size="small"
          onClick={() => setReportsOpen(true)}
          startIcon={<AssessmentOutlinedIcon />}
          sx={{
            bgcolor: T.teal,
            textTransform: "none",
            fontWeight: 700,
            "&:hover": { bgcolor: T.tealDark },
          }}
        >
          Reports
        </Button>
        <Button
          variant="outlined"
          size="small"
          onClick={load}
          disabled={loading}
          startIcon={
            loading ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              <RefreshIcon />
            )
          }
          sx={{
            borderColor: T.teal,
            color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
          }}
        >
          Refresh
        </Button>
      </Stack>

      <Paper
        variant="outlined"
        sx={{ p: 2, mb: 2.5, borderRadius: 2.5, borderColor: T.grey200 }}
      >
        <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5}>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {ranges.map((r) => (
              <Chip
                key={r.key}
                label={r.label}
                clickable
                onClick={() => setRange({ from: r.from, to: r.to })}
                sx={{
                  fontWeight: 600,
                  ...(activeQuick === r.key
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
          <Box sx={{ flex: 1 }} />
          {[
            ["from", "From date"],
            ["to", "To date"],
          ].map(([k, label]) => (
            <Stack key={k} direction="row" alignItems="center" spacing={0.75}>
              <Typography
                variant="caption"
                sx={{ color: T.grey600, fontWeight: 600, whiteSpace: "nowrap" }}
              >
                {label}
              </Typography>
              <TextField
                size="small"
                type="date"
                value={range[k]}
                onChange={(e) =>
                  setRange((r) => ({ ...r, [k]: e.target.value }))
                }
                error={!!invalidRange}
                inputProps={{ "aria-label": label }}
                sx={{ width: 160 }}
              />
            </Stack>
          ))}
        </Stack>
        <Stack
          direction="row"
          flexWrap="wrap"
          alignItems="center"
          gap={2}
          sx={{ mt: 1.5 }}
        >
          <TextField
            size="small"
            placeholder="Search form no, document, party, consignment"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: "100%", sm: 440 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={rfdOnly}
                onChange={(e) => setRfdOnly(e.target.checked)}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                  "&.Mui-checked": {
                    color: (t) =>
                      t.palette.mode === "dark" ? "#5eead4" : T.teal,
                  },
                }}
              />
            }
            label={
              <Typography variant="body2">
                Only orders with RFD date (overdue is counted from RFD date)
              </Typography>
            }
          />
        </Stack>
        {invalidRange && (
          <Typography
            variant="caption"
            color="error"
            sx={{ mt: 1, display: "block" }}
          >
            The "from" date is after the "to" date.
          </Typography>
        )}
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={3}>
        {stats.missing > 0 && (
          <Alert severity="warning">
            {stats.missing} document{stats.missing > 1 ? "s have" : " has"} no
            exchange rate yet, so {stats.missing > 1 ? "they are" : "it is"} not
            in the AED totals. Open the order's Finance tab and click Sync Zoho
            to load the rate.
          </Alert>
        )}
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
            value={fmtAed(stats.invoiceTotal)}
            label="Total Invoice"
            sub={`${stats.liveInv.length} Invoices`}
          />
          <FinStatCard
            color="#d97706"
            icon={<ReceiptLongOutlinedIcon />}
            value={fmtAed(stats.vendorTotal)}
            label="Total Bills"
            sub={`${stats.liveBills.length} Bills`}
          />
          <FinStatCard
            color="#16a34a"
            icon={<AccountBalanceWalletOutlinedIcon />}
            value={fmtAed(stats.received)}
            label="Total Received"
            sub={`${stats.liveInv.filter((d) => docPaidAed(d) > 0).length} Receipts`}
          />
          <FinStatCard
            color="#7c3aed"
            icon={<CreditCardOutlinedIcon />}
            value={fmtAed(stats.paidOut)}
            label="Total Bills Paid"
            sub={`${stats.liveBills.filter((d) => docPaidAed(d) > 0).length} Payments`}
          />
          <FinStatCard
            color="#059669"
            icon={<TrendingUpIcon />}
            value={fmtAed(stats.net)}
            label="Net Profit"
            sub={margin}
          />
        </Box>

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
            value={view}
            onChange={(_, v) => v && setView(v)}
          >
            <ToggleButton
              value="invoices"
              sx={{ textTransform: "none", px: 2.5 }}
            >
              Invoices ({invoices.length})
            </ToggleButton>
            <ToggleButton value="bills" sx={{ textTransform: "none", px: 2.5 }}>
              Bills ({bills.length})
            </ToggleButton>
          </ToggleButtonGroup>
          <Typography variant="caption" color="text.secondary">
            Click a form number to collapse or expand. Void documents are
            excluded from totals.
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <CircularProgress
              size={28}
              sx={{
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              }}
            />
          </Box>
        ) : (
          <Box>
            <DocTable
              groups={groups}
              kind={isInvoices ? "Invoice" : "Bill"}
              partyLabel={isInvoices ? "Customer" : "Vendor"}
              partyKey={isInvoices ? "customer" : "vendor"}
              onPreview={openPreview}
              previewingId={previewingId}
              page={page}
              rowsPerPage={rowsPerPage}
            />
            <TablePagination
              component="div"
              rowsPerPageOptions={[10, 25, 50, 100]}
              count={groups.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(_, p) => setPage(p)}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              labelRowsPerPage="Orders per page"
            />
          </Box>
        )}
      </Stack>

      <Dialog
        open={!!previewDoc}
        onClose={closePreview}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            bgcolor: T.teal,
            color: "#fff",
          }}
        >
          {previewDoc?.kind} {previewDoc?.doc?.number}
          <IconButton onClick={closePreview} sx={{ color: "#fff" }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        {previewDoc && (
          <Box
            component="iframe"
            src={previewDoc.url}
            title="Document preview"
            sx={{ border: 0, width: "100%", height: "75vh" }}
          />
        )}
      </Dialog>
      <FinanceReportsModal
        open={reportsOpen}
        onClose={() => setReportsOpen(false)}
      />
    </Box>
  );
}
