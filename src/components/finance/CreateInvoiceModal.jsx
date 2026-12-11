import { useState, useEffect, useRef, useContext, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Grid,
  Stack,
  Typography,
  TextField,
  Button,
  IconButton,
  Divider,
  CircularProgress,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { generateInvoicePDF } from "../../generators/invoiceGenerator";
import { pdfDocToPngBlob } from "../../libs/pdfToPng";
import { AppContext } from "../../context/AppContext";

const DEFAULT_BASE_RATE = 50;
const DEFAULT_TAX_PERCENT = 5;

const normalizeName = (v) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(mr|mrs|ms|miss|dr|eng|sir|madam)\b\s*/, "")
    .trim();

const CreateInvoiceModal = ({
  open,
  onClose,
  order,
  receiverId,
  receiverName,
  itemRef,
  category,
  subcategory,
  overstayDays,
  onCreated,
}) => {
  const { getSystemRate, zohoInvoices } = useContext(AppContext);
  const [baseRate, setBaseRate] = useState(
    getSystemRate("overstay_rate", DEFAULT_BASE_RATE),
  );
  const [taxPercent, setTaxPercent] = useState(
    getSystemRate("tax", DEFAULT_TAX_PERCENT),
  );
  const [discount, setDistount] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const previewUrlRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (open) {
      setBaseRate(getSystemRate("overstay_rate", DEFAULT_BASE_RATE));
      setTaxPercent(getSystemRate("tax", DEFAULT_TAX_PERCENT));
      setCreatedInvoice(null);
    }
  }, [open, itemRef]);

  const subtotal = (Number(baseRate) || 0) * (Number(overstayDays) || 0);
  const taxAmount = subtotal * ((Number(taxPercent) || 0) / 100);
  const total = subtotal + taxAmount - (Number(discount) || 0);

  const localDueInvoices = useMemo(
    () =>
      (zohoInvoices || [])
        .filter(
          (i) =>
            i.order_number &&
            i.order_number === order?.rgl_booking_number &&
            normalizeName(i.customer_name) === normalizeName(receiverName) &&
            !["paid", "void"].includes(i.status) &&
            i.balance > 0 &&
            i.currency_code === "AED",
        )
        .map((i) => ({
          zohoInvoiceId: i.invoice_id,
          invoiceNumber: i.invoice_number,
          dueDate: i.due_date,
          balance: i.balance,
        })),
    [zohoInvoices, order?.rgl_booking_number, receiverName],
  );
  const dueInvoices = createdInvoice?.dueInvoices ?? localDueInvoices;
  const dueAmount = dueInvoices.reduce((s, d) => s + Number(d.balance || 0), 0);
  const grandTotal = total + dueAmount;

  const buildPreview = async () => {
    if (!open) return;
    setPreviewLoading(true);
    try {
      const doc = await generateInvoicePDF({
        invoiceId: createdInvoice?.invoiceId || "Pending",
        orderFormNumber: order?.rgl_booking_number,
        receiverName,
        category,
        subcategory,
        overstayDays,
        baseRate,
        taxPercent,
        subtotal,
        total: grandTotal,
        dueInvoices,
        discount,
        dueAmount,
        invoiceDate:
          createdInvoice?.createdAt || createdInvoice?.created_at || new Date(),
        dueDate: createdInvoice?.dueAt || createdInvoice?.due_at,
        download: false,
      });
      const pngBlob = await pdfDocToPngBlob(doc);
      const url = URL.createObjectURL(pngBlob);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = url;
      setPreviewUrl(url);
    } catch (err) {
      console.error("Invoice preview generation failed:", err);
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      buildPreview();
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [
    open,
    baseRate,
    taxPercent,
    discount,
    overstayDays,
    receiverName,
    category,
    subcategory,
    createdInvoice,
  ]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const { data } = await api.post(`/api/invoices/overstayed`, {
        orderId: order.id,
        receiverId,
        itemRef,
        category,
        subcategory,
        overstayDays,
        baseRate: Number(baseRate) || 0,
        taxPercent: Number(taxPercent) || 0,
        subtotal: Number(subtotal.toFixed(2)),
        total: Number(total.toFixed(2)),
        discount: Number((Number(discount) || 0).toFixed(2)),
      });
      setCreatedInvoice(data.invoice);
      toast.success("Invoice created and notification queued");
      onCreated?.(data.invoice);
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to create invoice");
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!createdInvoice) return;
    try {
      await generateInvoicePDF({
        invoiceId: createdInvoice.invoiceId,
        orderFormNumber: order?.rgl_booking_number,
        receiverName,
        category,
        subcategory,
        overstayDays,
        baseRate,
        taxPercent,
        subtotal,
        total: grandTotal,
        dueInvoices,
        discount,
        invoiceDate:
          createdInvoice.createdAt || createdInvoice.created_at || new Date(),
        dueDate: createdInvoice.dueAt || createdInvoice.due_at,
        download: true,
      });
    } catch (err) {
      console.error("Invoice PDF generation failed:", err);
      toast.error("Failed to generate invoice PDF");
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle
        sx={{
          bgcolor: "#0d6c6a",
          color: "#fff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box>
          <Typography variant="h6">Create Overstayed Invoice</Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>
            {order?.booking_ref} • {receiverName || "—"} • {itemRef}
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: "#fff" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ mt: 2 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                display: "block",
                mb: 1,
              }}
            >
              Invoice Details
            </Typography>
            <Stack spacing={2}>
              <TextField
                fullWidth
                size="small"
                label="Category"
                value={category || ""}
                disabled
              />
              <TextField
                fullWidth
                size="small"
                label="Sub-Category"
                value={subcategory || ""}
                disabled
              />
              <TextField
                fullWidth
                size="small"
                label="Receiver"
                value={receiverName || ""}
                disabled
              />
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Overstayed Days"
                value={overstayDays ?? 0}
                disabled
              />
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Base Rate (per day)"
                value={baseRate}
                inputProps={{ min: 0, step: "0.01" }}
                onChange={(e) => setBaseRate(e.target.value)}
                disabled={!!createdInvoice}
              />
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Tax (%)"
                value={taxPercent}
                inputProps={{ min: 0, step: "0.01" }}
                onChange={(e) => setTaxPercent(e.target.value)}
                disabled={!!createdInvoice}
              />
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Discount (AED)"
                value={discount}
                inputProps={{ min: 0 }}
                onChange={(e) => setDistount(e.target.value)}
                disabled={!!createdInvoice}
              />

              <Divider />

              <Box
                sx={{
                  bgcolor: (t) => t.palette.mode === "dark" ? "#243044" : "#f7f8fa",
                  borderRadius: 1.5,
                  p: 1.5,
                }}
              >
                <Stack direction="row" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {subtotal.toFixed(2)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Tax ({Number(taxPercent) || 0}%)
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {taxAmount.toFixed(2)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Discount ({Number(discount) || 0} AED)
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {discount}
                  </Typography>
                </Stack>
                {dueAmount > 0 && (
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    mb={0.5}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Previous Due ({dueInvoices.length})
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {dueAmount.toFixed(2)}
                    </Typography>
                  </Stack>
                )}
                <Divider sx={{ my: 1 }} />
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body1" fontWeight={700}>
                    Total
                  </Typography>
                  <Typography variant="body1" fontWeight={700} color="#f58220">
                    {grandTotal.toFixed(2)}
                  </Typography>
                </Stack>
              </Box>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              mb={1}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 700, color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a" }}
              >
                Invoice Preview
              </Typography>
              {createdInvoice && (
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    color: (t) => t.palette.mode === "dark" ? "#9edba1" : "#2e7d32",
                    bgcolor: (t) => t.palette.mode === "dark" ? "#223d39" : "#e8f5e9",
                    px: 1,
                    py: 0.25,
                    borderRadius: 1,
                  }}
                >
                  Saved as{" "}
                  {createdInvoice.invoiceId || createdInvoice.invoice_id}
                </Typography>
              )}
            </Stack>
            <Box
              sx={{
                border: (t) => `1px solid ${t.palette.divider}`,
                borderRadius: 1.5,
                p: previewUrl ? 1 : 3,
                minHeight: 460,
                bgcolor: (t) => t.palette.mode === "dark" ? "#2f3b52" : "#f0f1f3",
                display: "flex",
                alignItems: previewUrl ? "flex-start" : "center",
                justifyContent: "center",
                overflow: "auto",
                position: "relative",
              }}
            >
              {previewLoading && (
                <Box
                  sx={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    bgcolor: (t) => t.palette.mode === "dark" ? "rgba(15,23,42,0.9)" : "rgba(255,255,255,0.9)",
                    borderRadius: "50%",
                    p: 0.5,
                    display: "flex",
                  }}
                >
                  <CircularProgress size={16} />
                </Box>
              )}
              {previewUrl ? (
                <Box
                  component="img"
                  src={previewUrl}
                  alt="Invoice preview"
                  sx={{
                    width: "100%",
                    borderRadius: 1,
                    boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
                    bgcolor: "background.paper",
                  }}
                />
              ) : (
                <Typography color="text.secondary" variant="body2">
                  Generating preview...
                </Typography>
              )}
            </Box>

            <Button
              variant="outlined"
              disabled={!createdInvoice}
              onClick={handleDownloadPdf}
              sx={{ mt: 2 }}
            >
              Download PDF
            </Button>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: (t) => `1px solid ${t.palette.divider}` }}>
        <Button onClick={onClose}>Close</Button>
        <Button
          variant="contained"
          disabled={creating || !!createdInvoice}
          onClick={handleCreate}
          sx={{ bgcolor: "#f58220", "&:hover": { bgcolor: "#d96f10" } }}
        >
          {creating
            ? "Creating..."
            : createdInvoice
              ? "Invoice Created"
              : "Create Invoice"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CreateInvoiceModal;
