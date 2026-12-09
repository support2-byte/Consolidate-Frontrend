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
  Collapse,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { toast } from "react-toastify";
import { api } from "../api";
import { getStatusColors } from "../Utlis/statusColorsTheme";

const TEAL = "#1a7a6e";
const ORANGE = "#f58220";
const MAX_GRACE = 2;
const FINAL = ["Shipment Delivered", "Rejected", "Cancelled"];
const CONSIGNMENT_FINAL = ["Delivered", "Cancelled"];
const head = { color: "white", fontWeight: 600 };

const tealText = (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL);
const subHead = {
  fontSize: 11,
  fontWeight: 700,
  color: (t) => (t.palette.mode === "dark" ? "#ebbc8e" : "#8a4b0f"),
  textTransform: "uppercase",
  letterSpacing: 0.5,
  py: 0.75,
};

const subHeadCell = {
  ...subHead,
  bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#ffe9d2"),
};

const NEEDS_ATTENTION = {
  value: "needs_attention",
  label: "Needs Attention",
  bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
  text: (t) => (t.palette.mode === "dark" ? "#ebaf8e" : "#e65100"),
  desc: {
    items:
      "Item has stayed in one status for too long. Update the ETA or mark it as Delayed.",
    consignments:
      "At least one item in this consignment has stayed in one status for too long.",
  },
};

const ETA_REACHED = {
  value: "eta_reached",
  label: "ETA Reached",
  bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
  text: (t) => (t.palette.mode === "dark" ? "#c88eeb" : "#6a1b9a"),
  desc: {
    items:
      "Today is on or after the ETA and the item still needs attention or is Delayed.",
    consignments:
      "Today is on or after the ETA of at least one item that still needs attention or is Delayed.",
  },
};

const DELAYED = {
  label: "Delayed",
  bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
  text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
};

const FLAG_INFO = [NEEDS_ATTENTION, ETA_REACHED];

const HELP = {
  inStatus: "Days since the item's status last changed.",
  grace:
    "Grace extensions used for the current status, out of 2. Resets to 0 when the status changes.",
  flag: (
    <Box sx={{ lineHeight: 1.7 }}>
      <div>
        <b>Needs Attention:</b> the item has stayed in one status past the
        midpoint between its status date and its ETA.
      </div>
      <div>
        <b>ETA Reached:</b> today is on or after the ETA and the item still
        needs attention or is Delayed.
      </div>
    </Box>
  ),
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
  eta_updated: {
    label: "ETA updated",
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  delayed: { label: "Marked Delayed", ...DELAYED },
  auto_delayed: { label: "Auto-delayed", ...DELAYED },
};

const formatDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "-";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

const toLocalISO = (v) => {
  if (!v) return "";
  const d = v instanceof Date ? v : new Date(v);
  if (isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const addDays = (v, days) => {
  if (!v) return null;
  const d = new Date(v);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
};

const etaBounds = (currentEta) => {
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
  return { min: toLocalISO(base), max: toLocalISO(max) };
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

const chip = (label, bg, text) => (
  <Chip
    label={label}
    size="small"
    sx={{ bgcolor: bg, color: text, fontWeight: 600, border: "none" }}
  />
);

const statusChip = (status) => {
  const { bg, text } = getStatusColors(status);
  return chip(status, bg, text);
};

const flagChips = (r) => {
  const out = [];
  if (r.needs_attention)
    out.push(
      <Fragment key="na">
        {chip(NEEDS_ATTENTION.label, NEEDS_ATTENTION.bg, NEEDS_ATTENTION.text)}
      </Fragment>,
    );
  if (r.eta_reached)
    out.push(
      <Fragment key="er">
        {chip(ETA_REACHED.label, ETA_REACHED.bg, ETA_REACHED.text)}
      </Fragment>,
    );
  if (!out.length) return <Typography variant="body2">-</Typography>;
  return (
    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
      {out}
    </Stack>
  );
};

const statusCell = (r) => (
  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
    {statusChip(r.status)}
    {r.is_delayed && chip(DELAYED.label, DELAYED.bg, DELAYED.text)}
  </Stack>
);

const actionBtn = {
  textTransform: "none",
  fontWeight: 600,
  whiteSpace: "nowrap",
};

const CopyText = ({ value, bold = false, color }) => {
  if (!value) return <span>-</span>;
  const copy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(value));
      toast.success("Copied");
    } catch {
      toast.error("Copy failed");
    }
  };
  return (
    <Box
      component="span"
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
    >
      <Box
        component="span"
        onClick={(e) => e.stopPropagation()}
        sx={{
          userSelect: "text",
          cursor: "text",
          fontWeight: bold ? 600 : 400,
          color,
        }}
      >
        {value}
      </Box>
      <Tooltip title="Copy">
        <IconButton
          size="small"
          onClick={copy}
          sx={{ p: 0.25, opacity: 0.6, "&:hover": { opacity: 1 } }}
        >
          <ContentCopyIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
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
  const [showInfo, setShowInfo] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [newEta, setNewEta] = useState("");
  const [cid, setCid] = useState("");
  const [busy, setBusy] = useState(false);

  const scopeKey = tab === 1 ? "consignments" : "items";

  const groups = useMemo(() => {
    if (tab !== 0) return [];
    const map = new Map();
    rows.forEach((r) => {
      const key = `${r.rgl_booking_number || ""}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          formNo: r.rgl_booking_number,
          receiver: r.receiver_name,
          items: [],
        });
      }
      map.get(key).items.push(r);
    });
    return [...map.values()];
  }, [rows, tab]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const url =
        tab === 0
          ? "/api/eta-monitor/items"
          : tab === 1
            ? "/api/eta-monitor/consignments"
            : "/api/eta-monitor/log";
      const { data } = await api.get(url, {
        params: {
          page: page + 1,
          limit: rowsPerPage,
          search,
          status: statusFilter,
          ...(tab < 2 && flagFilter ? { flag: flagFilter } : {}),
          ...(tab < 2 && etaFrom ? { eta_from: etaFrom } : {}),
          ...(tab < 2 && etaTo ? { eta_to: etaTo } : {}),
        },
      });
      setRows(data.rows || []);
      setTotal(data.total || 0);
      if (tab < 2) setCounts(data.counts || {});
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
      const { data } = await api.get(
        tab === 1
          ? "/api/eta-monitor/consignment-statuses"
          : "/api/eta-monitor/statuses",
      );
      setStatusOptions(data.statuses || []);
    } catch {}
  }, [tab]);

  useEffect(() => {
    loadStatusOptions();
  }, [loadStatusOptions]);

  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [load]);

  const changeTab = (_, v) => {
    setRows([]);
    setLoading(true);
    setTab(v);
    setPage(0);
    setStatusFilter("");
    setFlagFilter("");
    setOpenGroups({});
  };

  const runNow = async () => {
    setRunning(true);
    try {
      const { data } = await api.post("/api/eta-monitor/run");
      const s = data.summary;
      toast.success(
        `Check complete: ${s.notified} flagged, ${s.statusChanges} status resets.`,
      );
      load();
      loadStatusOptions();
    } catch (e) {
      toast.error(e.response?.data?.message || "Check failed");
    } finally {
      setRunning(false);
    }
  };

  const openDialog = (scope, kind, row) => {
    let defaultEta = "";
    if (scope === "item" && kind === "eta" && row.grace_days > 0) {
      const { min, max } = etaBounds(row.eta);
      const suggested = toLocalISO(addDays(min, row.grace_days));
      defaultEta = suggested > max ? max : suggested;
    }
    const containers = scope === "item" ? row.containers || [] : [];
    setNewEta(defaultEta);
    setCid(containers.length === 1 ? String(containers[0].cid) : "");
    setDialog({ scope, kind, row });
  };

  const handleConfirm = async () => {
    const { scope, kind, row } = dialog;
    setBusy(true);
    try {
      let res;
      if (scope === "item") {
        const base = `/api/eta-monitor/items/${row.order_item_id}`;
        if (kind === "delay") {
          res = await api.post(`${base}/delay`);
        } else {
          res = await api.put(`${base}/eta`, {
            eta: newEta,
            ...(cid ? { cid: Number(cid) } : {}),
          });
        }
      } else {
        const base = `/api/eta-monitor/consignments/${row.id}`;
        res =
          kind === "delay"
            ? await api.post(`${base}/delay`)
            : await api.put(`${base}/eta`, { eta: newEta });
      }
      toast.success(res.data?.message || "Done");
      setDialog(null);
    } catch (e) {
      toast.error(
        e.response?.data?.message || e.response?.data?.error || "Action failed",
      );
    } finally {
      setBusy(false);
      load();
    }
  };

  const renderItemActions = (r) => {
    if (FINAL.includes(r.status))
      return <Typography variant="body2">-</Typography>;
    const limitReached = (r.grace_used ?? 0) >= MAX_GRACE;
    return (
      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
        <Button
          size="small"
          variant="outlined"
          onClick={() => openDialog("item", "eta", r)}
          sx={{
            ...actionBtn,
            borderColor: TEAL,
            color: tealText,
          }}
        >
          Update ETA
        </Button>
        {r.needs_attention && (
          <Button
            size="small"
            variant="outlined"
            color="error"
            onClick={() => openDialog("item", "delay", r)}
            sx={actionBtn}
          >
            Mark Delayed
          </Button>
        )}
        {r.needs_attention && limitReached && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ alignSelf: "center" }}
          >
            Grace limit reached
          </Typography>
        )}
      </Stack>
    );
  };

  const renderConsignmentActions = (r) => {
    if (CONSIGNMENT_FINAL.includes(r.status))
      return <Typography variant="body2">-</Typography>;
    return (
      <Stack
        direction="row"
        spacing={0.75}
        flexWrap="wrap"
        useFlexGap
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          size="small"
          variant="outlined"
          onClick={() => openDialog("consignment", "eta", r)}
          sx={{ ...actionBtn, borderColor: TEAL, color: tealText }}
        >
          Update ETA
        </Button>
        {r.needs_attention && (
          <Button
            size="small"
            variant="outlined"
            color="error"
            onClick={() => openDialog("consignment", "delay", r)}
            sx={actionBtn}
          >
            Mark Delayed
          </Button>
        )}
      </Stack>
    );
  };

  const renderItemGroup = (g) => {
    const isOpen = !!openGroups[g.key];
    const na = g.items.filter((i) => i.needs_attention).length;
    const er = g.items.filter((i) => i.eta_reached).length;

    return (
      <Fragment key={g.key}>
        <TableRow
          hover
          onClick={() => setOpenGroups((p) => ({ ...p, [g.key]: !p[g.key] }))}
          sx={{
            cursor: "pointer",
            bgcolor: isOpen
              ? (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#d9eeec")
              : undefined,
            "& > td": { borderBottom: isOpen ? "none" : undefined },
            "& > td:first-of-type": {
              borderLeft: `4px solid ${isOpen ? TEAL : "transparent"}`,
            },
          }}
        >
          <TableCell sx={{ width: 40, px: 1 }}>
            <IconButton size="small" sx={{ color: ORANGE }}>
              {isOpen ? <KeyboardArrowDownIcon /> : <KeyboardArrowRightIcon />}
            </IconButton>
          </TableCell>
          <TableCell>
            <CopyText value={g.formNo} bold color={tealText} />
          </TableCell>
          <TableCell>
            <Typography variant="body2" fontWeight={500}>
              {g.receiver || "-"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {g.items.length} item{g.items.length > 1 ? "s" : ""}
            </Typography>
          </TableCell>
          <TableCell colSpan={4} />
          <TableCell>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {na > 0 &&
                chip(
                  `${na} ${NEEDS_ATTENTION.label}`,
                  NEEDS_ATTENTION.bg,
                  NEEDS_ATTENTION.text,
                )}
              {er > 0 &&
                chip(
                  `${er} ${ETA_REACHED.label}`,
                  ETA_REACHED.bg,
                  ETA_REACHED.text,
                )}
            </Stack>
          </TableCell>
          <TableCell />
        </TableRow>

        {isOpen && (
          <>
            <TableRow
              sx={{
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#523e35" : "#ffe9d2",
              }}
            >
              <TableCell
                colSpan={2}
                sx={{ ...subHead, borderLeft: `4px solid ${ORANGE}` }}
              >
                Items in this order ({g.items.length})
              </TableCell>
              {[
                "Receiver",
                "Status",
                "In Status",
                "Grace",
                "ETA",
                "Flag",
                "Actions",
              ].map((h) => (
                <TableCell key={h} sx={subHead}>
                  {h}
                </TableCell>
              ))}
            </TableRow>

            {g.items.map((r, i) => {
              const last = i === g.items.length - 1;
              return (
                <TableRow
                  key={`${r.order_item_id}-${i}`}
                  hover
                  sx={{
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#3a3238" : "#fff8f1",
                    "&:hover": {
                      bgcolor: (t) =>
                        (t.palette.mode === "dark" ? "#4d3a2f" : "#fff0e0") +
                        " !important",
                    },
                    "& > td": {
                      borderBottom: last
                        ? `2px solid ${TEAL}`
                        : "1px dashed #f0d9c2",
                    },
                  }}
                >
                  <TableCell
                    colSpan={2}
                    sx={{
                      borderLeft: `4px solid ${ORANGE}`,
                      pl: 4,
                      color: "text.secondary",
                      fontSize: 12,
                    }}
                  >
                    ↳ Item {i + 1}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                    {r.receiver_name || "-"}
                  </TableCell>
                  <TableCell>{statusCell(r)}</TableCell>
                  <TableCell sx={{ fontSize: 13 }}>
                    {r.days_in_status}d
                  </TableCell>
                  <TableCell sx={{ fontSize: 13 }}>
                    {FINAL.includes(r.status)
                      ? "-"
                      : `${r.grace_used}/${MAX_GRACE}`}
                  </TableCell>
                  <TableCell sx={{ fontSize: 13 }}>
                    {formatDate(r.eta)}
                  </TableCell>
                  <TableCell>{flagChips(r)}</TableCell>
                  <TableCell>{renderItemActions(r)}</TableCell>
                </TableRow>
              );
            })}
          </>
        )}
      </Fragment>
    );
  };

  const renderConsignment = (r) => {
    const isOpen = !!openGroups[r.id];
    return (
      <Fragment key={r.id}>
        <TableRow
          hover
          onClick={() => setOpenGroups((p) => ({ ...p, [r.id]: !p[r.id] }))}
          sx={{
            cursor: "pointer",
            bgcolor: isOpen
              ? (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#d9eeec")
              : undefined,
            "& > td": { borderBottom: isOpen ? "none" : undefined },
            "& > td:first-of-type": {
              borderLeft: `4px solid ${isOpen ? TEAL : "transparent"}`,
            },
          }}
        >
          <TableCell sx={{ width: 40, px: 1 }}>
            <IconButton size="small" sx={{ color: ORANGE }}>
              {isOpen ? <KeyboardArrowDownIcon /> : <KeyboardArrowRightIcon />}
            </IconButton>
          </TableCell>
          <TableCell>
            <CopyText value={r.consignment_number} bold color={tealText} />
          </TableCell>
          <TableCell>{statusCell(r)}</TableCell>
          <TableCell>{formatDate(r.eta)}</TableCell>
          <TableCell>
            {r.total_items} item{r.total_items > 1 ? "s" : ""}
          </TableCell>
          <TableCell>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {r.needs_attention &&
                chip(
                  `${r.needs_attention_items} ${NEEDS_ATTENTION.label}`,
                  NEEDS_ATTENTION.bg,
                  NEEDS_ATTENTION.text,
                )}
              {r.eta_reached &&
                chip(
                  `${r.eta_reached_items} ${ETA_REACHED.label}`,
                  ETA_REACHED.bg,
                  ETA_REACHED.text,
                )}
              {!r.needs_attention && !r.eta_reached && (
                <Typography variant="body2">-</Typography>
              )}
            </Stack>
          </TableCell>
          <TableCell>{renderConsignmentActions(r)}</TableCell>
        </TableRow>

        {isOpen && (
          <TableRow>
            <TableCell
              colSpan={7}
              sx={{
                p: 0,
                borderLeft: `4px solid ${ORANGE}`,
                borderBottom: `2px solid ${TEAL}`,
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#3a3238" : "#fff8f1",
              }}
            >
              <Table size="small">
                <TableHead sx={{ bgcolor: "transparent" }}>
                  <TableRow sx={{ bgcolor: "transparent" }}>
                    {["Form Number", "Receiver", "Status", "ETA", "Flag"].map(
                      (h) => (
                        <TableCell key={h} sx={subHeadCell}>
                          {h}
                        </TableCell>
                      ),
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {r.items.map((it) => (
                    <TableRow key={it.order_item_id}>
                      <TableCell sx={{ fontSize: 13 }}>
                        <CopyText value={it.rgl_booking_number} />
                      </TableCell>
                      <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                        {it.receiver_name || "-"}
                      </TableCell>
                      <TableCell>{statusCell(it)}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>
                        {formatDate(it.eta)}
                      </TableCell>
                      <TableCell>{flagChips(it)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableCell>
          </TableRow>
        )}
      </Fragment>
    );
  };

  const renderDialog = () => {
    if (!dialog) return null;
    const { scope, kind, row } = dialog;
    const isDelay = kind === "delay";
    const accent = isDelay ? "#c62828" : TEAL;
    const containers = scope === "item" ? row.containers || [] : [];
    const needsCid =
      scope === "item" && kind === "eta" && containers.length > 1;
    const title = isDelay ? "Mark as Delayed?" : "Update ETA";
    const subject =
      scope === "item" ? row.rgl_booking_number : row.consignment_number;
    const confirmLabel = isDelay ? "Mark as Delayed" : "Update ETA";
    const disabled = busy || (!isDelay && !newEta) || (needsCid && !cid);

    return (
      <Dialog
        open
        onClose={() => !busy && setDialog(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>{title}</DialogTitle>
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
            <Typography
              variant="body2"
              fontWeight={700}
              sx={{ wordBreak: "break-all" }}
            >
              {subject || "-"}
            </Typography>
            {scope === "item" && (
              <Typography variant="body2" color="text.secondary">
                {row.receiver_name || "-"}
              </Typography>
            )}
            <Box sx={{ mt: 0.75 }}>{statusChip(row.status)}</Box>
          </Box>

          {isDelay ? (
            <Typography variant="body2">
              {scope === "item"
                ? "The item will be flagged as Delayed."
                : "The consignment will be flagged as Delayed."}{" "}
              The ETA stays <b>{formatDate(row.eta)}</b>.
            </Typography>
          ) : (
            <>
              {scope === "item" && row.grace_days > 0 && (
                <Typography variant="body2" sx={{ mb: 1.5 }}>
                  The date is pre-filled with the status's{" "}
                  <b>{row.grace_days}</b> grace day
                  {row.grace_days > 1 ? "s" : ""}. Change it if needed.
                </Typography>
              )}
              {scope === "consignment" && (
                <Typography variant="body2" sx={{ mb: 1.5 }}>
                  This updates the ETA of the consignment and its items. Items
                  that are Shipment Delivered or Ready for Delivery are not
                  changed.
                </Typography>
              )}
              {needsCid && (
                <FormControl size="small" fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Container</InputLabel>
                  <Select
                    label="Container"
                    value={cid}
                    onChange={(e) => setCid(e.target.value)}
                  >
                    {containers.map((c) => (
                      <MenuItem key={c.cid} value={String(c.cid)}>
                        {c.container_number || `Container ${c.cid}`}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              <Stack direction="row" spacing={2} alignItems="center">
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block" }}
                  >
                    Current ETA
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {formatDate(row.eta)}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ color: tealText }}>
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
                {scope === "item"
                  ? `The ETA can only move forward, up to 30 days. This counts as a grace (${Math.min((row.grace_used ?? 0) + 1, MAX_GRACE)} of ${MAX_GRACE} after this) and restarts the idle clock.`
                  : "The ETA can only move forward, up to 30 days. This counts as one grace for each item and restarts their idle clock."}
              </Typography>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setDialog(null)}
            disabled={busy}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            disableElevation
            onClick={handleConfirm}
            disabled={disabled}
            sx={{
              bgcolor: accent,
              "&:hover": { bgcolor: isDelay ? "#a52121" : "#155f55" },
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 2,
              minWidth: 120,
            }}
          >
            {busy ? (
              <CircularProgress size={18} sx={{ color: "#fff" }} />
            ) : (
              confirmLabel
            )}
          </Button>
        </DialogActions>
      </Dialog>
    );
  };

  const colSpan = tab === 1 ? 7 : 9;

  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="h4" fontWeight="bold" color={ORANGE}>
          ETA Monitoring
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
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
            sx={{ textTransform: "none", color: tealText, fontWeight: 600 }}
          >
            How it works
          </Button>
          <Button
            variant="outlined"
            onClick={runNow}
            disabled={running}
            sx={{ borderColor: TEAL, color: tealText }}
          >
            {running ? <CircularProgress size={18} /> : "Run check now"}
          </Button>
        </Stack>
      </Stack>

      <Collapse in={showInfo}>
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            border: (t) => `1px solid ${t.palette.divider}`,
            borderRadius: 2,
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
              A daily check looks at every open item. Idle time is the number of
              days since the status changed, or since the last grace or ETA
              update.
            </li>
            <li>
              When idle time reaches half of the time between that date and the
              ETA, the item is flagged <b>Needs Attention</b> and an email goes
              to admins.
            </li>
            <li>
              <b>Update ETA</b> sets a new date up to 30 days ahead, pre-filled
              with the status's Grace Days. <b>Mark as Delayed</b> keeps the ETA
              unchanged.
            </li>
            <li>
              Every ETA change counts as one grace and restarts the idle clock.
              The counter stops at {MAX_GRACE}. Items are never marked Delayed
              automatically.
            </li>
            <li>
              A consignment is flagged when any of its items is flagged.
              Updating a consignment's ETA updates all its items.
            </li>
            <li>
              Any status change resets grace used to 0 and clears the Delayed
              mark.
            </li>
          </Box>
        </Paper>
      </Collapse>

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
            label={
              tab === 1
                ? "Search consignment no, form no, receiver"
                : tab === 2
                  ? "Search form no, consignment no, item ref"
                  : "Search form no, receiver"
            }
            sx={{ width: { xs: "100%", sm: 360 } }}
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
          {tab < 2 && (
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
                  sx={{ color: tealText }}
                >
                  Clear dates
                </Button>
              )}
            </>
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Items are flagged Needs Attention when they stay in one status past
          the midpoint between the status date and the ETA.
        </Typography>
      </Paper>

      {tab < 2 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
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
                  {f.desc[scopeKey]}
                </Typography>
              </Paper>
            );
          })}
        </Box>
      )}

      <Tabs value={tab} onChange={changeTab} sx={{ mb: 2 }}>
        <Tab label="Item Wise" />
        <Tab label="Consignment Wise" />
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
                {tab === 0 && (
                  <>
                    <TableCell sx={{ ...head, width: 40, px: 1 }} />
                    <TableCell sx={{ ...head, py: 1.5 }}>Form Number</TableCell>
                    <TableCell sx={head}>Receiver</TableCell>
                    <TableCell sx={head}>Status</TableCell>
                    <HeadCell label="In Status" help={HELP.inStatus} />
                    <HeadCell label="Grace Used" help={HELP.grace} />
                    <TableCell sx={head}>ETA</TableCell>
                    <HeadCell label="Flag" help={HELP.flag} />
                    <TableCell sx={head}>Actions</TableCell>
                  </>
                )}
                {tab === 1 && (
                  <>
                    <TableCell sx={{ ...head, width: 40, px: 1 }} />
                    <TableCell sx={{ ...head, py: 1.5 }}>Consignment</TableCell>
                    <TableCell sx={head}>Status</TableCell>
                    <TableCell sx={head}>ETA</TableCell>
                    <TableCell sx={head}>Items</TableCell>
                    <HeadCell label="Flag" help={HELP.flag} />
                    <TableCell sx={head}>Actions</TableCell>
                  </>
                )}
                {tab === 2 && (
                  <>
                    <TableCell sx={{ ...head, py: 1.5 }}>Form Number</TableCell>
                    <TableCell sx={head}>Consignment</TableCell>
                    <TableCell sx={head}>Item Ref</TableCell>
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
                  <TableCell colSpan={colSpan} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} sx={{ color: tealText }} />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={colSpan}
                    align="center"
                    sx={{ py: 6, color: "text.disabled" }}
                  >
                    {tab === 2
                      ? "Nothing logged yet."
                      : "No items are being monitored yet. Click Run check now."}
                  </TableCell>
                </TableRow>
              ) : tab === 0 ? (
                groups.map(renderItemGroup)
              ) : tab === 1 ? (
                rows.map(renderConsignment)
              ) : (
                rows.map((r) => {
                  const a = ACTIONS[r.action] || {
                    label: r.action,
                    bg: (t) =>
                      t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
                    text: "text.secondary",
                  };
                  return (
                    <TableRow key={r.id} hover>
                      <TableCell>
                        <CopyText value={r.rgl_booking_number} />
                      </TableCell>
                      <TableCell>
                        <CopyText value={r.consignment_number} />
                      </TableCell>
                      <TableCell sx={{ wordBreak: "break-all" }}>
                        {r.item_ref || "-"}
                      </TableCell>
                      <TableCell>
                        {r.status ? statusChip(r.status) : "-"}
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

      {renderDialog()}
    </Box>
  );
}
