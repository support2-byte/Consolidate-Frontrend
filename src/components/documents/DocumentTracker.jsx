import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import CloseIcon from "@mui/icons-material/Close";
import { toast } from "react-toastify";
import { api } from "../../libs/client";

const TONES = {
  queued: {
    bg: "#e0f2fe",
    fg: "#075985",
    dbg: "#17324a",
    dfg: "#7dd3fc",
    label: "Email queued",
  },
  waiting: {
    bg: "#f1f5f9",
    fg: "#475569",
    dbg: "#2a3650",
    dfg: "#cbd5e1",
    label: "Waiting",
  },
  opened: {
    bg: "#fef3c7",
    fg: "#92400e",
    dbg: "#4a3a17",
    dfg: "#fcd34d",
    label: "Opened",
  },
  failed: {
    bg: "#fee2e2",
    fg: "#991b1b",
    dbg: "#492a38",
    dfg: "#fca5a5",
    label: "Email failed",
  },
  review: {
    bg: "#ffedd5",
    fg: "#c2410c",
    dbg: "#523e35",
    dfg: "#fdba74",
    label: "Needs review",
  },
  approved: {
    bg: "#dcfce7",
    fg: "#166534",
    dbg: "#173d2c",
    dfg: "#86efac",
    label: "Approved",
  },
  rejected: {
    bg: "#fee2e2",
    fg: "#991b1b",
    dbg: "#492a38",
    dfg: "#fca5a5",
    label: "Rejected",
  },
  cancelled: {
    bg: "#f1f5f9",
    fg: "#64748b",
    dbg: "#2a3650",
    dfg: "#94a3b8",
    label: "Cancelled",
  },
};

const Pill = ({ tone, title }) => {
  const t = TONES[tone];
  return (
    <Box
      title={title}
      sx={{
        display: "inline-block",
        px: 1.1,
        py: 0.25,
        borderRadius: 10,
        fontSize: 12,
        fontWeight: 600,
        bgcolor: (th) => (th.palette.mode === "dark" ? t.dbg : t.bg),
        color: (th) => (th.palette.mode === "dark" ? t.dfg : t.fg),
        whiteSpace: "nowrap",
      }}
    >
      {t.label}
    </Box>
  );
};

const fmt = (d) =>
  d
    ? new Date(d).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

const docTone = (request, party, doc) => {
  if (request.status === "revoked" && !doc.signedAt) return "cancelled";
  if (doc.signedAt) return doc.reviewDecision || "review";
  if (party.emailStatus === "failed" || party.emailError) return "failed";
  if (!party.sentAt) return "queued";
  return party.openedAt ? "opened" : "waiting";
};

const STATUS_OPTIONS = [
  ["all", "All statuses"],
  ["review", "Needs review"],
  ["queued", "Email queued"],
  ["waiting", "Waiting"],
  ["opened", "Opened"],
  ["failed", "Email failed"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["cancelled", "Cancelled"],
];

const EMPTY_FILTERS = {
  q: "",
  status: "all",
  role: "all",
  from: "",
  to: "",
};

const RowMenu = ({ items }) => {
  const [anchor, setAnchor] = useState(null);
  if (!items.length) return null;
  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)}>
        <MoreVertIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {items.map((i) => (
          <MenuItem
            key={i.label}
            dense
            onClick={() => {
              setAnchor(null);
              i.run();
            }}
          >
            {i.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

const kycDocLabel = (a, i, list) => {
  if (a.docType === "passport") return "Passport";
  if (a.docType === "emirates_id") return "Emirates ID";
  if (list.length === 2) return i === 0 ? "Passport" : "Emirates ID";
  return `KYC document ${i + 1}`;
};

const DocumentTracker = ({ orderId, kind, onSendAgain, refreshKey = 0 }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [viewer, setViewer] = useState(null);
  const [reject, setReject] = useState(null);
  const [rejectNote, setRejectNote] = useState("");
  const [cancel, setCancel] = useState(null);

  const load = useCallback(async () => {
    if (!orderId && !kind) return;
    try {
      const { data } = await api.get("/api/signing/requests", {
        params: { ...(orderId ? { orderId } : {}), ...(kind ? { kind } : {}) },
      });
      setRequests(data.requests || []);
    } catch {
      toast.error("Could not load signing requests");
    } finally {
      setLoading(false);
    }
  }, [orderId, kind]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const [busyKey, setBusyKey] = useState(null);
  const lock = useRef(false);
  const anyBusy = busyKey !== null;
  const spin = (key) =>
    busyKey === key ? <CircularProgress size={14} color="inherit" /> : null;

  const run = async (fn, ok, key = "action") => {
    if (lock.current) return false;
    lock.current = true;
    setBusyKey(key);
    try {
      await fn();
      if (ok) toast.success(ok);
      load();
      return true;
    } catch (e) {
      toast.error(e?.response?.data?.message || "Something went wrong");
      return false;
    } finally {
      lock.current = false;
      setBusyKey(null);
    }
  };

  const decide = (reqId, docId, decision, note = "") =>
    run(
      () =>
        api.post(`/api/signing/requests/${reqId}/documents/${docId}/review`, {
          decision,
          note,
        }),
      decision === "approved" ? "Approved" : "Rejected",
      `${decision === "approved" ? "ap" : "rj"}-${docId}`,
    );

  const openDoc = async (reqId, doc, print = false) => {
    if (lock.current) return;
    lock.current = true;
    setBusyKey(`vw-${doc.id}`);
    try {
      const { data } = await api.get(
        `/api/signing/requests/${reqId}/documents/${doc.id}`,
      );
      const html = data.document?.html || "";
      if (!print) return setViewer({ title: doc.title, html });
      const w = window.open("", "_blank");
      if (!w) return toast.error("Allow pop-ups to print");
      w.document.write(html);
      w.document.close();
      setTimeout(() => w.print(), 400);
    } catch {
      toast.error("Could not open the document");
    } finally {
      lock.current = false;
      setBusyKey(null);
    }
  };

  const needsReview = useMemo(
    () =>
      requests.reduce(
        (n, r) =>
          n +
          (r.parties || []).reduce(
            (m, p) =>
              m +
              (p.documents || []).filter((d) => d.signedAt && !d.reviewDecision)
                .length,
            0,
          ),
        0,
      ),
    [requests],
  );

  const setFilter = (key) => (e) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  const filtersActive = useMemo(
    () =>
      Object.keys(EMPTY_FILTERS).some((k) => filters[k] !== EMPTY_FILTERS[k]),
    [filters],
  );

  const visible = useMemo(() => {
    if (!filtersActive) return requests;
    const q = filters.q.trim().toLowerCase();
    const from = filters.from ? new Date(`${filters.from}T00:00:00`) : null;
    const to = filters.to ? new Date(`${filters.to}T23:59:59.999`) : null;
    const has = (v) =>
      String(v || "")
        .toLowerCase()
        .includes(q);

    return requests
      .map((r) => {
        const created = r.created_at ? new Date(r.created_at) : null;
        if (from && (!created || created < from)) return null;
        if (to && (!created || created > to)) return null;

        const requestHit =
          !q ||
          has(r.request_no) ||
          has(r.booking_form_code) ||
          has(r.rgl_booking_number) ||
          has(r.subject);

        const parties = (r.parties || [])
          .map((p) => {
            if (filters.role !== "all" && p.role !== filters.role) return null;
            const docs = p.documents || [];
            const partyHit =
              requestHit ||
              has(p.name) ||
              has(p.email) ||
              docs.some((d) => has(d.title));
            if (!partyHit) return null;
            const kept =
              filters.status === "all"
                ? docs
                : docs.filter((d) => {
                    const tone = docTone(r, p, d);
                    return tone === filters.status;
                  });
            if (!kept.length) return null;
            return { ...p, documents: kept };
          })
          .filter(Boolean);

        return parties.length ? { ...r, parties } : null;
      })
      .filter(Boolean);
  }, [requests, filters, filtersActive]);

  if (!orderId && !kind)
    return (
      <Box sx={{ p: { xs: 0.5, sm: 3 } }}>
        <Typography color="text.secondary">
          Open a document from an order to see what was sent for it.
        </Typography>
      </Box>
    );

  if (loading)
    return (
      <Box sx={{ p: 6, textAlign: "center" }}>
        <CircularProgress size={26} />
      </Box>
    );

  return (
    <Box
      sx={{
        p: 2.5,
        overflow: "auto",
        height: "100%",
        bgcolor: (th) => (th.palette.mode === "dark" ? "#0f1729" : "#f8fafc"),
      }}
    >
      <Stack
        direction="row"
        spacing={1.25}
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
        sx={{ mb: 2 }}
      >
        <TextField
          size="small"
          placeholder="Search name, email, request or booking no."
          value={filters.q}
          onChange={setFilter("q")}
          sx={{ minWidth: 280, flex: 1, bgcolor: "background.paper" }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          select
          size="small"
          label="Status"
          value={filters.status}
          onChange={setFilter("status")}
          sx={{ width: { xs: "100%", sm: 170 }, bgcolor: "background.paper" }}
        >
          {STATUS_OPTIONS.map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {value === "review" && needsReview
                ? `${label} (${needsReview})`
                : label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Signer"
          value={filters.role}
          onChange={setFilter("role")}
          sx={{ width: { xs: "100%", sm: 130 }, bgcolor: "background.paper" }}
        >
          <MenuItem value="all">Everyone</MenuItem>
          <MenuItem value="sender">Senders</MenuItem>
          <MenuItem value="receiver">Receivers</MenuItem>
        </TextField>
        <TextField
          size="small"
          type="date"
          label="Sent from"
          value={filters.from}
          onChange={setFilter("from")}
          InputLabelProps={{ shrink: true }}
          inputProps={{ max: filters.to || undefined }}
          sx={{ width: { xs: "100%", sm: 160 }, bgcolor: "background.paper" }}
        />
        <TextField
          size="small"
          type="date"
          label="Sent to"
          value={filters.to}
          onChange={setFilter("to")}
          InputLabelProps={{ shrink: true }}
          inputProps={{ min: filters.from || undefined }}
          sx={{ width: { xs: "100%", sm: 160 }, bgcolor: "background.paper" }}
        />
        {filtersActive && (
          <Button
            size="small"
            sx={{ textTransform: "none" }}
            onClick={() => setFilters(EMPTY_FILTERS)}
          >
            Clear filters
          </Button>
        )}
        <Box sx={{ flex: 0 }}>
          <IconButton size="small" onClick={load}>
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Box>
      </Stack>

      {!visible.length && (
        <Box sx={{ py: 8, textAlign: "center" }}>
          <Typography fontWeight={600}>
            {filtersActive
              ? "Nothing matches these filters"
              : "Nothing sent yet"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {filtersActive
              ? "Try a different search or clear the filters."
              : "Pick documents on the first tab and send them for signature."}
          </Typography>
        </Box>
      )}

      <Stack spacing={2}>
        {visible.map((r) => {
          const closed = ["revoked", "completed"].includes(r.status);
          const title =
            r.kind === "booking"
              ? `Booking ${r.booking_form_code || ""}`
              : r.rgl_booking_number
                ? `Order ${r.rgl_booking_number}`
                : r.request_no;
          return (
            <Box
              key={r.id}
              sx={{
                bgcolor: "background.paper",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
                overflow: "hidden",
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  px: 2,
                  py: 1.25,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Box>
                  <Typography fontWeight={700}>{title}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {r.request_no} · sent {fmt(r.created_at)}
                    {r.expected_ship_date
                      ? ` · ships ${r.expected_ship_date}`
                      : ""}
                    {!closed && r.expires_at
                      ? ` · expires ${fmt(r.expires_at)}`
                      : ""}
                  </Typography>
                </Box>
                {!closed && (
                  <Button
                    size="small"
                    color="inherit"
                    sx={{ textTransform: "none", color: "text.secondary" }}
                    disabled={anyBusy}
                    onClick={() => setCancel(r)}
                  >
                    Cancel request
                  </Button>
                )}
                {r.status === "revoked" && <Pill tone="cancelled" />}
              </Stack>

              {(r.parties || []).map((p, idx) => (
                <Box
                  key={p.id}
                  sx={{
                    px: 2,
                    py: 1.5,
                    borderTop: idx ? "1px solid" : 0,
                    borderColor: "divider",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    spacing={2}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600}>
                        {p.name || p.email}{" "}
                        <Typography
                          component="span"
                          variant="caption"
                          color="text.secondary"
                        >
                          {p.role === "sender" ? "Sender" : "Receiver"}
                        </Typography>
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                      >
                        {p.email}
                        {p.submittedAt
                          ? ` · signed ${fmt(p.submittedAt)}`
                          : p.openedAt
                            ? ` · opened ${fmt(p.openedAt)}`
                            : !p.sentAt
                              ? " · waiting in the email queue"
                              : ""}
                      </Typography>
                      {p.emailError && (
                        <Typography
                          variant="caption"
                          color="error"
                          display="block"
                        >
                          {p.emailError}
                        </Typography>
                      )}
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      {p.submittedAt &&
                        filters.status === "all" &&
                        (p.documents || []).some((d) => !d.reviewDecision) && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            sx={{ textTransform: "none" }}
                            disabled={anyBusy}
                            startIcon={spin(`pa-${p.id}`)}
                            onClick={() =>
                              run(
                                () =>
                                  api.post(
                                    `/api/signing/requests/${r.id}/parties/${p.id}/review`,
                                    { decision: "approved" },
                                  ),
                                "All approved",
                                `pa-${p.id}`,
                              )
                            }
                          >
                            Approve all
                          </Button>
                        )}
                      {!p.submittedAt && r.status !== "revoked" && (
                        <Button
                          size="small"
                          sx={{ textTransform: "none" }}
                          disabled={anyBusy}
                          startIcon={spin(`rs-${p.id}`)}
                          onClick={() =>
                            run(
                              () =>
                                api.post(
                                  `/api/signing/requests/${r.id}/parties/${p.id}/resend`,
                                  {},
                                ),
                              p.sentAt
                                ? "Sent again with a new link and code"
                                : "Email sent",
                              `rs-${p.id}`,
                            )
                          }
                        >
                          {p.sentAt ? "Resend email" : "Send now"}
                        </Button>
                      )}
                    </Stack>
                  </Stack>

                  {(p.idNumber || p.tradeLicenseNumber) && (
                    <Stack
                      direction="row"
                      spacing={3}
                      alignItems="center"
                      sx={{ mt: 1, flexWrap: "wrap" }}
                    >
                      {p.evidenceSource && (
                        <Tooltip
                          title={
                            p.evidenceSource === "kyc"
                              ? `Taken from the approved KYC form #${p.kycFormId}${p.kycCustomerRef ? ` (customer ${p.kycCustomerRef})` : ""}`
                              : p.evidenceSource === "previous"
                                ? "Taken from this signer's earlier approved signing"
                                : "Entered by the signer in this request"
                          }
                        >
                          <Chip
                            size="small"
                            variant="outlined"
                            color={
                              p.evidenceSource === "kyc"
                                ? "success"
                                : p.evidenceSource === "previous"
                                  ? "info"
                                  : "default"
                            }
                            label={
                              p.evidenceSource === "kyc"
                                ? "From approved KYC"
                                : p.evidenceSource === "previous"
                                  ? "From earlier signing"
                                  : "Submitted by signer"
                            }
                          />
                        </Tooltip>
                      )}
                      {p.idNumber && (
                        <Typography variant="caption">
                          <Box
                            component="span"
                            sx={{ color: "text.secondary" }}
                          >
                            {String(p.idType || "ID")
                              .replace("_", " ")
                              .toUpperCase()}
                          </Box>{" "}
                          <b>{p.idNumber}</b>{" "}
                          {p.idDocUrl && (
                            <a
                              href={p.idDocUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              open
                            </a>
                          )}
                        </Typography>
                      )}
                      {p.tradeLicenseNumber && (
                        <Typography variant="caption">
                          <Box
                            component="span"
                            sx={{ color: "text.secondary" }}
                          >
                            Trade license
                          </Box>{" "}
                          <b>{p.tradeLicenseNumber}</b>{" "}
                          {p.tradeLicenseDocUrl && (
                            <a
                              href={p.tradeLicenseDocUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              open
                            </a>
                          )}
                        </Typography>
                      )}
                      {(p.kycAttachments || []).map((a, i, list) => (
                        <Typography key={a.id} variant="caption">
                          <Box
                            component="span"
                            sx={{ color: "text.secondary" }}
                          >
                            {kycDocLabel(a, i, list)}
                          </Box>{" "}
                          <a href={a.url} target="_blank" rel="noreferrer">
                            open
                          </a>
                        </Typography>
                      ))}
                    </Stack>
                  )}

                  <Box sx={{ mt: 1.25 }}>
                    {(p.documents || []).map((d) => {
                      const tone = docTone(r, p, d);
                      const menu = [];
                      if (d.signedAt)
                        menu.push({
                          label: "Print",
                          run: () => openDoc(r.id, d, true),
                        });
                      if (d.signedAt && !d.finalUrl)
                        menu.push({
                          label: "Store a copy",
                          run: () =>
                            run(
                              () =>
                                api.post(
                                  `/api/signing/requests/${r.id}/documents/${d.id}/finalize`,
                                  {},
                                ),
                              "Copy stored",
                              `fz-${d.id}`,
                            ),
                        });
                      if (d.finalUrl)
                        menu.push({
                          label: "Open stored copy",
                          run: () =>
                            window.open(d.finalUrl, "_blank", "noreferrer"),
                        });
                      return (
                        <Box key={d.id}>
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            sx={{
                              py: 0.75,
                              px: 1,
                              mx: -1,
                              borderRadius: 1,
                              "&:hover": { bgcolor: "action.hover" },
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{ flex: 1, minWidth: 0 }}
                              noWrap
                              title={d.title}
                            >
                              {d.title}
                            </Typography>
                            <Pill tone={tone} title={d.reviewNote || ""} />
                            <Button
                              size="small"
                              sx={{ textTransform: "none", minWidth: 0 }}
                              disabled={anyBusy}
                              startIcon={spin(`vw-${d.id}`)}
                              onClick={() => openDoc(r.id, d)}
                            >
                              View
                            </Button>
                            {d.signedAt && !d.reviewDecision && (
                              <>
                                <Button
                                  size="small"
                                  variant="contained"
                                  color="success"
                                  disableElevation
                                  sx={{ textTransform: "none" }}
                                  disabled={anyBusy}
                                  startIcon={spin(`ap-${d.id}`)}
                                  onClick={() => decide(r.id, d.id, "approved")}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  sx={{ textTransform: "none" }}
                                  disabled={anyBusy}
                                  onClick={() => setReject({ r, d })}
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                            {d.reviewDecision === "rejected" &&
                              r.kind === "booking" && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  sx={{ textTransform: "none" }}
                                  disabled={anyBusy}
                                  startIcon={spin(`ri-${p.id}`)}
                                  onClick={() =>
                                    run(
                                      () =>
                                        api.post(
                                          `/api/signing/requests/${r.id}/parties/${p.id}/reissue`,
                                          {},
                                        ),
                                      "New request queued",
                                      `ri-${p.id}`,
                                    )
                                  }
                                >
                                  Send again
                                </Button>
                              )}
                            {d.reviewDecision === "rejected" &&
                              r.kind !== "booking" &&
                              onSendAgain && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  sx={{ textTransform: "none" }}
                                  disabled={anyBusy}
                                  onClick={() => onSendAgain([d.docKey])}
                                >
                                  Send again
                                </Button>
                              )}
                            <RowMenu items={menu} />
                          </Stack>
                          {d.reviewDecision === "rejected" && (
                            <Box
                              sx={{
                                mx: 0,
                                mb: 0.75,
                                px: 1.5,
                                py: 0.75,
                                borderRadius: 1,
                                bgcolor: (th) =>
                                  th.palette.mode === "dark"
                                    ? "#3a2230"
                                    : "#fef2f2",
                                borderLeft: "3px solid #dc2626",
                              }}
                            >
                              <Typography
                                variant="caption"
                                sx={{
                                  color: (th) =>
                                    th.palette.mode === "dark"
                                      ? "#fca5a5"
                                      : "#991b1b",
                                  fontWeight: 700,
                                }}
                              >
                                Rejected
                                {d.reviewedAt ? ` on ${fmt(d.reviewedAt)}` : ""}
                              </Typography>
                              <Typography
                                variant="body2"
                                sx={{
                                  color: (th) =>
                                    th.palette.mode === "dark"
                                      ? "#fecaca"
                                      : "#7f1d1d",
                                }}
                              >
                                {d.reviewNote || "No reason recorded"}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              ))}
            </Box>
          );
        })}
      </Stack>

      <Dialog
        open={!!viewer}
        onClose={() => setViewer(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { height: "92vh" } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            py: 1.25,
          }}
        >
          <Typography fontWeight={700}>{viewer?.title}</Typography>
          <IconButton size="small" onClick={() => setViewer(null)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          <iframe
            title="document"
            sandbox=""
            srcDoc={viewer?.html || ""}
            style={{ width: "100%", height: "100%", border: 0 }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!reject}
        onClose={() => setReject(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Reject this document?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {reject?.d?.title}. The reason is only visible to your team.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={2}
            size="small"
            label="Reason"
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            disabled={anyBusy}
            onClick={() => {
              setReject(null);
              setRejectNote("");
            }}
          >
            Back
          </Button>
          <Button
            color="error"
            variant="contained"
            disableElevation
            disabled={!rejectNote.trim() || anyBusy}
            startIcon={reject ? spin(`rj-${reject.d.id}`) : null}
            onClick={async () => {
              const { r, d } = reject;
              const ok = await decide(
                r.id,
                d.id,
                "rejected",
                rejectNote.trim(),
              );
              if (ok) {
                setReject(null);
                setRejectNote("");
              }
            }}
          >
            Reject
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={!!cancel}
        onClose={() => setCancel(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Cancel this request?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Links that have not been signed will stop working. Signed documents
            are kept.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button disabled={anyBusy} onClick={() => setCancel(null)}>
            Keep it
          </Button>
          <Button
            color="error"
            variant="contained"
            disableElevation
            disabled={anyBusy}
            startIcon={cancel ? spin(`cx-${cancel.id}`) : null}
            onClick={async () => {
              const id = cancel.id;
              const ok = await run(
                () => api.post(`/api/signing/requests/${id}/revoke`, {}),
                "Request cancelled",
                `cx-${id}`,
              );
              if (ok) setCancel(null);
            }}
          >
            Cancel request
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DocumentTracker;
