import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import CompanyBrandCard from "../common/CompanyBrandCard";

const splitEmails = (s) =>
  String(s || "")
    .split(/[,\s;]+/)
    .map((x) => x.trim())
    .filter(Boolean);

const SendDocumentDialog = ({
  open,
  onClose,
  orderId,
  companies = [],
  defaultCompanyId = "",
  initialSelected = [],
  onSent,
}) => {
  const [registry, setRegistry] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [companyId, setCompanyId] = useState(defaultCompanyId || "");
  const [keys, setKeys] = useState([]);
  const [emails, setEmails] = useState({});
  const [cc, setCc] = useState("");
  const [reuseEvidence, setReuseEvidence] = useState(true);
  const [bcc, setBcc] = useState("");
  const [days, setDays] = useState(14);

  useEffect(() => {
    if (!open || !orderId) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [reg, ord] = await Promise.all([
          api.get(`/api/signing/registry`),
          api.get(`/api/orders/pdf-data/${orderId}`),
        ]);
        if (!alive) return;
        setRegistry(reg.data);
        setOrder(ord.data);
        const init = { sender: ord.data?.sender?.email || "" };
        (ord.data?.receivers || []).forEach((r) => {
          init[`receiver:${r.id}`] = r.receiverEmail || "";
        });
        setEmails(init);
      } catch {
        toast.error("Could not load signing options");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, orderId]);

  useEffect(() => {
    if (!open) return;
    setCompanyId(defaultCompanyId || "");
  }, [open, defaultCompanyId]);

  useEffect(() => {
    if (!registry) return;
    const k = registry.documents
      .filter(
        (d) =>
          initialSelected.includes(d.key) ||
          initialSelected.includes(d.legacyName),
      )
      .map((d) => d.key);
    setKeys(k);
  }, [registry, open, JSON.stringify(initialSelected)]);

  const docs = useMemo(
    () =>
      keys
        .map((k) => registry?.documents.find((d) => d.key === k))
        .filter(Boolean),
    [keys, registry],
  );
  const needsSender = docs.some((d) => d.role === "sender");
  const needsReceivers = docs.some((d) => d.role === "receiver");
  const receivers = order?.receivers || [];

  const missingEmail =
    (needsSender && !emails.sender?.trim()) ||
    (needsReceivers &&
      receivers.some((r) => !emails[`receiver:${r.id}`]?.trim()));

  const send = async () => {
    if (!companyId) return toast.error("Choose the issuing company");
    setSending(true);
    try {
      const { data } = await api.post(`/api/signing/requests`, {
        orderId,
        companyId,
        documents: keys,
        emails,
        cc: splitEmails(cc),
        bcc: splitEmails(bcc),
        expiresInDays: days,
        reuseEvidence,
      });
      const reused = (data.parties || []).filter((p) => p.reused).length;
      if (reused)
        toast.info(
          `${reused} signer${reused > 1 ? "s" : ""} will only need to sign (approved ID and trade license reused).`,
        );
      toast.success(
        `${data.queued} email${data.queued === 1 ? "" : "s"} queued. Send ${data.queued === 1 ? "it" : "them"} from Notifications, Signing Emails.`,
      );
      onSent?.();
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not send for signature");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>Send for signature</DialogTitle>
      <DialogContent dividers>
        {loading || !registry ? (
          <Box sx={{ p: 3, textAlign: "center" }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Stack spacing={2}>
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
              >
                DOCUMENTS ({docs.length})
              </Typography>
              <Stack
                direction="row"
                flexWrap="wrap"
                gap={0.75}
                sx={{ mt: 0.5 }}
              >
                {docs.map((d) => (
                  <Chip
                    key={d.key}
                    size="small"
                    label={`${d.title} · ${d.role}`}
                    onDelete={() =>
                      setKeys((k) => k.filter((x) => x !== d.key))
                    }
                  />
                ))}
              </Stack>
            </Box>

            <TextField
              select
              size="small"
              label="Issued by (company)"
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
            >
              {companies.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.company}
                </MenuItem>
              ))}
            </TextField>

            <CompanyBrandCard
              company={companies.find((c) => c.id === companyId)}
            />

            {needsSender && (
              <TextField
                size="small"
                label={`Sender${order?.sender?.name ? ` — ${order.sender.name}` : ""}`}
                value={emails.sender || ""}
                onChange={(e) =>
                  setEmails((m) => ({ ...m, sender: e.target.value }))
                }
                error={!emails.sender?.trim()}
                helperText={!emails.sender?.trim() ? "Email required" : ""}
              />
            )}
            {needsReceivers &&
              receivers.map((r) => (
                <TextField
                  key={r.id}
                  size="small"
                  label={`Receiver — ${r.receiverName || r.id}`}
                  value={emails[`receiver:${r.id}`] || ""}
                  onChange={(e) =>
                    setEmails((m) => ({
                      ...m,
                      [`receiver:${r.id}`]: e.target.value,
                    }))
                  }
                  error={!emails[`receiver:${r.id}`]?.trim()}
                  helperText={
                    !emails[`receiver:${r.id}`]?.trim() ? "Email required" : ""
                  }
                />
              ))}

            {true ? (
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={reuseEvidence}
                    onChange={(e) => setReuseEvidence(e.target.checked)}
                  />
                }
                label="Reuse approved ID and trade license when this order came from an approved booking (signer only signs)"
              />
            ) : null}

            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                fullWidth
                label="Cc"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
              />
              <TextField
                size="small"
                fullWidth
                label="Bcc"
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
              />
              <TextField
                size="small"
                type="number"
                label="Valid (days)"
                value={days}
                onChange={(e) =>
                  setDays(
                    Math.min(60, Math.max(1, Number(e.target.value) || 14)),
                  )
                }
                sx={{ width: 250 }}
              />
            </Stack>

            <Alert severity="info">
              Each signer must provide: signature, passport / CNIC / Emirates ID
              (number + photo) and trade license (number + copy). You approve or
              reject every document after they sign.
            </Alert>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={
            sending ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <SendIcon />
            )
          }
          disabled={sending || loading || !docs.length || missingEmail}
          onClick={send}
          sx={{
            backgroundColor: "#f58220",
            "&:hover": { backgroundColor: "#f58220" },
          }}
        >
          Send {docs.length} document{docs.length === 1 ? "" : "s"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SendDocumentDialog;
