import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Paper,
  Chip,
  CircularProgress,
  Button,
  TextField,
  Tabs,
  Tab,
  Stack,
  Tooltip,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  IconButton,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import { toast } from "react-toastify";
import { api } from "../api";
import { getStatusColors } from "../Utlis/statusColorsTheme";

const TEAL = "#1a7a6e";
const MAX_GRACE = 2;
const FINAL = ["Shipment Delivered", "Rejected", "Cancelled"];
const head = { color: "white", fontWeight: 600 };

const HELP = {
  inStatus: "Days since the item's status last changed.",
  idle: "Days since the status changed or since the last grace was added, whichever is later. This is the number compared against Check After.",
  checkAfter:
    "Idle days allowed before the item is flagged. It is half of the time between the status date (or last grace date) and the ETA, rounded up, minimum 1 day. If no ETA is saved, the status's Days Offset is used instead.",
  grace:
    "Grace extensions used for the current status, out of 2. Resets to 0 when the status changes.",
  flag: (
    <Box sx={{ lineHeight: 1.7 }}>
      <div>
        <b>Delayed:</b> marked by an admin, or automatically after 2 graces.
      </div>
      <div>
        <b>Closed:</b> delivered, rejected or cancelled. Not monitored.
      </div>
      <div>
        <b>Stale:</b> idle days reached Check After. Needs admin action.
      </div>
      <div>
        <b>On track:</b> idle days are below Check After.
      </div>
    </Box>
  ),
};

const HeadCell = ({ label, help }) => (
  <TableCell sx={head}>
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
      {label}
      {help && (
        <Tooltip title={help} arrow placement="top" enterTouchDelay={0}>
          <InfoOutlinedIcon
            sx={{ fontSize: 16, opacity: 0.85, cursor: "help" }}
          />
        </Tooltip>
      )}
    </Box>
  </TableCell>
);

const formatDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

const ACTIONS = {
  status_changed: {
    label: "Status changed",
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e3f2fd"),
    text: (t) => (t.palette.mode === "dark" ? "#8ebaeb" : "#1565c0"),
  },
  admin_notified: {
    label: "Admin notified",
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
  },
  grace_added: {
    label: "Grace added",
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  delayed: {
    label: "Marked Delayed",
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
    text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
  },
  auto_delayed: {
    label: "Auto-delayed",
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
    text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
  },
};

const FLAG_INFO = [
  {
    value: "on_track",
    label: "On track",
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
    desc: "Idle days are below Check After.",
  },
  {
    value: "stale",
    label: "Stale",
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
    desc: "Idle days reached Check After. Needs admin action.",
  },
  {
    value: "delayed",
    label: "Delayed",
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
    text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
    desc: "Marked by an admin, or automatically after 2 graces.",
  },
  {
    value: "closed",
    label: "Closed",
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
    desc: "Delivered, rejected or cancelled. Not monitored.",
  },
  {
    value: "eta_reached",
    label: "ETA Reached",
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
    text: (t) => (t.palette.mode === "dark" ? "#c88eeb" : "#6a1b9a"),
    desc: "Today is on or after the ETA. Only Stale or Delayed items; On track and Closed are excluded.",
  },
];

const ETA_REACHED = {
  label: "ETA Reached",
  bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
  text: (t) => (t.palette.mode === "dark" ? "#c88eeb" : "#6a1b9a"),
};

const flagOf = (r) => {
  if (r.is_delayed)
    return {
      label: "Delayed",
      bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
      text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
      tip:
        r.delayed_reason === "auto"
          ? "Auto-marked after grace limit"
          : "Marked by admin",
    };
  if (FINAL.includes(r.status))
    return {
      label: "Closed",
      bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
      text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
    };
  if (r.idle_days >= r.check_after_days)
    return {
      label: "Stale",
      bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
      text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
      tip: `No update for ${r.idle_days} days (check point: ${r.check_after_days} days)`,
    };
  return {
    label: "On track",
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  };
};

export default function ETAMonitoringPage() {
  const [tab, setTab] = useState(0);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [search, setSearch] = useState("");
  const [running, setRunning] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [statusOptions, setStatusOptions] = useState([]);
  const [flagFilter, setFlagFilter] = useState("");
  const [etaFrom, setEtaFrom] = useState("");
  const [etaTo, setEtaTo] = useState("");
  const [counts, setCounts] = useState({});

  const [openGroups, setOpenGroups] = useState({});

  const groups = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      const key = `${r.rgl_booking_number || ""}|${r.booking_ref || ""}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          formNo: r.rgl_booking_number,
          bookingRef: r.booking_ref,
          receiver: r.receiver_name,
          items: [],
        });
      }
      map.get(key).items.push(r);
    });
    return [...map.values()];
  }, [rows]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(
        tab === 0 ? "/api/eta-monitor/items" : "/api/eta-monitor/log",
        {
          params: {
            page: page + 1,
            limit: rowsPerPage,
            search,
            status: statusFilter,
            ...(tab === 0 && flagFilter ? { flag: flagFilter } : {}),
            ...(tab === 0 && etaFrom ? { eta_from: etaFrom } : {}),
            ...(tab === 0 && etaTo ? { eta_to: etaTo } : {}),
          },
        },
      );
      setRows(data.rows || []);
      setTotal(data.total || 0);
      if (tab === 0) setCounts(data.counts || {});
    } catch (e) {
      toast.error(
        e.response?.data?.message || "Failed to load ETA monitoring data",
      );
    } finally {
      setLoading(false);
    }
  }, [
    tab,
    page,
    rowsPerPage,
    search,
    statusFilter,
    flagFilter,
    etaFrom,
    etaTo,
  ]);

  const loadStatusOptions = useCallback(async () => {
    try {
      const { data } = await api.get("/api/eta-monitor/statuses");
      setStatusOptions(data.statuses || []);
    } catch {}
  }, []);

  useEffect(() => {
    loadStatusOptions();
  }, [loadStatusOptions]);

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [load]);

  const runNow = async () => {
    setRunning(true);
    try {
      const { data } = await api.post("/api/eta-monitor/run");
      const s = data.summary;
      toast.success(
        `Check complete: ${s.notified} notified, ${s.autoDelayed} auto-delayed, ${s.statusChanges} status resets.`,
      );
      load();
      loadStatusOptions();
    } catch (e) {
      toast.error(e.response?.data?.message || "Check failed");
    } finally {
      setRunning(false);
    }
  };

  const chip = (label, bg, text) => (
    <Chip
      label={label}
      size="small"
      sx={{ bgcolor: bg, color: text, fontWeight: 600, border: "none" }}
    />
  );

  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="h4" fontWeight="bold" color="#f58220">
          ETA Monitoring
        </Typography>
        <Button
          variant="outlined"
          onClick={runNow}
          disabled={running}
          sx={{
            borderColor: TEAL,
            color: (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL),
          }}
        >
          {running ? <CircularProgress size={18} /> : "Run check now"}
        </Button>
      </Stack>

      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          border: (t) => `1px solid ${t.palette.divider}`,
          borderRadius: 2,
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ sm: "center" }}
        >
          <TextField
            size="small"
            label="Search form no, booking ref, item ref"
            sx={{ width: { xs: "100%", sm: 320 } }}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={statusOptions.includes(statusFilter) ? statusFilter : ""}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">All</MenuItem>
              {statusOptions.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {tab === 0 && (
            <>
              <TextField
                size="small"
                type="date"
                label="ETA from"
                InputLabelProps={{ shrink: true }}
                inputProps={{ max: etaTo || undefined }}
                sx={{ width: 165 }}
                value={etaFrom}
                onChange={(e) => {
                  setEtaFrom(e.target.value);
                  setPage(0);
                }}
              />
              <TextField
                size="small"
                type="date"
                label="ETA to"
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: etaFrom || undefined }}
                sx={{ width: 165 }}
                value={etaTo}
                onChange={(e) => {
                  setEtaTo(e.target.value);
                  setPage(0);
                }}
              />
              {(etaFrom || etaTo) && (
                <Button
                  size="small"
                  onClick={() => {
                    setEtaFrom("");
                    setEtaTo("");
                    setPage(0);
                  }}
                  sx={{
                    color: (t) =>
                      t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                  }}
                >
                  Clear dates
                </Button>
              )}
            </>
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Items are flagged when they stay in one status past the midpoint
          between the status date and the ETA.
        </Typography>
      </Paper>

      {tab === 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(5, 1fr)",
            },
            gap: 2,
            mb: 2,
          }}
        >
          {FLAG_INFO.map((f) => {
            const active = flagFilter === f.value;
            const toggle = () => {
              setFlagFilter(active ? "" : f.value);
              setPage(0);
            };
            return (
              <Paper
                key={f.value}
                elevation={0}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                onClick={toggle}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle();
                  }
                }}
                sx={{
                  p: 2,
                  borderRadius: 2,
                  cursor: "pointer",
                  border: active ? `2px solid ${f.text}` : "1px solid #e8e8e8",
                  borderLeft: `4px solid ${f.text}`,
                  bgcolor: f.bg,
                  boxShadow: active ? "0 2px 8px rgba(0,0,0,.15)" : "none",
                  opacity: flagFilter && !active ? 0.6 : 1,
                  transition: "all .15s ease",
                  "&:hover": { opacity: 1 },
                }}
              >
                <Stack direction="row" alignItems="baseline" spacing={1}>
                  <Typography
                    variant="h4"
                    fontWeight="bold"
                    sx={{ color: f.text, lineHeight: 1 }}
                  >
                    {counts[f.value] ?? 0}
                  </Typography>
                  <Typography fontWeight={700} sx={{ color: f.text }}>
                    {f.label}
                  </Typography>
                </Stack>
                <Typography
                  variant="body2"
                  sx={{ mt: 0.75, color: "text.secondary" }}
                >
                  {f.desc}
                </Typography>
              </Paper>
            );
          })}
        </Box>
      )}

      <Tabs
        value={tab}
        onChange={(_, v) => {
          setTab(v);
          setPage(0);
        }}
        sx={{ mb: 2 }}
      >
        <Tab label="Monitoring" />
        <Tab label="Activity Log" />
      </Tabs>

      <Paper
        elevation={0}
        sx={{
          border: (t) => `1px solid ${t.palette.divider}`,
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: TEAL }}>
                {tab === 0 && <TableCell sx={{ ...head, width: 40, px: 1 }} />}
                <TableCell sx={{ ...head, py: 1.5 }}>Form Number</TableCell>
                <TableCell sx={head}>Booking Ref</TableCell>
                <TableCell sx={head}>Item Ref</TableCell>
                {tab === 0 ? (
                  <>
                    <TableCell sx={head}>Receiver</TableCell>
                    <TableCell sx={head}>Status</TableCell>
                    <HeadCell label="In Status" help={HELP.inStatus} />
                    <HeadCell label="Idle" help={HELP.idle} />
                    <HeadCell label="Check After" help={HELP.checkAfter} />
                    <HeadCell label="Grace Used" help={HELP.grace} />
                    <TableCell sx={head}>ETA</TableCell>
                    <HeadCell label="Flag" help={HELP.flag} />
                  </>
                ) : (
                  <>
                    <TableCell sx={head}>Status</TableCell>
                    <TableCell sx={head}>Action</TableCell>
                    <TableCell sx={head}>Created Time</TableCell>
                    <TableCell sx={head}>Created By</TableCell>
                    <TableCell sx={head}>ETA</TableCell>
                    <TableCell sx={head}>Note</TableCell>
                  </>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={12} align="center" sx={{ py: 6 }}>
                    <CircularProgress
                      size={28}
                      sx={{
                        color: (t) =>
                          t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={12}
                    align="center"
                    sx={{ py: 6, color: "text.disabled" }}
                  >
                    {tab === 0
                      ? "No items are being monitored yet. Click Run check now."
                      : "Nothing logged yet."}
                  </TableCell>
                </TableRow>
              ) : tab === 0 ? (
                groups.map((g) => {
                  const isOpen = !!openGroups[g.key];

                  const counts = {};
                  g.items.forEach((it) => {
                    const f = flagOf(it);
                    counts[f.label] = counts[f.label]
                      ? { ...counts[f.label], n: counts[f.label].n + 1 }
                      : { ...f, n: 1 };
                    if (it.eta_reached) {
                      counts[ETA_REACHED.label] = counts[ETA_REACHED.label]
                        ? {
                            ...counts[ETA_REACHED.label],
                            n: counts[ETA_REACHED.label].n + 1,
                          }
                        : { ...ETA_REACHED, n: 1 };
                    }
                  });

                  return (
                    <Fragment key={g.key}>
                      <TableRow
                        hover
                        onClick={() =>
                          setOpenGroups((p) => ({ ...p, [g.key]: !p[g.key] }))
                        }
                        sx={{
                          cursor: "pointer",
                          bgcolor: isOpen
                            ? (t) =>
                                t.palette.mode === "dark"
                                  ? "#1a3b47"
                                  : "#d9eeec"
                            : undefined,
                          "& > td": {
                            borderBottom: isOpen ? "none" : undefined,
                          },
                          "& > td:first-of-type": {
                            borderLeft: `4px solid ${isOpen ? TEAL : "transparent"}`,
                          },
                        }}
                      >
                        <TableCell sx={{ width: 40, px: 1 }}>
                          <IconButton size="small" sx={{ color: "#f58220" }}>
                            {isOpen ? (
                              <KeyboardArrowDownIcon />
                            ) : (
                              <KeyboardArrowRightIcon />
                            )}
                          </IconButton>
                        </TableCell>
                        <TableCell
                          sx={{
                            fontWeight: 600,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                          }}
                        >
                          {g.formNo || "-"}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>
                          {g.bookingRef || "-"}
                        </TableCell>
                        <TableCell>
                          {g.items.length} item{g.items.length > 1 ? "s" : ""}
                        </TableCell>
                        <TableCell>{g.receiver || "-"}</TableCell>
                        <TableCell colSpan={6} />
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            flexWrap="wrap"
                            useFlexGap
                          >
                            {Object.values(counts).map((c) => (
                              <Fragment key={c.label}>
                                {chip(`${c.n} ${c.label}`, c.bg, c.text)}
                              </Fragment>
                            ))}
                          </Stack>
                        </TableCell>
                      </TableRow>

                      {isOpen && (
                        <>
                          <TableRow
                            sx={{
                              bgcolor: (t) =>
                                t.palette.mode === "dark"
                                  ? "#523e35"
                                  : "#ffe9d2",
                            }}
                          >
                            <TableCell
                              colSpan={3}
                              sx={{
                                borderLeft: "4px solid #f58220",
                                fontSize: 11,
                                fontWeight: 700,
                                color: (t) =>
                                  t.palette.mode === "dark"
                                    ? "#ebbc8e"
                                    : "#8a4b0f",
                                textTransform: "uppercase",
                                letterSpacing: 0.5,
                                py: 0.75,
                              }}
                            >
                              Items in this order ({g.items.length})
                            </TableCell>
                            {[
                              "Item Ref",
                              "Receiver",
                              "Status",
                              "In Status",
                              "Idle",
                              "Check After",
                              "Grace",
                              "ETA",
                              "Flag",
                            ].map((h) => (
                              <TableCell
                                key={h}
                                sx={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: (t) =>
                                    t.palette.mode === "dark"
                                      ? "#ebbc8e"
                                      : "#8a4b0f",
                                  textTransform: "uppercase",
                                  letterSpacing: 0.5,
                                  py: 0.75,
                                }}
                              >
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>

                          {g.items.map((r, i) => {
                            const st = getStatusColors(r.status);
                            const f = flagOf(r);
                            const last = i === g.items.length - 1;
                            return (
                              <TableRow
                                key={`${r.item_ref}-${i}`}
                                hover
                                sx={{
                                  bgcolor: (t) =>
                                    t.palette.mode === "dark"
                                      ? "#523e35"
                                      : (t) =>
                                          t.palette.mode === "dark"
                                            ? "#3a3238"
                                            : "#fff8f1",
                                  "&:hover": {
                                    bgcolor: (t) =>
                                      (t.palette.mode === "dark"
                                        ? "#4d3a2f"
                                        : "#fff0e0") + " !important",
                                  },
                                  "& > td": {
                                    borderBottom: last
                                      ? `2px solid ${TEAL}`
                                      : "1px dashed #f0d9c2",
                                  },
                                }}
                              >
                                <TableCell
                                  colSpan={3}
                                  sx={{
                                    borderLeft: "4px solid #f58220",
                                    pl: 4,
                                    color: "text.secondary",
                                    fontSize: 12,
                                  }}
                                >
                                  ↳ Item {i + 1}
                                </TableCell>
                                <TableCell
                                  sx={{ fontSize: 13, fontWeight: 500 }}
                                >
                                  {r.item_ref || "-"}
                                </TableCell>
                                <TableCell
                                  sx={{ fontSize: 12, color: "text.secondary" }}
                                >
                                  {r.receiver_name || "-"}
                                </TableCell>
                                <TableCell>
                                  {chip(r.status, st.bg, st.text)}
                                </TableCell>
                                <TableCell sx={{ fontSize: 13 }}>
                                  {r.days_in_status}d
                                </TableCell>
                                <TableCell sx={{ fontSize: 13 }}>
                                  {r.idle_days}d
                                </TableCell>
                                <TableCell sx={{ fontSize: 13 }}>
                                  {FINAL.includes(r.status)
                                    ? "-"
                                    : `${r.check_after_days}d`}
                                </TableCell>
                                <TableCell sx={{ fontSize: 13 }}>
                                  {r.grace_used}/{MAX_GRACE}
                                </TableCell>
                                <TableCell sx={{ fontSize: 13 }}>
                                  {formatDate(r.eta)}
                                </TableCell>
                                <TableCell>
                                  <Stack
                                    direction="row"
                                    spacing={0.5}
                                    flexWrap="wrap"
                                    useFlexGap
                                  >
                                    <Tooltip title={f.tip || ""}>
                                      <span>{chip(f.label, f.bg, f.text)}</span>
                                    </Tooltip>
                                    {r.eta_reached &&
                                      chip(
                                        ETA_REACHED.label,
                                        ETA_REACHED.bg,
                                        ETA_REACHED.text,
                                      )}
                                  </Stack>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </>
                      )}
                    </Fragment>
                  );
                })
              ) : (
                rows.map((r) => {
                  const st = getStatusColors(r.status);
                  const a = ACTIONS[r.action] || {
                    label: r.action,
                    bg: (t) =>
                      t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
                    text: "text.secondary",
                  };
                  return (
                    <TableRow key={r.id} hover>
                      <TableCell>{r.rgl_booking_number || "-"}</TableCell>
                      <TableCell>{r.booking_ref || "-"}</TableCell>
                      <TableCell>{r.item_ref || "-"}</TableCell>
                      <TableCell>
                        {r.status ? chip(r.status, st.bg, st.text) : "-"}
                      </TableCell>
                      <TableCell>{chip(a.label, a.bg, a.text)}</TableCell>
                      <TableCell>{formatDate(r.created_at)}</TableCell>
                      <TableCell>{r.created_by || "-"}</TableCell>
                      <TableCell>{formatDate(r.eta)}</TableCell>
                      <TableCell>{r.note || "-"}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 25, 50, 100]}
      />
    </Box>
  );
}
