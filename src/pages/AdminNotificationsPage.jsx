import { useCallback, useEffect, useState, useMemo } from "react";
import {
  Box,
  Typography,
  Paper,
  Chip,
  CircularProgress,
  Button,
  Tabs,
  Tab,
  Stack,
  Collapse,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  InputAdornment,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  TablePagination,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SearchIcon from "@mui/icons-material/Search";
import { toast } from "react-toastify";
import { api } from "../api";
import { getStatusColors } from "../Utlis/statusColorsTheme";

const TEAL = "#1a7a6e";
const ORANGE = "#f58220";
const MAX_GRACE = 2;

const pad = (n) => String(n).padStart(2, "0");

const formatDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

const formatDateTime = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return `${formatDate(v)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const addDays = (v, days) => {
  if (!v) return null;
  const d = new Date(v);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
};

const OUTCOME = {
  grace_added: {
    label: (r) =>
      Number(r.grace_days_added) > 0
        ? `Grace +${r.grace_days_added} days`
        : "ETA changed manually",
    color: "#2e7d32",
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
  },
  delayed: {
    label: () => "Marked Delayed",
    color: "#c62828",
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
  },
  auto_delayed: {
    label: () => "Auto-marked Delayed",
    color: "#c62828",
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
  },
  superseded: {
    label: () => "Status changed",
    color: "#616161",
    bg: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#f0f0f0"),
  },
};

const GracePips = ({ used }) => (
  <Stack direction="row" spacing={0.6} alignItems="center">
    {[...Array(MAX_GRACE)].map((_, i) => (
      <Box
        key={i}
        sx={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          border: `1.5px solid ${i < used ? ORANGE : TEAL}`,
          bgcolor: i < used ? ORANGE : "transparent",
        }}
      />
    ))}
    <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
      {Math.max(0, MAX_GRACE - used)} left
    </Typography>
  </Stack>
);

const Label = ({ children }) => (
  <Typography
    variant="caption"
    color="text.secondary"
    sx={{ display: "block", lineHeight: 1.4 }}
  >
    {children}
  </Typography>
);

const cardSx = (accent) => ({
  p: { xs: 2, sm: 2.5 },
  mb: 1.5,
  border: "1px solid",
  borderColor: "divider",
  borderLeft: `4px solid ${accent}`,
  borderRadius: 2.5,
  bgcolor: "background.paper",
  display: "grid",
  gap: { xs: 2, md: 3 },
  alignItems: "center",
  transition: "box-shadow .2s",
  "&:hover": { boxShadow: "0 4px 14px rgba(0,0,0,0.08)" },
});

export default function AdminNotificationsPage() {
  const [tab, setTab] = useState("pending");
  const [pending, setPending] = useState([]);
  const [resolved, setResolved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [newEta, setNewEta] = useState("");
  const [openGroups, setOpenGroups] = useState({});

  const toLocalISO = (v) => {
    if (!v) return "";
    const d = v instanceof Date ? v : new Date(v);
    if (isNaN(d.getTime())) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };

  const etaBounds = (currentEta, minIsToday = false) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let base = today;
    if (currentEta) {
      const c = new Date(currentEta);
      c.setHours(0, 0, 0, 0);
      if (!isNaN(c.getTime()) && c > today) base = c;
    }
    const max = new Date(base);
    max.setDate(max.getDate() + 30);
    return {
      min: toLocalISO(minIsToday ? today : base),
      max: toLocalISO(max),
    };
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, r] = await Promise.all([
        api.get("/api/eta-monitor/notifications", {
          params: { state: "pending" },
        }),
        api.get("/api/eta-monitor/notifications", {
          params: { state: "resolved" },
        }),
      ]);
      setPending(p.data.rows || []);
      setResolved(r.data.rows || []);
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statusOptions = useMemo(
    () =>
      [
        ...new Set(
          [...pending, ...resolved].map((r) => r.status).filter(Boolean),
        ),
      ].sort(),
    [pending, resolved],
  );

  const matches = useCallback(
    (r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return [
        r.rgl_booking_number,
        r.booking_ref,
        r.item_ref,
        r.receiver_name,
      ].some((v) => (v ?? "").toString().toLowerCase().includes(q));
    },
    [search, statusFilter],
  );

  const filteredPending = useMemo(
    () => pending.filter(matches),
    [pending, matches],
  );
  const filteredResolved = useMemo(
    () => resolved.filter(matches),
    [resolved, matches],
  );
  const filtersActive = !!(search.trim() || statusFilter);

  const act = (row, kind) => {
    const def =
      kind === "grace" && row.grace_days > 0
        ? toLocalISO(addDays(row.eta, row.grace_days))
        : "";
    setNewEta(def);
    setConfirm({ row, kind, defaultEta: def });
  };

  const handleConfirm = async () => {
    const { row, kind, defaultEta } = confirm;
    setBusyId(row.id);
    try {
      const body =
        kind === "grace" && newEta && newEta !== defaultEta
          ? { eta: newEta }
          : {};
      const { data } = await api.post(
        `/api/eta-monitor/notifications/${row.id}/${kind === "grace" ? "grace" : "delay"}`,
        body,
      );
      toast.success(data.message);
    } catch (e) {
      toast.error(e.response?.data?.message || "Action failed");
    } finally {
      setBusyId(null);
      setConfirm(null);
      load();
    }
  };

  const statusChip = (status) => {
    const { bg, text } = getStatusColors(status);
    return (
      <Chip
        label={status}
        size="small"
        sx={{ bgcolor: bg, color: text, fontWeight: 600, border: "none" }}
      />
    );
  };

  const renderPending = (r, nested = false) => {
    const previewEta = r.grace_days > 0 ? addDays(r.eta, r.grace_days) : null;
    const limitReached = (r.grace_used ?? 0) >= MAX_GRACE;

    return (
      <Paper
        key={r.id}
        elevation={0}
        sx={{
          ...cardSx(ORANGE),
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(0,1.6fr) minmax(0,1fr) auto",
          },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
          >
            <Typography fontWeight={700}>
              {r.rgl_booking_number || "-"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {r.booking_ref}
            </Typography>
            {statusChip(r.status)}
          </Stack>
          <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 500 }}>
            {r.receiver_name || "-"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Stuck in <b>{r.status}</b> for{" "}
            <b>
              {r.idle_days} {r.idle_days === 1 ? "day" : "days"}
            </b>
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 0.25, wordBreak: "break-all" }}
          >
            {r.item_ref}
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "row", md: "column" }}
          spacing={{ xs: 4, md: 1.5 }}
        >
          <Box>
            <Label>ETA</Label>
            <Typography variant="body2" fontWeight={600}>
              {formatDate(r.eta)}
              {previewEta && (
                <Box
                  component="span"
                  sx={{
                    color: (t) =>
                      t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                  }}
                >
                  {" → "}
                  {formatDate(previewEta)}
                </Box>
              )}
            </Typography>
          </Box>
          <Box>
            <Label>Grace used</Label>
            <Box sx={{ mt: 0.5 }}>
              <GracePips used={r.grace_used ?? 0} />
            </Box>
          </Box>
        </Stack>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{ width: { xs: "100%", md: "auto" } }}
        >
          {limitReached ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ maxWidth: 240 }}
            >
              Grace limit reached. Will be marked Delayed automatically.
            </Typography>
          ) : (
            <>
              <Button
                variant="contained"
                disableElevation
                disabled={busyId === r.id || !(r.grace_days > 0)}
                onClick={() => act(r, "grace")}
                sx={{
                  bgcolor: TEAL,
                  "&:hover": { bgcolor: "#155f55" },
                  whiteSpace: "nowrap",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                }}
              >
                {r.grace_days > 0
                  ? `Add ${r.grace_days} grace day${r.grace_days > 1 ? "s" : ""}`
                  : "No grace days set"}
              </Button>
              <Button
                variant="outlined"
                color="error"
                disabled={busyId === r.id}
                onClick={() => act(r, "delay")}
                sx={{
                  whiteSpace: "nowrap",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                }}
              >
                Mark as Delayed
              </Button>
            </>
          )}
        </Stack>
      </Paper>
    );
  };

  const renderResolved = (r, nested = false) => {
    const o = OUTCOME[r.state] || {
      label: () => r.state,
      color: "#616161",
      bg: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#f0f0f0"),
    };

    return (
      <Paper
        key={r.id}
        elevation={0}
        sx={{
          ...cardSx(o.color),
          gridTemplateColumns: {
            xs: "1fr",
            md: "minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr)",
          },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
          >
            {nested ? (
              <Typography fontWeight={700} sx={{ wordBreak: "break-all" }}>
                {r.item_ref || "-"}
              </Typography>
            ) : (
              <>
                <Typography fontWeight={700}>
                  {r.rgl_booking_number || "-"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {r.booking_ref}
                </Typography>
              </>
            )}
            {statusChip(r.status)}
          </Stack>
          {!nested && (
            <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 500 }}>
              {r.receiver_name || "-"}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Was stuck for{" "}
            <b>
              {r.idle_days} {r.idle_days === 1 ? "day" : "days"}
            </b>
          </Typography>
          {!nested && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mt: 0.25, wordBreak: "break-all" }}
            >
              {r.item_ref}
            </Typography>
          )}
        </Box>

        {/* ETA + outcome */}
        <Stack
          direction={{ xs: "row", md: "column" }}
          spacing={{ xs: 4, md: 1.5 }}
          alignItems={{ xs: "flex-start" }}
        >
          <Box>
            <Label>ETA</Label>
            <Typography variant="body2" fontWeight={600}>
              {formatDate(r.eta)}
            </Typography>
          </Box>
          <Box>
            <Label>Outcome</Label>
            <Chip
              label={o.label(r)}
              size="small"
              sx={{
                mt: 0.5,
                bgcolor: o.bg,
                color: o.color,
                fontWeight: 600,
                border: "none",
              }}
            />
          </Box>
        </Stack>

        {/* Resolved info */}
        <Box sx={{ minWidth: 0 }}>
          <Label>Resolved</Label>
          <Typography variant="body2" fontWeight={600}>
            {formatDateTime(r.resolved_at)}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", wordBreak: "break-all" }}
          >
            {r.resolved_by ||
              (r.state === "auto_delayed" || r.state === "superseded"
                ? "system"
                : "-")}
          </Typography>
        </Box>
      </Paper>
    );
  };

  const list = tab === "pending" ? filteredPending : filteredResolved;

  const groups = useMemo(() => {
    const map = new Map();
    list.forEach((r) => {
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
  }, [list]);

  useEffect(() => {
    setPage(0);
  }, [tab, search, statusFilter, rowsPerPage]);

  useEffect(() => {
    if (page > 0 && page * rowsPerPage >= groups.length) {
      setPage(Math.max(0, Math.ceil(groups.length / rowsPerPage) - 1));
    }
  }, [groups.length, page, rowsPerPage]);

  const paged = useMemo(
    () => groups.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [groups, page, rowsPerPage],
  );

  const renderGroup = (g) => {
    const isOpen = !!openGroups[g.key];
    const isPending = tab === "pending";
    const n = g.items.length;
    const maxIdle = Math.max(...g.items.map((i) => Number(i.idle_days) || 0));

    return (
      <Box key={g.key} sx={{ mb: 1.5 }}>
        <Paper
          elevation={0}
          onClick={() => setOpenGroups((p) => ({ ...p, [g.key]: !p[g.key] }))}
          sx={{
            p: { xs: 1.5, sm: 2 },
            border: "1px solid",
            borderColor: isOpen ? TEAL : "divider",
            borderLeft: `4px solid ${TEAL}`,
            borderRadius: 2.5,
            bgcolor: isOpen
              ? (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#d9eeec")
              : "background.paper",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            transition: "box-shadow .2s",
            "&:hover": { boxShadow: "0 4px 14px rgba(0,0,0,0.08)" },
          }}
        >
          <IconButton size="small" sx={{ color: ORANGE }}>
            <ExpandMoreIcon
              sx={{
                transform: isOpen ? "none" : "rotate(-90deg)",
                transition: "transform .2s",
              }}
            />
          </IconButton>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              flexWrap="wrap"
              useFlexGap
            >
              <Typography
                fontWeight={700}
                sx={{
                  color: (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL),
                }}
              >
                {g.formNo || "-"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {g.bookingRef}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 500 }}>
              {g.receiver || "-"}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {isPending && (
              <Typography variant="caption" color="text.secondary">
                Longest idle: <b>{maxIdle}d</b>
              </Typography>
            )}
            <Chip
              label={`${n} item${n > 1 ? "s" : ""}`}
              size="small"
              sx={{
                bgcolor: isPending
                  ? ORANGE
                  : (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0"),
                color: isPending ? "#fff" : "text.secondary",
                fontWeight: 700,
              }}
            />
          </Stack>
        </Paper>

        <Collapse in={isOpen} timeout="auto" unmountOnExit>
          <Box
            sx={{
              mt: 1,
              ml: { xs: 1, sm: 3 },
              p: { xs: 1.5, sm: 2 },
              pb: 0.5,
              borderLeft: `4px solid ${ORANGE}`,
              bgcolor: (t) =>
                t.palette.mode === "dark" ? "#523e35" : "#fff8f1",
              borderRadius: 2,
            }}
          >
            <Typography
              variant="caption"
              sx={{
                display: "block",
                mb: 1,
                fontWeight: 700,
                color: (t) =>
                  t.palette.mode === "dark" ? "#ebbc8e" : "#8a4b0f",
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              Items in this order ({n})
            </Typography>
            {g.items.map((r) =>
              isPending ? renderPending(r, true) : renderResolved(r, true),
            )}
          </Box>
        </Collapse>
      </Box>
    );
  };
  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="h4" fontWeight="bold" color={ORANGE}>
          Admin Notifications
        </Typography>
        <Button
          size="small"
          startIcon={<InfoOutlinedIcon />}
          endIcon={
            <ExpandMoreIcon
              sx={{
                transform: showInfo ? "rotate(180deg)" : "none",
                transition: "transform .2s",
              }}
            />
          }
          onClick={() => setShowInfo((s) => !s)}
          sx={{
            textTransform: "none",
            color: (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL),
            fontWeight: 600,
          }}
        >
          How it works
        </Button>
      </Stack>

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 2, maxWidth: 760 }}
      >
        Orders whose status has not changed for too long. Add grace days or mark
        the order as Delayed.
      </Typography>

      <Collapse in={showInfo}>
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
            bgcolor: "background.paper",
          }}
        >
          <Box
            component="ol"
            sx={{
              m: 0,
              pl: 2.5,
              fontSize: 14,
              lineHeight: 1.8,
              color: "text.secondary",
            }}
          >
            <li>
              Daily automation checks every open order. Idle time = days since
              the status changed, or since the last grace was added.
            </li>
            <li>
              When idle time reaches half of the time between the status date
              (or last grace date) and the ETA, and grace used is under{" "}
              {MAX_GRACE}, admin is notified.
            </li>
            <li>
              <b>Add grace days</b> moves the ETA forward by the status's Grace
              Days and restarts the idle clock. <b>Mark as Delayed</b> keeps the
              ETA unchanged.
            </li>
            <li>
              After {MAX_GRACE} grace extensions, the next idle period marks the
              order as Delayed automatically.
            </li>
            <li>
              Any status change resets grace used to 0 and clears the Delayed
              flag.
            </li>
          </Box>
        </Paper>
      </Collapse>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          size="small"
          label="Search"
          placeholder="Form no, booking ref, item ref, receiver"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flex: 1, maxWidth: { sm: 420 } }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel>Status</InputLabel>
          <Select
            label="Status"
            value={statusOptions.includes(statusFilter) ? statusFilter : ""}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="">All</MenuItem>
            {statusOptions.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {filtersActive && (
          <Button
            onClick={() => {
              setSearch("");
              setStatusFilter("");
            }}
            sx={{
              textTransform: "none",
              fontWeight: 600,
              alignSelf: { sm: "center" },
            }}
          >
            Clear
          </Button>
        )}
      </Stack>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{
          mb: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
          "& .MuiTab-root": { textTransform: "none", fontWeight: 600 },
          "& .Mui-selected": { color: `${ORANGE} !important` },
          "& .MuiTabs-indicator": { bgcolor: ORANGE },
        }}
      >
        <Tab
          value="pending"
          label={
            <Stack direction="row" spacing={1} alignItems="center">
              <span>Pending</span>
              {!loading && (
                <Chip
                  label={filteredPending.length}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    bgcolor: filteredPending.length
                      ? ORANGE
                      : (t) =>
                          t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0",
                    color: filteredPending.length ? "#fff" : "text.secondary",
                  }}
                />
              )}
            </Stack>
          }
        />
        <Tab
          value="resolved"
          label={
            <Stack direction="row" spacing={1} alignItems="center">
              <span>Resolved</span>
              {!loading && (
                <Chip
                  label={filteredResolved.length}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0",
                    color: "text.secondary",
                  }}
                />
              )}
            </Stack>
          }
        />
      </Tabs>

      {loading ? (
        <Box sx={{ py: 8, textAlign: "center" }}>
          <CircularProgress
            size={28}
            sx={{
              color: (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL),
            }}
          />
        </Box>
      ) : list.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            textAlign: "center",
            border: "1px dashed",
            borderColor: "divider",
            borderRadius: 2.5,
            color: "text.secondary",
          }}
        >
          {filtersActive
            ? "No notifications match your search or filter."
            : tab === "pending"
              ? "No orders need attention right now."
              : "No resolved notifications yet."}
        </Paper>
      ) : (
        <>
          {paged.map((g) => renderGroup(g))}

          <TablePagination
            component="div"
            count={groups.length}
            labelRowsPerPage="Orders per page"
            page={page}
            onPageChange={(_, p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) =>
              setRowsPerPage(parseInt(e.target.value, 10))
            }
            rowsPerPageOptions={[10, 25, 50]}
            sx={{ borderTop: "1px solid", borderColor: "divider" }}
          />
        </>
      )}

      <Dialog
        open={!!confirm}
        onClose={() => busyId == null && setConfirm(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        {confirm &&
          (() => {
            const { row, kind, defaultEta } = confirm;
            const isGrace = kind === "grace";
            const accent = isGrace ? TEAL : "#c62828";

            return (
              <>
                <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
                  {isGrace ? "Add grace days?" : "Mark as Delayed?"}
                </DialogTitle>

                <DialogContent>
                  <Box
                    sx={{
                      p: 1.5,
                      mb: 2,
                      borderRadius: 2,
                      bgcolor: "action.hover",
                      borderLeft: `4px solid ${accent}`,
                    }}
                  >
                    <Typography variant="body2" fontWeight={700}>
                      {row.rgl_booking_number || "-"} · {row.booking_ref}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {row.receiver_name || "-"}
                    </Typography>
                    <Box sx={{ mt: 0.75 }}>{statusChip(row.status)}</Box>
                  </Box>

                  {isGrace ? (
                    <>
                      <Typography variant="body2" sx={{ mb: 1.5 }}>
                        {row.grace_days > 0 ? (
                          <>
                            Grace days: <b>{row.grace_days}</b>. Change the new
                            ETA to override them.
                          </>
                        ) : (
                          "No grace days configured. Pick a new ETA."
                        )}
                      </Typography>
                      <Stack direction="row" spacing={2} alignItems="center">
                        <Box>
                          <Label>Current ETA</Label>
                          <Typography variant="body2" fontWeight={600}>
                            {formatDate(row.eta)}
                          </Typography>
                        </Box>
                        <Typography
                          variant="body2"
                          sx={{
                            color: (t) =>
                              t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                          }}
                        >
                          →
                        </Typography>
                        <TextField
                          size="small"
                          type="date"
                          label="New ETA"
                          value={newEta}
                          onChange={(e) => setNewEta(e.target.value)}
                          InputLabelProps={{ shrink: true }}
                          inputProps={etaBounds(row.eta)}
                        />
                      </Stack>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 1.5 }}
                      >
                        {newEta && newEta !== defaultEta
                          ? "This exact date will be used. No grace days are added."
                          : `Grace used: ${(row.grace_used ?? 0) + 1} of ${MAX_GRACE} after this.`}
                      </Typography>
                    </>
                  ) : (
                    <Typography variant="body2">
                      The order will be flagged as Delayed. The ETA stays{" "}
                      <b>{formatDate(row.eta)}</b>.
                    </Typography>
                  )}
                </DialogContent>

                <DialogActions sx={{ px: 3, pb: 2 }}>
                  <Button
                    onClick={() => setConfirm(null)}
                    disabled={busyId != null}
                    sx={{ textTransform: "none", fontWeight: 600 }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    disableElevation
                    onClick={handleConfirm}
                    disabled={busyId != null || (isGrace && !newEta)}
                    sx={{
                      bgcolor: accent,
                      "&:hover": { bgcolor: isGrace ? "#155f55" : "#a52121" },
                      textTransform: "none",
                      fontWeight: 600,
                      borderRadius: 2,
                      minWidth: 120,
                    }}
                  >
                    {busyId != null ? (
                      <CircularProgress size={18} sx={{ color: "#fff" }} />
                    ) : isGrace ? (
                      newEta !== defaultEta ? (
                        "Save ETA"
                      ) : (
                        "Add grace days"
                      )
                    ) : (
                      "Mark as Delayed"
                    )}
                  </Button>
                </DialogActions>
              </>
            );
          })()}
      </Dialog>
    </Box>
  );
}
