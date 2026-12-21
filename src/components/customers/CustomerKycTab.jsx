import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { api } from "../../libs/client";

const TEAL = "#1a7a6e";
const ORANGE = "#e07b2a";
const RED = "#c0392b";

const tone = (status) =>
  status === "approved"
    ? { color: TEAL, border: TEAL }
    : status === "rejected"
      ? { color: RED, border: RED }
      : { color: ORANGE, border: ORANGE };

const fmt = (v) => (v ? new Date(v).toLocaleString("en-GB") : "—");

const Field = ({ label, value }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        display: "block",
      }}
    >
      {label}
    </Typography>
    <Typography
      variant="body2"
      fontWeight={600}
      sx={{ wordBreak: "break-word" }}
    >
      {value || "—"}
    </Typography>
  </Box>
);

const Signature = ({ url }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <Typography variant="body2" color="error">
        Signature could not be loaded.{" "}
        <a href={url} target="_blank" rel="noopener noreferrer">
          Open in new tab
        </a>
      </Typography>
    );
  }
  return (
    <Box
      component="img"
      src={url}
      alt="Signature"
      onError={() => setFailed(true)}
      sx={{
        display: "block",
        maxWidth: 260,
        maxHeight: 110,
        objectFit: "contain",
        bgcolor: "background.paper",
        border: (t) => `1px solid ${t.palette.divider}`,
        borderRadius: 1,
        p: 0.5,
      }}
    />
  );
};

export default function CustomerKycTab({ zohoId }) {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get(`/api/customers/${encodeURIComponent(zohoId)}/kyc`)
      .then(({ data }) => active && setSubs(data.submissions || []))
      .catch(
        (err) =>
          active &&
          setError(err.response?.data?.message || "Failed to load KYC."),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [zohoId]);

  if (loading) {
    return (
      <Box sx={{ py: 5, textAlign: "center" }}>
        <CircularProgress size={26} />
      </Box>
    );
  }
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!subs.length) {
    return (
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ py: 3, textAlign: "center" }}
      >
        No KYC submissions for this customer.
      </Typography>
    );
  }

  return (
    <Stack spacing={2}>
      {subs.map((s) => {
        const t = tone(s.status);
        return (
          <Paper
            key={s.id}
            variant="outlined"
            sx={{
              borderRadius: 2,
              borderLeft: `4px solid ${t.border}`,
              overflow: "hidden",
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={1}
              flexWrap="wrap"
              useFlexGap
              sx={{ px: 2, py: 1.25, bgcolor: "action.hover" }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {s.form_id}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Submitted {fmt(s.created_at)}
                  {s.company ? ` · ${s.company}` : ""}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  size="small"
                  label={String(s.status || "pending").toUpperCase()}
                  variant="outlined"
                  sx={{
                    fontWeight: 700,
                    color: t.color,
                    borderColor: t.border,
                  }}
                />
                <Button
                  size="small"
                  endIcon={<OpenInNewIcon fontSize="small" />}
                  onClick={() =>
                    window.open(
                      `/kyc-submission?customerId=${encodeURIComponent(zohoId)}`,
                      "_blank",
                      "noopener",
                    )
                  }
                  sx={{ textTransform: "none" }}
                >
                  KYC page
                </Button>
              </Stack>
            </Stack>

            <Box sx={{ p: 2 }}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "repeat(2, minmax(0, 1fr))",
                    md: "repeat(4, minmax(0, 1fr))",
                  },
                  gap: 1.5,
                }}
              >
                <Field label="Name" value={s.name} />
                <Field label="Email" value={s.email} />
                <Field label="Phone" value={s.phone} />
                <Field label="Address" value={s.address} />
                <Field label="Emirates ID" value={s.emirates_id} />
                <Field label="Passport" value={s.passport_number} />
                <Field label="Trade License" value={s.trade_license} />
              </Box>

              {s.remarks && (
                <Alert severity="info" icon={false} sx={{ mt: 1.5, py: 0 }}>
                  <b>Remarks:</b> {s.remarks}
                </Alert>
              )}

              {(s.attachments.length > 0 || s.signature_url) && (
                <Stack
                  direction="row"
                  spacing={2}
                  alignItems="flex-start"
                  flexWrap="wrap"
                  useFlexGap
                  sx={{ mt: 1.5 }}
                >
                  {s.attachments.length > 0 && (
                    <Stack
                      direction="row"
                      spacing={0.75}
                      flexWrap="wrap"
                      useFlexGap
                    >
                      {s.attachments.map((a, i) => (
                        <Button
                          key={a.id}
                          size="small"
                          variant="outlined"
                          component="a"
                          href={a.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{ textTransform: "none" }}
                        >
                          Attachment #{i + 1}
                        </Button>
                      ))}
                    </Stack>
                  )}
                  {s.signature_url && <Signature url={s.signature_url} />}
                </Stack>
              )}

              {s.logs.length > 0 && (
                <>
                  <Divider sx={{ my: 1.5 }} />
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color="text.secondary"
                  >
                    FORM ACCESS ({s.logs.length})
                  </Typography>
                  <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                    {s.logs.slice(0, 5).map((l) => (
                      <Typography
                        key={l.id}
                        variant="caption"
                        color="text.secondary"
                        sx={{ wordBreak: "break-word" }}
                      >
                        {fmt(l.created_at)} · {l.ip_address || "—"} ·{" "}
                        {l.location || "—"} · {l.browser || "—"}
                      </Typography>
                    ))}
                    {s.logs.length > 5 && (
                      <Typography variant="caption" color="text.secondary">
                        +{s.logs.length - 5} more on the KYC page
                      </Typography>
                    )}
                  </Stack>
                </>
              )}
            </Box>
          </Paper>
        );
      })}
    </Stack>
  );
}
