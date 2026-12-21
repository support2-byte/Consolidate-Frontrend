import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { toast } from "react-toastify";
import { api } from "../../libs/client";

const SOURCES = {
  shipment: "Shipment update",
  kyc: "KYC",
  confirmation: "Booking confirmation",
  invoice: "Invoice",
  signing: "Signing",
  storage: "Storage reminder",
};

const PREVIEW_PATH = {
  signing: (id) => `/api/notifications/signing-emails/${id}`,
  storage: (id) => `/api/notifications/storage-reminder-emails/${id}`,
};

const STATUS_COLOR = {
  sent: "success",
  failed: "error",
  pending: "warning",
  processing: "info",
  skipped: "default",
};

const label = (v) =>
  String(v || "")
    .replace(/_/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

const fmt = (v) =>
  v
    ? new Date(v).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export default function CustomerEmailsTab({ zohoId }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [source, setSource] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setPage(0);
    api
      .get(`/api/customers/${encodeURIComponent(zohoId)}/emails`)
      .then(({ data }) => active && setRows(data.emails || []))
      .catch(
        (err) =>
          active &&
          setError(err.response?.data?.message || "Failed to load emails."),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [zohoId]);

  const filtered = useMemo(
    () => (source === "all" ? rows : rows.filter((r) => r.source === source)),
    [rows, source],
  );
  const visible = filtered.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const openPreview = async (row) => {
    setPreview({ row, html: null });
    try {
      const { data } = await api.get(PREVIEW_PATH[row.source](row.id));
      setPreview({ row, html: data.html || "" });
    } catch {
      toast.error("Failed to load the email preview.");
      setPreview(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ py: 5, textAlign: "center" }}>
        <CircularProgress size={26} />
      </Box>
    );
  }
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Stack spacing={1.5}>
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
      >
        <TextField
          select
          size="small"
          label="Type"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(0);
          }}
          sx={{ minWidth: 190 }}
        >
          <MenuItem value="all">All types</MenuItem>
          {Object.entries(SOURCES).map(([k, v]) => (
            <MenuItem key={k} value={k}>
              {v}
            </MenuItem>
          ))}
        </TextField>
        <Typography variant="caption" color="text.secondary">
          {filtered.length} email{filtered.length === 1 ? "" : "s"} sent to this
          customer's email address
        </Typography>
      </Stack>

      {filtered.length === 0 ? (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ py: 3, textAlign: "center" }}
        >
          No emails found.
        </Typography>
      ) : (
        <Paper variant="outlined" sx={{ borderRadius: 2 }}>
          <TableContainer>
            <Table size="small" sx={{ tableLayout: "auto" }}>
              <TableHead>
                <TableRow>
                  <TableCell>Email</TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                    Sent To
                  </TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                    Date
                  </TableCell>
                  <TableCell padding="checkbox" />
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((r) => {
                  const st = String(r.status || "").toLowerCase();
                  return (
                    <TableRow key={`${r.source}-${r.id}`} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {SOURCES[r.source]}
                          {r.emailType &&
                          r.source !== "confirmation" &&
                          r.source !== "kyc" &&
                          r.source !== "signing" &&
                          r.source !== "storage"
                            ? ` · ${label(r.emailType)}`
                            : ""}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {r.reference || "—"}
                        </Typography>
                      </TableCell>
                      <TableCell
                        sx={{ display: { xs: "none", md: "table-cell" } }}
                      >
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ maxWidth: 220 }}
                        >
                          {r.recipientName || "—"}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          noWrap
                          sx={{ display: "block", maxWidth: 220 }}
                        >
                          {r.recipientEmail}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Tooltip
                          title={r.lastError || ""}
                          arrow
                          disableHoverListener={!r.lastError}
                        >
                          <Chip
                            size="small"
                            variant="outlined"
                            color={STATUS_COLOR[st] || "default"}
                            label={label(st) || "—"}
                          />
                        </Tooltip>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: { xs: "block", sm: "none" },
                            mt: 0.25,
                          }}
                        >
                          {fmt(r.sentAt || r.createdAt)}
                        </Typography>
                      </TableCell>
                      <TableCell
                        sx={{
                          display: { xs: "none", sm: "table-cell" },
                          whiteSpace: "nowrap",
                        }}
                      >
                        <Typography variant="body2">
                          {fmt(r.sentAt || r.createdAt)}
                        </Typography>
                        {!r.sentAt && (
                          <Typography variant="caption" color="text.secondary">
                            Queued
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell padding="checkbox">
                        {PREVIEW_PATH[r.source] && (
                          <Tooltip title="Preview">
                            <IconButton
                              size="small"
                              onClick={() => openPreview(r)}
                            >
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={filtered.length}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50]}
          />
        </Paper>
      )}

      <Dialog
        open={!!preview}
        onClose={() => setPreview(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { height: "80vh" } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            pr: 1,
          }}
        >
          <Typography variant="subtitle1" fontWeight={700}>
            {preview ? SOURCES[preview.row.source] : ""} ·{" "}
            {preview?.row.reference || ""}
          </Typography>
          <IconButton size="small" onClick={() => setPreview(null)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, display: "flex" }}>
          {preview?.html == null ? (
            <Box sx={{ m: "auto" }}>
              <CircularProgress />
            </Box>
          ) : (
            <iframe
              title="email-preview"
              srcDoc={preview.html}
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              style={{ flex: 1, width: "100%", border: "none" }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
