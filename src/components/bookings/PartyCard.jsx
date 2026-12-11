import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import HighlightOffIcon from "@mui/icons-material/HighlightOff";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import {
  DetailField,
  FileButton,
  StateChip,
} from "./BookingConfirmations.parts";
import {
  downloadFile,
  fmtDateTime,
  kycDocLabel,
  safeName,
} from "../../utils/bookings/BookingConfirmations.helpers";

export function PartyCard({
  role,
  party,
  booking,
  onViewDoc,
  onDecide,
  deciding,
}) {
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
