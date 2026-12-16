import { useEffect, useState, useCallback, useMemo } from "react";
import { Box, Table, TableHead, TableRow, TableCell, TableBody, Paper, Dialog, DialogContent, IconButton, Button, CircularProgress, Chip, Typography, Stack, TextField, InputAdornment, DialogTitle, DialogActions, useMediaQuery, ToggleButton, ToggleButtonGroup } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { OrderConfirmation } from "../../generators/orderConfirmationGenerator";
import { BookingRow } from "../../components/bookings/BookingConfirmations.parts";
import { FILTERS, downloadFile, isWaiting, needsReview, rowParties, safeName, senderApproved } from "../../utils/bookings/BookingConfirmations.helpers";

export default function BookingConfirmationsPage() {
  const fullScreen = useMediaQuery("(max-width:600px)");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [q, setQ] = useState("");
  const [view, setView] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [docHtml, setDocHtml] = useState(null);
  const [docSrc, setDocSrc] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState("");
  const [docData, setDocData] = useState(null);
  const [docRole, setDocRole] = useState("receiver");
  const [docTitle, setDocTitle] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data } = await api.get("/api/signing/bookings/overview");
      setBookings(data.bookings || []);
    } catch {
      setLoadError("Could not load booking confirmations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      attention: bookings.filter(needsReview).length,
      waiting: bookings.filter((b) => !b.imported_order_id && isWaiting(b))
        .length,
      ready: bookings.filter((b) => !b.imported_order_id && senderApproved(b))
        .length,
      imported: bookings.filter((b) => b.imported_order_id).length,
    }),
    [bookings],
  );

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return bookings.filter((b) => {
      if (view === "attention" && !needsReview(b)) return false;
      if (view === "waiting" && (b.imported_order_id || !isWaiting(b)))
        return false;
      if (view === "ready" && (b.imported_order_id || !senderApproved(b)))
        return false;
      if (view === "imported" && !b.imported_order_id) return false;
      if (!term) return true;
      const hay = [
        b.form_id,
        b.company_name,
        b.subject,
        b.mode,
        b.imported_rgl_booking_number,
        ...rowParties(b).flatMap((p) =>
          p ? [p.name, p.email, p.companyName] : [],
        ),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(term);
    });
  }, [bookings, q, view]);

  const openDoc = async (id, role) => {
    setModalOpen(true);
    setDocHtml(null);
    setDocSrc(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/api/booking/${id}`);
      setDocData(data);
      setDocRole(role);
      setDocTitle(data.booking?.form_id || "");
      setDocHtml(
        OrderConfirmation(data.orderData, data.company, () => "", role),
      );
    } catch {
      setDetailError("Failed to load booking document.");
    } finally {
      setDetailLoading(false);
    }
  };

  const viewParty = async (booking, role, party) => {
    if (!party || !party.submittedAt) return openDoc(booking.id, role);
    setModalOpen(true);
    setDocHtml(null);
    setDocSrc(null);
    setDocData(null);
    setDocTitle(booking.form_id);
    setDocRole(role);
    setDetailError(null);
    setDetailLoading(true);
    try {
      if (party.managed && party.requestId && party.documentId) {
        const { data } = await api.get(
          `/api/signing/requests/${party.requestId}/documents/${party.documentId}`,
        );
        setDocHtml(data.document?.html || "");
      } else if (party.formUrl) {
        setDocSrc(party.formUrl);
      } else {
        await openDoc(booking.id, role);
      }
    } catch {
      setDetailError("Failed to load the signed form.");
    } finally {
      setDetailLoading(false);
    }
  };

  const [deciding, setDeciding] = useState(null);

  const decide = async (party, decision, note = "") => {
    if (deciding) return false;
    setDeciding(`${party.documentId}:${decision}`);
    try {
      await api.post(
        `/api/signing/requests/${party.requestId}/documents/${party.documentId}/review`,
        { decision, note },
      );
      toast.success(decision === "approved" ? "Approved" : "Rejected");
      load();
      return true;
    } catch (e) {
      toast.error(e?.response?.data?.message || "Something went wrong");
      return false;
    } finally {
      setDeciding(null);
    }
  };

  const onDecide = (party, decision) => {
    if (decision === "approved") return decide(party, "approved");
    setRejectNote("");
    setRejectTarget(party);
  };

  const switchDocRole = (role) => {
    if (!role || !docData) return;
    setDocRole(role);
    setDocHtml(
      OrderConfirmation(docData.orderData, docData.company, () => "", role),
    );
  };

  const downloadDocHtml = () => {
    if (!docHtml) return;
    const blob = new Blob([docHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName(docTitle || "booking-confirmation")} ${docRole}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const printDoc = () => {
    const frame = document.getElementById("booking-doc-frame");
    if (frame?.contentWindow) {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setDocHtml(null);
    setDocSrc(null);
    setDocData(null);
    setDetailError(null);
  };

  return (
    <Box sx={{ maxWidth: "100%", mx: "auto", py: 4, px: { xs: 2, md: 4 } }}>
      <Typography variant="h4" fontWeight="bold" color="#f58220">
        Booking Confirmations
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Every booking form with its sender, receiver, documents and import
        status in one place.
      </Typography>

      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        alignItems={{ md: "center" }}
        sx={{ mb: 2 }}
      >
        <TextField
          size="small"
          placeholder="Search form ID, company, sender, receiver…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          sx={{ minWidth: { md: 360 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {FILTERS.map((f) => {
            const n = f.value === "all" ? bookings.length : counts[f.value];
            const active = view === f.value;
            return (
              <Chip
                key={f.value}
                clickable
                onClick={() => setView(f.value)}
                color={active ? "primary" : "default"}
                variant={active ? "filled" : "outlined"}
                label={`${f.label} · ${n}`}
              />
            );
          })}
        </Stack>
        <Box sx={{ flex: 1 }} />
        <Button onClick={load} size="small" sx={{ textTransform: "none" }}>
          Refresh
        </Button>
      </Stack>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : loadError ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography color="error">{loadError}</Typography>
        </Paper>
      ) : (
        <Paper>
          <Box sx={{ width: "100%", overflowX: "auto" }}>
          <Table sx={{ minWidth: { xs: 640, md: 0 } }}>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" />
                <TableCell>Form</TableCell>
                <TableCell>Company</TableCell>
                <TableCell>Route &amp; cargo</TableCell>
                <TableCell>Sender</TableCell>
                <TableCell>Receiver</TableCell>
                <TableCell>Order</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((b) => (
                <BookingRow
                  key={b.id}
                  b={b}
                  open={expanded === b.id}
                  onToggle={() => setExpanded(expanded === b.id ? null : b.id)}
                  onViewDoc={viewParty}
                  onDecide={onDecide}
                  deciding={deciding}
                />
              ))}
              {!visible.length && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">
                      No booking confirmations match.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          </Box>
        </Paper>
      )}

      <Dialog
        open={modalOpen}
        onClose={closeModal}
        maxWidth="md"
        fullWidth
        fullScreen={fullScreen}
        PaperProps={{
          sx: { borderRadius: fullScreen ? 0 : 3, overflow: "hidden" },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 3,
            py: 2,
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography variant="subtitle1" fontWeight={600} noWrap>
            Booking form {docTitle}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            {docSrc && (
              <Button
                size="small"
                startIcon={<DownloadOutlinedIcon />}
                onClick={() =>
                  downloadFile(docSrc, `${safeName(docTitle)} ${docRole}.pdf`)
                }
                sx={{ textTransform: "none" }}
              >
                Download PDF
              </Button>
            )}
            {docHtml && (
              <>
                <Button
                  size="small"
                  startIcon={<DownloadOutlinedIcon />}
                  onClick={downloadDocHtml}
                  sx={{ textTransform: "none" }}
                >
                  Download
                </Button>
                <Button
                  size="small"
                  onClick={printDoc}
                  sx={{ textTransform: "none" }}
                >
                  Print / Save PDF
                </Button>
              </>
            )}
            <IconButton onClick={closeModal} size="small" edge="end">
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>
        <DialogContent sx={{ p: 0 }}>
          {detailLoading && (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                py: 10,
              }}
            >
              <CircularProgress size={28} sx={{ mb: 2 }} />
              <Typography variant="body2" color="text.secondary">
                Loading document…
              </Typography>
            </Box>
          )}
          {!detailLoading && detailError && (
            <Box sx={{ py: 8, textAlign: "center", px: 3 }}>
              <Typography variant="body2" color="error">
                {detailError}
              </Typography>
            </Box>
          )}
          {!detailLoading && !detailError && docSrc && (
            <iframe
              title="signed-form"
              src={docSrc}
              style={{
                width: "100%",
                height: "82vh",
                border: "none",
                display: "block",
              }}
            />
          )}
          {!detailLoading && !detailError && docHtml && (
            <>
              {docData && (
                <Box
                  sx={{
                    p: 1.5,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={docRole}
                    onChange={(_, v) => switchDocRole(v)}
                  >
                    <ToggleButton value="receiver">
                      Receiver's form
                    </ToggleButton>
                    <ToggleButton value="sender">Sender's form</ToggleButton>
                  </ToggleButtonGroup>
                </Box>
              )}
              <iframe
                id="booking-doc-frame"
                title="document-preview"
                srcDoc={docHtml}
                style={{
                  width: "100%",
                  height: "78vh",
                  border: "none",
                  display: "block",
                }}
              />
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Reject this form?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Give the signer a reason. It is saved with the form and shown to
            admins.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            label="Reason"
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            disabled={!!deciding}
            onClick={() => setRejectTarget(null)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            disableElevation
            disabled={!rejectNote.trim() || !!deciding}
            startIcon={
              deciding ? <CircularProgress size={14} color="inherit" /> : null
            }
            onClick={async () => {
              const ok = await decide(
                rejectTarget,
                "rejected",
                rejectNote.trim(),
              );
              if (ok) {
                setRejectTarget(null);
                setRejectNote("");
              }
            }}
            sx={{ textTransform: "none" }}
          >
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
