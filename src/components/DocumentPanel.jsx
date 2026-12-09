import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityIcon from "@mui/icons-material/Visibility";
import BlockIcon from "@mui/icons-material/Block";
import ForwardToInboxIcon from "@mui/icons-material/ForwardToInbox";
import { toast } from "react-toastify";
import { api } from "../api";

const STATUS_COLOR = {
  pending: "default",
  sent: "info",
  opened: "warning",
  submitted: "success",
  revoked: "error",
  partial: "warning",
  completed: "success",
};

const splitEmails = (s) =>
  String(s || "")
    .split(/[,\s;]+/)
    .map((x) => x.trim())
    .filter(Boolean);

const fmt = (d) => (d ? new Date(d).toLocaleString() : "—");

const DocumentPanel = ({
  orderId,
  companies = [],
  defaultCompanyId = "",
  preselectLegacyNames = [],
}) => {
  const [registry, setRegistry] = useState(null);
  const [order, setOrder] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [companyId, setCompanyId] = useState(defaultCompanyId || "");
  const [selected, setSelected] = useState([]);
  const [emails, setEmails] = useState({});
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [days, setDays] = useState(14);
  const [viewHtml, setViewHtml] = useState(null);

  const loadRequests = useCallback(async () => {
    if (!orderId) return;
    try {
      const { data } = await api.get(`/api/signing/requests`, {
        params: { orderId },
      });
      setRequests(data.requests || []);
    } catch {
      toast.error("Could not load signing requests");
    }
  }, [orderId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [reg, ord] = await Promise.all([
          api.get(`/api/signing/registry`),
          orderId
            ? api.get(`/api/orders/pdf-data/${orderId}`)
            : Promise.resolve({ data: null }),
        ]);
        if (!alive) return;
        setRegistry(reg.data);
        setOrder(ord.data);
        const init = { sender: ord.data?.sender?.email || "" };
        (ord.data?.receivers || []).forEach((r) => {
          init[`receiver:${r.id}`] = r.receiverEmail || "";
        });
        setEmails(init);
        await loadRequests();
      } catch {
        toast.error("Could not load signing options");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [orderId, loadRequests]);

  useEffect(() => {
    if (defaultCompanyId) setCompanyId((c) => c || defaultCompanyId);
  }, [defaultCompanyId]);

  useEffect(() => {
    if (!registry || !preselectLegacyNames.length) return;
    const keys = registry.documents
      .filter((d) => preselectLegacyNames.includes(d.legacyName))
      .map((d) => d.key);
    if (keys.length) setSelected((cur) => [...new Set([...cur, ...keys])]);
  }, [registry, preselectLegacyNames]);

  const docsByRole = useMemo(() => {
    const g = { sender: [], receiver: [] };
    (registry?.documents || []).forEach((d) => g[d.role]?.push(d));
    return g;
  }, [registry]);

  const needsSender = selected.some(
    (k) => registry?.documents.find((d) => d.key === k)?.role === "sender",
  );
  const needsReceivers = selected.some(
    (k) => registry?.documents.find((d) => d.key === k)?.role === "receiver",
  );

  const toggle = (key) =>
    setSelected((cur) =>
      cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key],
    );

  const send = async () => {
    if (!companyId)
      return toast.error("Choose the company these documents are issued by");
    if (!selected.length) return toast.error("Select at least one document");
    setSending(true);
    try {
      const { data } = await api.post(`/api/signing/requests`, {
        orderId,
        companyId,
        documents: selected,
        emails,
        cc: splitEmails(cc),
        bcc: splitEmails(bcc),
        expiresInDays: days,
      });
      if (data.sent === data.total) {
        toast.success(
          `Sent to ${data.total} signer${data.total > 1 ? "s" : ""}`,
        );
      } else {
        toast.warn(
          `Created, but only ${data.sent} of ${data.total} emails went out. Use Resend below.`,
        );
      }
      setSelected([]);
      await loadRequests();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not send for signature");
    } finally {
      setSending(false);
    }
  };

  const resend = async (reqId, partyId) => {
    try {
      await api.post(
        `/api/signing/requests/${reqId}/parties/${partyId}/resend`,
        {},
      );
      toast.success("Sent again with a new link and code");
      loadRequests();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not resend");
    }
  };

  const review = async (reqId, partyId, decision) => {
    const note =
      decision === "rejected"
        ? window.prompt("Reason (shown only to your team):") || ""
        : "";
    if (decision === "rejected" && !note) return;
    try {
      await api.post(
        `/api/signing/requests/${reqId}/parties/${partyId}/review`,
        { decision, note },
      );
      toast.success(decision === "approved" ? "Approved" : "Rejected");
      loadRequests();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not save the review");
    }
  };

  const storeCopy = async (reqId, docId) => {
    try {
      await api.post(
        `/api/signing/requests/${reqId}/documents/${docId}/finalize`,
        {},
      );
      toast.success("Signed copy stored");
      loadRequests();
    } catch (e) {
      toast.error(
        e?.response?.data?.message || "Could not store the signed copy",
      );
    }
  };

  const printHtml = (html) => {
    const w = window.open("", "_blank");
    if (!w) return toast.error("Allow pop-ups to print");
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  const printDoc = async (reqId, docId) => {
    try {
      const { data } = await api.get(
        `/api/signing/requests/${reqId}/documents/${docId}`,
      );
      printHtml(data.document?.html || "");
    } catch {
      toast.error("Could not open the document");
    }
  };

  const revoke = async (reqId) => {
    if (!window.confirm("Cancel this request? Unsigned links stop working."))
      return;
    try {
      await api.post(`/api/signing/requests/${reqId}/revoke`, {});
      toast.success("Request cancelled");
      loadRequests();
    } catch (e) {
      toast.error(e?.response?.data?.message || "Could not cancel");
    }
  };

  const view = async (reqId, docId) => {
    try {
      const { data } = await api.get(
        `/api/signing/requests/${reqId}/documents/${docId}`,
      );
      setViewHtml(data.document?.html || "");
    } catch {
      toast.error("Could not open the document");
    }
  };

  if (!orderId) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">
          Open this from an order's Documents action to send documents for
          signature. For new customers without an order, use the Booking
          Confirmation tab.
        </Typography>
      </Box>
    );
  }
  if (loading) {
    return (
      <Box sx={{ p: 4, display: "flex", justifyContent: "center" }}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  const receivers = order?.receivers || [];

  return (
    <Box sx={{ p: 2, overflow: "auto", height: "100%" }}>
      <Stack
        direction={{ xs: "column", lg: "row" }}
        spacing={3}
        alignItems="flex-start"
      >
        <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Send for signature
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Each signer gets one email with a private link and a 6-digit code.
            They review the documents, draw their signature, and upload their ID
            and trade license.
          </Typography>

          <TextField
            select
            size="small"
            fullWidth
            label="Issued by (company)"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            sx={{ mb: 2 }}
          >
            {companies.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.company}
              </MenuItem>
            ))}
          </TextField>

          {[
            ["sender", "Sender documents"],
            ["receiver", "Receiver documents (one copy per receiver)"],
          ].map(([role, label]) => (
            <Box key={role} sx={{ mb: 1.5 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
              >
                {label.toUpperCase()}
              </Typography>
              <Stack>
                {docsByRole[role].map((d) => (
                  <FormControlLabel
                    key={d.key}
                    control={
                      <Checkbox
                        size="small"
                        checked={selected.includes(d.key)}
                        onChange={() => toggle(d.key)}
                      />
                    }
                    label={<Typography variant="body2">{d.title}</Typography>}
                  />
                ))}
              </Stack>
            </Box>
          ))}

          {(needsSender || needsReceivers) && (
            <>
              <Divider sx={{ my: 1.5 }} />
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
              >
                SEND TO
              </Typography>
              <Stack spacing={1.25} sx={{ mt: 1 }}>
                {needsSender && (
                  <TextField
                    size="small"
                    fullWidth
                    label={`Sender${order?.sender?.name ? ` — ${order.sender.name}` : ""}`}
                    value={emails.sender || ""}
                    onChange={(e) =>
                      setEmails((m) => ({ ...m, sender: e.target.value }))
                    }
                    error={!emails.sender}
                    helperText={!emails.sender ? "Email required" : ""}
                  />
                )}
                {needsReceivers &&
                  receivers.map((r) => (
                    <TextField
                      key={r.id}
                      size="small"
                      fullWidth
                      label={`Receiver — ${r.receiverName || r.id}`}
                      value={emails[`receiver:${r.id}`] || ""}
                      onChange={(e) =>
                        setEmails((m) => ({
                          ...m,
                          [`receiver:${r.id}`]: e.target.value,
                        }))
                      }
                      error={!emails[`receiver:${r.id}`]}
                      helperText={
                        !emails[`receiver:${r.id}`] ? "Email required" : ""
                      }
                    />
                  ))}
                <TextField
                  size="small"
                  label="Cc (copy, no link or code)"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                />
                <TextField
                  size="small"
                  label="Bcc (copy, no link or code)"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                />
                <TextField
                  size="small"
                  type="number"
                  label="Link valid for (days)"
                  value={days}
                  onChange={(e) =>
                    setDays(
                      Math.min(60, Math.max(1, Number(e.target.value) || 14)),
                    )
                  }
                  sx={{ width: 200 }}
                />
              </Stack>
            </>
          )}

          <Alert severity="info" sx={{ mt: 2 }}>
            Required from each signer: signature, passport / CNIC / Emirates ID
            (number + photo), and trade license (number + copy).
          </Alert>

          <Button
            variant="contained"
            startIcon={
              sending ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <SendIcon />
              )
            }
            onClick={send}
            disabled={sending || !selected.length}
            sx={{
              mt: 2,
              backgroundColor: "#f58220",
              "&:hover": { backgroundColor: "#f58220" },
            }}
          >
            Send{" "}
            {selected.length
              ? `${selected.length} document${selected.length > 1 ? "s" : ""}`
              : ""}
          </Button>
        </Box>

        <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="subtitle1" fontWeight={700}>
              Sent for this order
            </Typography>
            <IconButton size="small" onClick={loadRequests}>
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Stack>
          {!requests.length && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Nothing sent yet.
            </Typography>
          )}
          {requests.map((r) => (
            <Box
              key={r.id}
              sx={{
                border: (t) => `1px solid ${t.palette.divider}`,
                borderRadius: 1.5,
                p: 1.5,
                mt: 1.5,
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography variant="body2" fontWeight={700}>
                  {r.request_no}
                </Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip
                    size="small"
                    label={r.status}
                    color={STATUS_COLOR[r.status] || "default"}
                  />
                  {r.status !== "revoked" && r.status !== "completed" && (
                    <Tooltip title="Cancel request">
                      <IconButton size="small" onClick={() => revoke(r.id)}>
                        <BlockIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Created {fmt(r.created_at)} · expires {fmt(r.expires_at)}
              </Typography>
              {(r.parties || []).map((p) => (
                <Box
                  key={p.id}
                  sx={{ mt: 1, pl: 1, borderLeft: "3px solid #f58220" }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <Typography variant="body2">
                      {p.role === "sender" ? "Sender" : "Receiver"} —{" "}
                      {p.name || p.email}
                    </Typography>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Chip
                        size="small"
                        label={p.status}
                        color={STATUS_COLOR[p.status] || "default"}
                      />
                      {p.status !== "submitted" && p.status !== "revoked" && (
                        <Tooltip title="Resend (new link and code)">
                          <IconButton
                            size="small"
                            onClick={() => resend(r.id, p.id)}
                          >
                            <ForwardToInboxIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </Stack>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                  >
                    {p.email} · email {p.emailStatus || "—"} · opened{" "}
                    {fmt(p.openedAt)} · signed {fmt(p.submittedAt)}
                  </Typography>
                  {p.emailError && (
                    <Typography variant="caption" color="error" display="block">
                      {p.emailError}
                    </Typography>
                  )}
                  {p.submittedAt && (
                    <Box sx={{ mt: 0.5 }}>
                      <Typography variant="caption" display="block">
                        {String(p.idType || "ID").toUpperCase()}:{" "}
                        {p.idNumber || "—"}{" "}
                        {p.idDocUrl && (
                          <a href={p.idDocUrl} target="_blank" rel="noreferrer">
                            view file
                          </a>
                        )}
                        {" · "}Trade license: {p.tradeLicenseNumber || "—"}{" "}
                        {p.tradeLicenseDocUrl && (
                          <a
                            href={p.tradeLicenseDocUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            view file
                          </a>
                        )}
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        sx={{ mt: 0.5 }}
                      >
                        {p.reviewDecision ? (
                          <Chip
                            size="small"
                            color={
                              p.reviewDecision === "approved"
                                ? "success"
                                : "error"
                            }
                            label={`Review: ${p.reviewDecision}${p.reviewNote ? ` — ${p.reviewNote}` : ""}`}
                          />
                        ) : (
                          <>
                            <Button
                              size="small"
                              onClick={() => review(r.id, p.id, "approved")}
                            >
                              Approve
                            </Button>
                            <Button
                              size="small"
                              color="error"
                              onClick={() => review(r.id, p.id, "rejected")}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </Stack>
                    </Box>
                  )}
                  {(p.documents || []).map((d) => (
                    <Stack
                      key={d.id}
                      direction="row"
                      alignItems="center"
                      spacing={0.5}
                    >
                      <Typography variant="caption" sx={{ flex: 1 }}>
                        {d.title} {d.signedAt ? "✓" : ""}
                      </Typography>
                      <IconButton size="small" onClick={() => view(r.id, d.id)}>
                        <VisibilityIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                      {d.signedAt && (
                        <Button
                          size="small"
                          onClick={() => printDoc(r.id, d.id)}
                        >
                          Print
                        </Button>
                      )}
                      {d.signedAt && !d.finalUrl && (
                        <Button
                          size="small"
                          color="warning"
                          onClick={() => storeCopy(r.id, d.id)}
                        >
                          Store copy
                        </Button>
                      )}
                      {d.finalUrl && (
                        <a
                          href={d.finalUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: 12 }}
                        >
                          Stored copy
                        </a>
                      )}
                    </Stack>
                  ))}
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Stack>

      {viewHtml !== null && (
        <Box
          sx={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            bgcolor: "rgba(0,0,0,.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: 3,
          }}
          onClick={() => setViewHtml(null)}
        >
          <Box
            sx={{
              bgcolor: "#fff",
              width: "min(960px,100%)",
              height: "90vh",
              borderRadius: 1,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              title="document"
              sandbox=""
              srcDoc={viewHtml}
              style={{ width: "100%", height: "100%", border: 0 }}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default DocumentPanel;
