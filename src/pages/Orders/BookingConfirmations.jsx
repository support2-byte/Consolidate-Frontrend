import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Box,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  Dialog,
  DialogContent,
  IconButton,
  Button,
  CircularProgress,
  Chip,
  Typography,
  Stack,
  Collapse,
  TextField,
  MenuItem,
  InputAdornment,
  Tooltip,
  DialogTitle,
  DialogActions,
  useMediaQuery,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import { toast } from "react-toastify";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import HighlightOffIcon from "@mui/icons-material/HighlightOff";
import { api } from "../../api";
import { OrderConfirmation } from "../../documents/orderConfirmationGenerator";

const STATE_META = {
  waiting: { label: "Awaiting signer", color: "default" },
  queued: { label: "Email queued", color: "default" },
  opened: { label: "Opened", color: "info" },
  submitted: { label: "Submitted", color: "warning" },
  review: { label: "Needs review", color: "warning" },
  approved: { label: "Approved", color: "success" },
  rejected: { label: "Rejected", color: "error" },
  cancelled: { label: "Cancelled", color: "default" },
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "attention", label: "Needs my review" },
  { value: "waiting", label: "Waiting on signers" },
  { value: "ready", label: "Ready to import" },
  { value: "imported", label: "Imported" },
];

const metaFor = (state) => STATE_META[state] || STATE_META.waiting;

const fmtDate = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
};

const fmtDateTime = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
};

const firstParty = (rows) => (rows && rows.length ? rows[0] : null);

const rowParties = (b) => [firstParty(b.senders), firstParty(b.receivers)];

const needsReview = (b) => rowParties(b).some((p) => p && p.state === "review");

const senderApproved = (b) => {
  const s = firstParty(b.senders);
  return !!s && ["approved", "submitted"].includes(s.state) && !s.managed
    ? true
    : !!s && s.state === "approved";
};

const isWaiting = (b) =>
  rowParties(b).some(
    (p) => p && ["waiting", "queued", "opened"].includes(p.state),
  );

const downloadFile = async (src, name) => {
  if (!src) return;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = name || "file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  } catch {
    window.open(src, "_blank", "noopener,noreferrer");
  }
};

const safeName = (v) =>
  String(v || "file")
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .trim() || "file";

function StateChip({ party }) {
  if (!party) {
    return <Chip size="small" variant="outlined" label="Not added" />;
  }
  const m = metaFor(party.state);
  return (
    <Tooltip
      title={
        party.state === "rejected" && party.reviewNote
          ? `Rejected: ${party.reviewNote}`
          : party.submittedAt
            ? `Submitted ${fmtDateTime(party.submittedAt)}`
            : ""
      }
    >
      <Chip size="small" color={m.color} label={m.label} />
    </Tooltip>
  );
}

const kycDocLabel = (a, i, list) => {
  if (a.docType === "passport") return "Passport";
  if (a.docType === "emirates_id") return "Emirates ID";
  if (list.length === 2) return i === 0 ? "Passport" : "Emirates ID";
  return `KYC document ${i + 1}`;
};

function DetailField({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500} noWrap title={value || ""}>
        {value || "—"}
      </Typography>
    </Box>
  );
}

function FileButton({ label, url, name, viaKyc }) {
  if (!url && viaKyc) {
    return (
      <Chip
        size="small"
        color="success"
        variant="outlined"
        icon={<VerifiedOutlinedIcon sx={{ fontSize: 16 }} />}
        label={`${label} — verified via KYC`}
      />
    );
  }
  if (!url) {
    return (
      <Chip
        size="small"
        variant="outlined"
        icon={<InsertDriveFileOutlinedIcon sx={{ fontSize: 16 }} />}
        label={`${label} — not uploaded`}
        sx={{ color: "text.disabled", borderStyle: "dashed" }}
      />
    );
  }
  return (
    <Stack direction="row" spacing={0.5} alignItems="center">
      <Chip
        size="small"
        clickable
        component="a"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        icon={<InsertDriveFileOutlinedIcon sx={{ fontSize: 16 }} />}
        label={label}
        sx={{ fontWeight: 500 }}
      />
      <Tooltip title={`Download ${label}`}>
        <IconButton size="small" onClick={() => downloadFile(url, name)}>
          <DownloadOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

function PartyCard({ role, party, booking, onViewDoc, onDecide, deciding }) {
  if (!party) {
    return (
      <Paper
        variant="outlined"
        sx={{ p: 2, flex: 1, borderRadius: 2, borderStyle: "dashed" }}
      >
        <Typography variant="overline" color="text.secondary">
          {role}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          No {role.toLowerCase()} on this booking.
        </Typography>
      </Paper>
    );
  }
  const idLabel =
    party.idType === "emirates_id"
      ? "Emirates ID"
      : party.idType === "passport"
        ? "Passport"
        : party.idType === "cnic"
          ? "CNIC"
          : "ID number";
  const base = safeName(`${booking.form_id} ${role} ${party.name}`);
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, flex: 1, borderRadius: 2, minWidth: 0 }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 1.5 }}
      >
        <Typography
          variant="overline"
          sx={{ letterSpacing: 0.4, color: "text.secondary", fontWeight: 600 }}
        >
          {role}
        </Typography>
        <Stack direction="row" spacing={0.75} alignItems="center">
          {party.viaKyc && (
            <Chip
              size="small"
              color="success"
              variant="outlined"
              icon={<VerifiedOutlinedIcon sx={{ fontSize: 16 }} />}
              label="Verified via KYC"
            />
          )}
          <StateChip party={party} />
        </Stack>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 1.5,
          mb: 1.5,
        }}
      >
        <DetailField label="Name" value={party.name} />
        <DetailField label="Company" value={party.companyName} />
        <DetailField label="Email" value={party.email} />
        <DetailField label="Phone" value={party.phone} />
        <DetailField label={idLabel} value={party.idNumber} />
        <DetailField
          label="Trade license no."
          value={party.tradeLicenseNumber}
        />
        <DetailField label="Submitted" value={fmtDateTime(party.submittedAt)} />
        <DetailField
          label="Signing request"
          value={party.requestNo ? String(party.requestNo) : "Legacy form"}
        />
      </Box>

      {party.evidenceSource && (party.idNumber || party.tradeLicenseNumber) && (
        <Typography
          variant="caption"
          color={
            party.evidenceSource === "kyc" ? "success.main" : "text.secondary"
          }
          display="block"
          sx={{ mb: 1.5 }}
        >
          {party.evidenceSource === "kyc"
            ? `ID and trade license come from the approved KYC form #${party.kycFormId}${party.kycCustomerRef ? ` (customer ${party.kycCustomerRef})` : ""}`
            : party.evidenceSource === "previous"
              ? "ID and trade license come from this signer's earlier approved signing"
              : "ID and trade license were entered by the signer"}
        </Typography>
      )}

      {party.state === "rejected" && party.reviewNote && (
        <Box
          sx={{
            mb: 1.5,
            p: 1.25,
            borderRadius: 1.5,
            bgcolor: "error.50",
            border: "1px solid",
            borderColor: "error.light",
          }}
        >
          <Typography variant="caption" color="error" fontWeight={600}>
            Rejection reason
          </Typography>
          <Typography variant="body2">{party.reviewNote}</Typography>
        </Box>
      )}

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {(party.idDocUrl ||
          !(party.viaKyc && party.kycAttachments?.length)) && (
          <FileButton
            label={idLabel}
            url={party.idDocUrl}
            name={`${base} ID`}
            viaKyc={party.viaKyc}
          />
        )}
        <FileButton
          label="Trade license"
          url={party.tradeLicenseDocUrl}
          name={`${base} trade license`}
          viaKyc={party.viaKyc}
        />
        {(party.kycAttachments || []).map((a, i, list) => (
          <FileButton
            key={a.id}
            label={kycDocLabel(a, i, list)}
            url={a.url}
            name={`${base} ${kycDocLabel(a, i, list)}`}
          />
        ))}
      </Stack>

      {party.signatureUrl && (
        <Box sx={{ mt: 1.5 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            display="block"
            sx={{ mb: 0.5 }}
          >
            Signature
          </Typography>
          <Box
            component="img"
            src={party.signatureUrl}
            alt="Signature"
            sx={{
              maxWidth: 220,
              maxHeight: 90,
              display: "block",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              p: 1,
              bgcolor: "background.default",
            }}
          />
        </Box>
      )}

      <Stack
        direction="row"
        spacing={1}
        sx={{ mt: 1.5 }}
        flexWrap="wrap"
        useFlexGap
      >
        <Button
          size="small"
          variant="outlined"
          startIcon={<VisibilityOutlinedIcon />}
          onClick={() => onViewDoc(booking, role.toLowerCase(), party)}
          sx={{ textTransform: "none", borderRadius: 2 }}
        >
          {party.submittedAt ? "View signed form" : "Preview form"}
        </Button>
        <Button
          size="small"
          variant="contained"
          disableElevation
          disabled={!party.formUrl}
          startIcon={<PictureAsPdfOutlinedIcon />}
          onClick={() => downloadFile(party.formUrl, `${base}.pdf`)}
          sx={{ textTransform: "none", borderRadius: 2 }}
        >
          {party.formUrl
            ? "Download signed PDF"
            : party.submittedAt
              ? "PDF not generated"
              : "Not signed yet"}
        </Button>
      </Stack>

      {party.managed && party.state === "review" && party.documentId && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          <Button
            size="small"
            color="success"
            variant="contained"
            disableElevation
            disabled={!!deciding}
            startIcon={
              deciding === `${party.documentId}:approved` ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <CheckCircleOutlineIcon />
              )
            }
            onClick={() => onDecide(party, "approved")}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Approve
          </Button>
          <Button
            size="small"
            color="error"
            variant="outlined"
            disabled={!!deciding}
            startIcon={<HighlightOffIcon />}
            onClick={() => onDecide(party, "rejected")}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Reject
          </Button>
        </Stack>
      )}
    </Paper>
  );
}

function BookingRow({ b, open, onToggle, onViewDoc, onDecide, deciding }) {
  const [s, r] = rowParties(b);
  const items = b.items || [];
  const route = items[0]
    ? [items[0].portOfLoading, items[0].portOfDestination]
        .filter(Boolean)
        .join(" → ")
    : "";
  const attention = needsReview(b);
  const signedPdfs = [s, r].filter((p) => p && p.formUrl);
  return (
    <>
      <TableRow
        hover
        onClick={onToggle}
        sx={{
          cursor: "pointer",
          "& > td": { borderBottom: open ? "none" : undefined },
          bgcolor: attention ? "rgba(245,130,32,0.05)" : undefined,
        }}
      >
        <TableCell padding="checkbox">
          <IconButton size="small">
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={600}>
            {b.form_id}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {fmtDate(b.created_at)}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{b.company_name}</Typography>
          <Typography variant="caption" color="text.secondary">
            {b.mode}
            {b.subject ? ` · ${b.subject}` : ""}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" noWrap>
            {route || "—"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {b.total_qty ?? 0} qty · {b.total_weight ?? 0} kg
          </Typography>
        </TableCell>
        <TableCell>
          <StateChip party={s} />
          {s && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {s.name}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          <StateChip party={r} />
          {r && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {r.name}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {b.imported_order_id ? (
            <Chip
              size="small"
              color="info"
              label={`Imported · ${b.imported_rgl_booking_number || b.imported_order_id}`}
            />
          ) : senderApproved(b) ? (
            <Chip
              size="small"
              color="success"
              variant="outlined"
              label="Ready to import"
            />
          ) : (
            <Typography variant="body2" color="text.disabled">
              —
            </Typography>
          )}
        </TableCell>
        <TableCell align="right" onClick={(e) => e.stopPropagation()}>
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <Tooltip title="View booking form">
              <IconButton
                size="small"
                onClick={() => onViewDoc(b, "receiver", null)}
              >
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip
              title={
                signedPdfs.length
                  ? signedPdfs.length > 1
                    ? "Download signed PDFs"
                    : "Download signed PDF"
                  : "No signed PDF yet"
              }
            >
              <span>
                <IconButton
                  size="small"
                  disabled={!signedPdfs.length}
                  onClick={() => {
                    if (s?.formUrl)
                      downloadFile(
                        s.formUrl,
                        `${safeName(`${b.form_id} sender`)}.pdf`,
                      );
                    if (r?.formUrl)
                      downloadFile(
                        r.formUrl,
                        `${safeName(`${b.form_id} receiver`)}.pdf`,
                      );
                  }}
                >
                  <DownloadOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell
          colSpan={8}
          sx={{ py: 0, borderBottom: open ? undefined : "none" }}
        >
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2 }}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <PartyCard
                  role="Sender"
                  party={s}
                  booking={b}
                  onViewDoc={onViewDoc}
                  onDecide={onDecide}
                  deciding={deciding}
                />
                <PartyCard
                  role="Receiver"
                  party={r}
                  booking={b}
                  onViewDoc={onViewDoc}
                  onDecide={onDecide}
                  deciding={deciding}
                />
              </Stack>
              {items.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography
                    variant="overline"
                    sx={{
                      letterSpacing: 0.4,
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    Items
                  </Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell>Qty</TableCell>
                        <TableCell>Weight</TableCell>
                        <TableCell>From</TableCell>
                        <TableCell>To</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {items.map((it, i) => (
                        <TableRow key={i}>
                          <TableCell>
                            {[it.category, it.subcategory, it.type]
                              .filter(Boolean)
                              .join(" / ") || "—"}
                          </TableCell>
                          <TableCell>{it.qty ?? "—"}</TableCell>
                          <TableCell>{it.weight ?? "—"}</TableCell>
                          <TableCell>{it.portOfLoading || "—"}</TableCell>
                          <TableCell>{it.portOfDestination || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              )}
              {b.expected_ship_date && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 1.5, display: "block" }}
                >
                  Expected ship date: {fmtDate(b.expected_ship_date)}
                </Typography>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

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
          <Table>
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
