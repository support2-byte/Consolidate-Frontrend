import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  FormControlLabel,
  FormGroup,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import RefreshIcon from "@mui/icons-material/Refresh";
import SendIcon from "@mui/icons-material/Send";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";

const TEAL = "#0d6c6a";
const TEAL_DARK = "#0a5250";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const REPORTS = {
  rfd: {
    label: "Warehouse Outstanding (Ready for Delivery)",
    short: "Outstanding",
    path: "/api/reports/rfd-outstanding",
    file: "Warehouse-Outstanding",
  },
  collected: {
    label: "Daily Collection (collections created today)",
    short: "Daily Collection",
    path: "/api/reports/collected",
    file: "Daily-Collection",
  },
  due: {
    label: "Collection Report with Due Payments",
    short: "Due Payments",
    path: "/api/reports/due",
    file: "Collection-Due-Payments",
  },
  status: {
    label:
      "Status Report (statuses and created date range, not in the daily email)",
    short: "Status Report",
    path: "/api/reports/status",
    file: "Status-Report",
  },
};

const splitEmails = (raw) =>
  String(raw || "")
    .split(/[,;\s]+/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);

const todayLabel = () =>
  new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dubai",
  });

const EmailChipInput = ({ label, value, onChange, blocked = [], draftRef }) => {
  const [input, setInput] = useState("");

  const setDraft = (text) => {
    setInput(text);
    if (draftRef) draftRef.current = text;
  };

  const commit = (raw) => {
    const parts = splitEmails(raw);
    if (parts.length) onChange([...new Set([...value, ...parts])]);
    setDraft("");
  };

  return (
    <Autocomplete
      multiple
      freeSolo
      options={[]}
      value={value}
      inputValue={input}
      onChange={(_, next, reason) => {
        if (reason === "blur") return;
        onChange([...new Set(next.flatMap((v) => splitEmails(v)))]);
        setDraft("");
      }}
      onInputChange={(_, text, reason) => {
        if (reason === "input" && /[,;\s]$/.test(text)) {
          commit(text);
          return;
        }
        setDraft(text);
      }}
      onBlur={() => {
        if (input.trim()) commit(input);
      }}
      renderTags={(tags, getTagProps) =>
        tags.map((tag, index) => {
          const { key, ...tagProps } = getTagProps({ index });
          const invalid = !EMAIL_PATTERN.test(tag) || blocked.includes(tag);
          return (
            <Chip
              key={key}
              size="small"
              label={tag}
              color={invalid ? "error" : "default"}
              {...tagProps}
            />
          );
        })
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          size="small"
          placeholder="Type an email, press Enter or comma"
        />
      )}
    />
  );
};

export default function ReportsPage() {
  const { isSuperAdmin, isAdmin } = useAuth();
  const allowed = isSuperAdmin() || isAdmin();

  const { statuses } = useContext(AppContext);
  const [selected, setSelected] = useState({
    rfd: true,
    collected: true,
    due: true,
    status: false,
  });
  const [statusDraft, setStatusDraft] = useState([]);
  const [statusFilter, setStatusFilter] = useState([]);
  const [createdFromDraft, setCreatedFromDraft] = useState("");
  const [createdToDraft, setCreatedToDraft] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const reqRef = useRef({});

  const statusOptions = useMemo(
    () => [
      ...new Set(
        (statuses || [])
          .filter((s) => s.status !== false && s.order_status)
          .map((s) => s.order_status),
      ),
    ],
    [statuses],
  );
  const draftChanged =
    [...statusDraft].sort().join("|") !== [...statusFilter].sort().join("|") ||
    createdFromDraft !== createdFrom ||
    createdToDraft !== createdTo;
  const createdInvalid =
    !!createdFromDraft && !!createdToDraft && createdFromDraft > createdToDraft;
  const statusParams = {
    statuses: statusFilter.join("|"),
    createdFrom: createdFrom || undefined,
    createdTo: createdTo || undefined,
  };
  const [to, setTo] = useState([]);
  const [cc, setCc] = useState([]);
  const [bcc, setBcc] = useState([]);
  const [subject, setSubject] = useState(
    `Daily Consolidate Reports - ${todayLabel()}`,
  );
  const [message, setMessage] = useState(
    "Your Daily Warehouse Outstanding Report, Daily Collection Report & Collection Report with Due Payments.",
  );
  const [sending, setSending] = useState(false);
  const toDraft = useRef("");
  const ccDraft = useRef("");
  const bccDraft = useRef("");

  const [previewKey, setPreviewKey] = useState("rfd");
  const [previews, setPreviews] = useState({});

  const loadPreview = useCallback(
    async (key) => {
      const mine = (reqRef.current[key] = (reqRef.current[key] || 0) + 1);
      setPreviews((p) => ({ ...p, [key]: { ...p[key], loading: true } }));
      try {
        const { data } = await api.get(REPORTS[key].path, {
          params: key === "status" ? statusParams : undefined,
        });
        if (reqRef.current[key] !== mine) return;
        setPreviews((p) => ({ ...p, [key]: { ...data, loading: false } }));
        setTo((cur) => (cur.length ? cur : data.recipients || []));
      } catch (err) {
        if (reqRef.current[key] !== mine) return;
        setPreviews((p) => ({ ...p, [key]: { loading: false, failed: true } }));
        toast.error(err.response?.data?.message || "Failed to load the report");
      }
    },
    [statusFilter, createdFrom, createdTo],
  );

  const applyStatusFilter = () => {
    setStatusFilter(statusDraft);
    setCreatedFrom(createdFromDraft);
    setCreatedTo(createdToDraft);
    setPreviews((p) => {
      const next = { ...p };
      delete next.status;
      return next;
    });
  };

  useEffect(() => {
    if (allowed && !previews[previewKey]) loadPreview(previewKey);
  }, [allowed, previewKey, previews, loadPreview]);

  const chosen = useMemo(
    () => Object.keys(REPORTS).filter((k) => selected[k]),
    [selected],
  );
  const downloadPdf = async (key) => {
    try {
      const res = await api.get(`${REPORTS[key].path}/pdf`, {
        responseType: "blob",
        params: key === "status" ? statusParams : undefined,
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${REPORTS[key].file}-${previews[key]?.report?.reportDate || "report"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download the PDF");
    }
  };

  const handleSend = async () => {
    if (sending) return;

    const uniq = (list) => [...new Set(list)];
    const finalTo = uniq([...to, ...splitEmails(toDraft.current)]);
    const finalCc = uniq([...cc, ...splitEmails(ccDraft.current)]);
    const finalBcc = uniq([...bcc, ...splitEmails(bccDraft.current)]);
    setTo(finalTo);
    setCc(finalCc);
    setBcc(finalBcc);
    toDraft.current = ccDraft.current = bccDraft.current = "";

    if (!chosen.length) {
      toast.warning("Select at least one report");
      return;
    }
    if (!finalTo.length) {
      toast.warning("Add at least one recipient in To");
      return;
    }
    if (
      ![...finalTo, ...finalCc, ...finalBcc].every((e) => EMAIL_PATTERN.test(e))
    ) {
      toast.warning("One or more email addresses are invalid");
      return;
    }
    if (!subject.trim()) {
      toast.warning("Enter a subject");
      return;
    }

    setSending(true);
    try {
      const { data } = await api.post("/api/reports/send", {
        reports: chosen,
        to: finalTo,
        cc: finalCc,
        bcc: finalBcc,
        subject: subject.trim(),
        message,
        statuses: statusFilter,
        createdFrom: createdFrom || undefined,
        createdTo: createdTo || undefined,
      });
      const r = data.recipients || {};
      const n = new Set([...(r.to || []), ...(r.cc || []), ...(r.bcc || [])])
        .size;
      toast.success(
        `Added to the email queue for ${n} recipient${n === 1 ? "" : "s"}. Send it from Email Notifications > Report Emails.`,
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to add the email to the queue",
      );
    } finally {
      setSending(false);
    }
  };

  if (!allowed) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">You do not have access to this page.</Alert>
      </Box>
    );
  }

  const preview = previews[previewKey];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography
        variant="h5"
        fontWeight={700}
        color="var(--rg-tealText)"
        sx={{ mb: 0.5 }}
      >
        Reports
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
        The daily email goes out automatically at 10:00 PM UAE time with the
        Outstanding, Daily Collection and Due Payments reports. The Status
        Report is never part of it. Here you can queue a manual email: the
        reports are saved as they are right now, and you send it later from
        Email Notifications.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gap: 2.5,
          gridTemplateColumns: { xs: "1fr", lg: "420px 1fr" },
          alignItems: "start",
        }}
      >
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
          <Stack spacing={2}>
            <Typography
              variant="subtitle1"
              fontWeight={700}
              color="var(--rg-tealText)"
            >
              Queue an email
            </Typography>

            <Box>
              <Typography variant="caption" fontWeight={700} color="grey.600">
                REPORTS TO INCLUDE
              </Typography>
              <FormGroup>
                {Object.entries(REPORTS).map(([key, r]) => (
                  <FormControlLabel
                    key={key}
                    control={
                      <Checkbox
                        size="small"
                        checked={!!selected[key]}
                        onChange={(e) =>
                          setSelected((s) => ({
                            ...s,
                            [key]: e.target.checked,
                          }))
                        }
                        sx={{
                          "&.Mui-checked": {
                            color: (t) =>
                              t.palette.mode === "dark" ? "#8eebe9" : TEAL,
                          },
                        }}
                      />
                    }
                    label={r.label}
                  />
                ))}
              </FormGroup>
              {selected.status && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mt: 0.5 }}
                >
                  Status Report statuses:{" "}
                  {statusFilter.length
                    ? statusFilter.join(", ")
                    : "all statuses"}
                  {createdFrom || createdTo
                    ? `, created ${createdFrom || "any"} to ${createdTo || "any"}`
                    : ""}{" "}
                  (the filters applied on the Status Report tab)
                </Typography>
              )}
            </Box>

            <EmailChipInput
              label="To"
              value={to}
              onChange={setTo}
              draftRef={toDraft}
            />
            <EmailChipInput
              label="Cc"
              value={cc}
              onChange={setCc}
              draftRef={ccDraft}
            />
            <EmailChipInput
              label="Bcc"
              value={bcc}
              onChange={setBcc}
              draftRef={bccDraft}
            />
            <TextField
              label="Subject"
              size="small"
              fullWidth
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              inputProps={{ maxLength: 200 }}
            />
            <TextField
              label="Message"
              size="small"
              fullWidth
              multiline
              minRows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              inputProps={{ maxLength: 5000 }}
            />

            <Button
              variant="contained"
              onClick={handleSend}
              disabled={sending || !chosen.length}
              startIcon={
                sending ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <SendIcon />
                )
              }
              sx={{ bgcolor: TEAL, "&:hover": { bgcolor: TEAL_DARK } }}
            >
              {sending ? "Saving..." : "Add to email queue"}
            </Button>
          </Stack>
        </Paper>

        <Paper
          variant="outlined"
          sx={{ borderRadius: 2.5, overflow: "hidden", mb: 4 }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            sx={{
              p: 1.5,
              bgcolor: (t) =>
                t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4",
            }}
          >
            <ToggleButtonGroup
              exclusive
              size="small"
              value={previewKey}
              onChange={(_, v) => v && setPreviewKey(v)}
            >
              {Object.entries(REPORTS).map(([key, r]) => (
                <ToggleButton key={key} value={key} sx={{ px: 2 }}>
                  {r.short}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                startIcon={<RefreshIcon />}
                disabled={preview?.loading}
                onClick={() => loadPreview(previewKey)}
              >
                Refresh
              </Button>
              <Button
                size="small"
                startIcon={<PictureAsPdfIcon />}
                disabled={preview?.loading || preview?.failed}
                onClick={() => downloadPdf(previewKey)}
              >
                Download PDF
              </Button>
            </Stack>
          </Stack>
          {previewKey === "status" && (
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={1}
              alignItems={{ md: "flex-start" }}
              sx={{ p: 1.5, borderBottom: 1, borderColor: "divider" }}
            >
              <Autocomplete
                multiple
                disableCloseOnSelect
                size="small"
                fullWidth
                options={statusOptions}
                value={statusDraft}
                onChange={(_, v) => setStatusDraft(v)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Status filter"
                    placeholder={statusDraft.length ? "" : "All statuses"}
                  />
                )}
              />
              <TextField
                size="small"
                type="date"
                label="Created from"
                value={createdFromDraft}
                onChange={(e) => setCreatedFromDraft(e.target.value)}
                InputLabelProps={{ shrink: true }}
                error={createdInvalid}
                sx={{ minWidth: 160 }}
              />
              <TextField
                size="small"
                type="date"
                label="Created to"
                value={createdToDraft}
                onChange={(e) => setCreatedToDraft(e.target.value)}
                InputLabelProps={{ shrink: true }}
                error={createdInvalid}
                helperText={createdInvalid ? "Before the from date" : undefined}
                sx={{ minWidth: 160 }}
              />
              <Button
                variant="contained"
                onClick={applyStatusFilter}
                disabled={!draftChanged || createdInvalid || preview?.loading}
                sx={{
                  bgcolor: TEAL,
                  "&:hover": { bgcolor: TEAL_DARK },
                  minWidth: 96,
                  height: 40,
                }}
              >
                Apply
              </Button>
              <Button
                onClick={() => {
                  setStatusDraft([]);
                  setCreatedFromDraft("");
                  setCreatedToDraft("");
                }}
                disabled={
                  !statusDraft.length && !createdFromDraft && !createdToDraft
                }
                sx={{ height: 40 }}
              >
                Clear
              </Button>
            </Stack>
          )}
          <Box sx={{ height: "75vh" }}>
            {!preview || preview.loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                <CircularProgress />
              </Box>
            ) : (
              <iframe
                title="report-preview"
                srcDoc={preview.html || ""}
                style={{ width: "100%", height: "100%", border: "none" }}
              />
            )}
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
