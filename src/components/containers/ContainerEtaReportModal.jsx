import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import EastIcon from "@mui/icons-material/East";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RefreshIcon from "@mui/icons-material/Refresh";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { downloadWorkbook } from "../../utils/reports/exportWorkbook";
import {
  downloadBlob,
  fileNameFromResponse,
} from "../../utils/reports/downloadBlob";
import ReportDownloadMenu from "../common/ReportDownloadMenu";

const TEAL = "#0d6c6a";
const GREY = "#757575";
const LINE = "var(--rg-grey200)";
const PALETTE = [
  "#0d6c6a",
  "#1976d2",
  "#f58220",
  "#7b1fa2",
  "#2e7d32",
  "#c62828",
  "#00838f",
  "#6d4c41",
];

const today = () => dayjs().startOf("day");
const fmtDate = (v) => (v ? dayjs(v).format("DD MMM YYYY") : "No ETA");

const etaNote = (eta) => {
  if (!eta) return null;
  const d = dayjs(eta).startOf("day").diff(today(), "day");
  if (d === 0) return { text: "Today", color: "#ed6c02" };
  if (d > 0) return { text: `in ${d} day${d > 1 ? "s" : ""}`, color: GREY };
  return { text: `${-d} day${d < -1 ? "s" : ""} past`, color: "#c62828" };
};

const inRange = (d, from, to) =>
  !!d && (!from || d >= from) && (!to || d <= to);

const trimToRange = (r, from, to) => {
  if (!from && !to) return r;
  const routes = r.routes.filter((x) => inRange(x.assignedOn, from, to));
  if (!routes.length) return null;
  if (routes.length === r.routes.length) return r;
  return {
    ...r,
    routes,
    boxes: routes.reduce((a, x) => a + x.boxes, 0),
    orders: new Set(routes.flatMap((x) => x.orderIds)).size,
  };
};

const routeKey = (r) =>
  `${r.pol}||${r.pod}||${r.consignment || ""}||${r.assignedOn || ""}`;
const pairKey = (pol, pod) => `${pol}||${pod}`;

const SummaryCard = ({ color, label, count, from, to, selected, onClick }) => (
  <Box
    onClick={onClick}
    role="button"
    tabIndex={0}
    onKeyDown={(e) => e.key === "Enter" && onClick()}
    sx={{
      cursor: "pointer",
      p: 1.75,
      borderRadius: 2.5,
      bgcolor: `${color}14`,
      border: `2px solid ${selected ? color : "transparent"}`,
      transition: "border-color .15s",
      "&:hover": { borderColor: `${color}88` },
    }}
  >
    <Typography sx={{ fontWeight: 800, fontSize: 28, lineHeight: 1, color }}>
      {count}
    </Typography>
    <Typography sx={{ fontWeight: 700, fontSize: 13, mt: 0.5 }}>
      {label}
    </Typography>
    <Typography variant="caption" sx={{ color: GREY }}>
      {from
        ? from === to
          ? fmtDate(from)
          : `${fmtDate(from)} to ${fmtDate(to)}`
        : "No ETA set"}
    </Typography>
  </Box>
);

const HEAD_SX = {
  fontWeight: 700,
  bgcolor: TEAL,
  color: "#fff",
  whiteSpace: "nowrap",
};

export default function ContainerEtaReportModal({ open, onClose }) {
  const [data, setData] = useState({
    rows: [],
    statusOrder: [],
    generatedAt: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [pol, setPol] = useState(null);
  const [pod, setPod] = useState(null);
  const [assignedFrom, setAssignedFrom] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [pdfBusy, setPdfBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: d } = await api.get("/api/containers/report/eta-status");
      setData(d);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load the container report.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  useEffect(
    () => setPage(0),
    [statuses, pol, pod, assignedFrom, assignedTo, search],
  );

  const allRows = data.rows;

  const statusList = useMemo(() => {
    const present = [...new Set(allRows.map((r) => r.status))];
    const ordered = data.statusOrder.filter((s) => present.includes(s));
    return [...ordered, ...present.filter((s) => !ordered.includes(s)).sort()];
  }, [allRows, data.statusOrder]);

  const colorOf = useCallback(
    (s) => PALETTE[Math.max(0, statusList.indexOf(s)) % PALETTE.length],
    [statusList],
  );

  const polOptions = useMemo(
    () =>
      [...new Set(allRows.flatMap((r) => r.routes.map((x) => x.pol)))].sort(),
    [allRows],
  );
  const podOptions = useMemo(
    () =>
      [...new Set(allRows.flatMap((r) => r.routes.map((x) => x.pod)))].sort(),
    [allRows],
  );

  const baseRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows
      .map((r) => trimToRange(r, assignedFrom, assignedTo))
      .filter((r) => {
        if (!r) return false;
        if (pol && !r.routes.some((x) => x.pol === pol)) return false;
        if (pod && !r.routes.some((x) => x.pod === pod)) return false;
        if (q && !r.containerNumber.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [allRows, pol, pod, assignedFrom, assignedTo, search]);

  const rows = useMemo(
    () =>
      statuses.length
        ? baseRows.filter((r) => statuses.includes(r.status))
        : baseRows,
    [baseRows, statuses],
  );

  const byStatus = useMemo(
    () =>
      statusList
        .map((s) => {
          const list = baseRows.filter((r) => r.status === s);
          const etas = list
            .map((r) => r.eta)
            .filter(Boolean)
            .sort();
          return {
            status: s,
            count: list.length,
            from: etas[0],
            to: etas[etas.length - 1],
          };
        })
        .filter((x) => x.count > 0),
    [baseRows, statusList],
  );

  const routes = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      const seen = new Set();
      r.routes.forEach((x) => {
        const k = pairKey(x.pol, x.pod);
        const cur = map.get(k) || {
          pol: x.pol,
          pod: x.pod,
          containers: 0,
          boxes: 0,
        };
        if (!seen.has(k)) {
          cur.containers += 1;
          seen.add(k);
        }
        cur.boxes += x.boxes;
        map.set(k, cur);
      });
    });
    return [...map.values()].sort(
      (a, b) =>
        b.containers - a.containers ||
        a.pol.localeCompare(b.pol) ||
        a.pod.localeCompare(b.pod),
    );
  }, [rows]);

  const toggleStatus = (s) =>
    setStatuses((cur) =>
      cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s],
    );

  const clearAll = () => {
    setStatuses([]);
    setPol(null);
    setPod(null);
    setAssignedFrom("");
    setAssignedTo("");
    setSearch("");
  };

  const filtered =
    statuses.length || pol || pod || assignedFrom || assignedTo || search;

  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const res = await api.get("/api/containers/report/eta-status/pdf", {
        responseType: "blob",
        params: {
          status: statuses.length ? statuses.join("|") : undefined,
          pol: pol || undefined,
          pod: pod || undefined,
          assignedFrom: assignedFrom || undefined,
          assignedTo: assignedTo || undefined,
          search: search.trim() || undefined,
        },
      });
      downloadBlob(
        res.data,
        fileNameFromResponse(
          res,
          `Container-ETA-report-${dayjs().format("YYYY-MM-DD")}.pdf`,
        ),
      );
    } catch {
      toast.error("Failed to generate the PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  const exportExcel = () => {
    if (!rows.length) return;
    const parts = [
      statuses.length ? `Status: ${statuses.join(", ")}` : null,
      pol ? `POL: ${pol}` : null,
      pod ? `POD: ${pod}` : null,
      assignedFrom || assignedTo
        ? `Assigned ${assignedFrom || "start"} to ${assignedTo || "end"}`
        : null,
    ].filter(Boolean);
    const subtitle = `${parts.length ? parts.join(" · ") : "All containers"} · Generated ${dayjs(data.generatedAt).format("DD MMM YYYY, HH:mm")}`;
    const summary = statusList
      .map((s) => {
        const list = rows.filter((r) => r.status === s);
        const etas = list
          .map((r) => r.eta)
          .filter(Boolean)
          .sort();
        return [
          s,
          list.length,
          list.reduce((a, r) => a + r.boxes, 0),
          fmtDate(etas[0]),
          fmtDate(etas[etas.length - 1]),
        ];
      })
      .filter((r) => r[1] > 0);
    downloadWorkbook(
      `Container-ETA-report-${dayjs().format("YYYY-MM-DD")}.xlsx`,
      [
        {
          name: "By status",
          title: "Containers by ETA Status",
          subtitle,
          headers: [
            "Status",
            "Containers",
            "Boxes",
            "Earliest ETA",
            "Latest ETA",
          ],
          rows: summary,
        },
        {
          name: "POL to POD",
          title: "Routes: Port of Loading to Port of Discharge",
          subtitle,
          headers: ["POL", "POD", "Containers", "Boxes"],
          rows: routes.map((x) => [x.pol, x.pod, x.containers, x.boxes]),
        },
        {
          name: "Containers",
          title: "Container List",
          subtitle,
          headers: [
            "Container",
            "Size",
            "Type",
            "Status",
            "ETA",
            "Route and consignment",
            "Orders",
            "Boxes",
          ],
          rows: rows.map((r) => [
            r.containerNumber,
            r.size || "",
            r.type || "",
            r.status,
            r.eta ? fmtDate(r.eta) : "",
            r.routes
              .map(
                (x) =>
                  `${x.pol} to ${x.pod} - ${x.boxes} boxes${x.consignment ? ` - ${x.consignment}` : ""}${x.assignedOn ? ` - Assigned ${fmtDate(x.assignedOn)}` : ""}`,
              )
              .join("\n"),
            r.orders,
            r.boxes,
          ]),
        },
      ],
    );
    toast.success("Report downloaded.");
  };

  const pageRows = rows.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xl"
      PaperProps={{ sx: { height: "92vh", borderRadius: 3 } }}
    >
      <DialogTitle
        component="div"
        sx={{ borderBottom: `1px solid ${LINE}`, py: 1.5 }}
      >
        <Stack
          direction="row"
          alignItems="center"
          flexWrap="wrap"
          gap={1.5}
          sx={{ mb: 2.5 }}
        >
          <Box sx={{ flex: 1, minWidth: 240 }}>
            <Typography
              variant="h5"
              fontWeight={700}
              color="var(--rg-tealText)"
            >
              Container ETA Report
            </Typography>
            <Typography variant="body2" sx={{ color: GREY }}>
              Containers with active assignments, grouped by status, with ETA
              and route from their orders.
            </Typography>
          </Box>
          <Tooltip title="Reload data">
            <span>
              <Button
                size="small"
                variant="outlined"
                onClick={load}
                disabled={loading}
                startIcon={
                  loading ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <RefreshIcon />
                  )
                }
                sx={{ borderColor: TEAL, color: TEAL, textTransform: "none" }}
              >
                Refresh
              </Button>
            </span>
          </Tooltip>
          <ReportDownloadMenu
            variant="contained"
            onPdf={downloadPdf}
            onExcel={exportExcel}
            disabled={!rows.length}
            busy={pdfBusy}
          />
          <IconButton onClick={onClose} aria-label="Close report">
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 2, md: 3 }, bgcolor: "var(--rg-grey50)" }}>
        <Box sx={{ pt: 2.5 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Paper
            variant="outlined"
            sx={{ p: 2, mb: 2.5, borderRadius: 2.5, borderColor: LINE }}
          >
            <Stack
              direction="row"
              flexWrap="wrap"
              alignItems="center"
              gap={1.5}
            >
              <TextField
                size="small"
                label="Container number"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ width: { xs: "100%", sm: 220 } }}
              />
              <Autocomplete
                multiple
                size="small"
                limitTags={2}
                disableCloseOnSelect
                options={statusList}
                value={statuses}
                onChange={(_, v) => setStatuses(v)}
                renderInput={(p) => <TextField {...p} label="Status" />}
                sx={{ minWidth: 260, maxWidth: 420 }}
              />
              <Autocomplete
                size="small"
                options={polOptions}
                value={pol}
                onChange={(_, v) => setPol(v)}
                renderInput={(p) => <TextField {...p} label="POL" />}
                sx={{ width: { xs: "100%", sm: 200 } }}
              />
              <Autocomplete
                size="small"
                options={podOptions}
                value={pod}
                onChange={(_, v) => setPod(v)}
                renderInput={(p) => <TextField {...p} label="POD" />}
                sx={{ width: { xs: "100%", sm: 200 } }}
              />
              <TextField
                size="small"
                type="date"
                label="Assigned from"
                InputLabelProps={{ shrink: true }}
                value={assignedFrom}
                onChange={(e) => setAssignedFrom(e.target.value)}
                sx={{ width: { xs: "100%", sm: 160 } }}
              />
              <TextField
                size="small"
                type="date"
                label="Assigned to"
                InputLabelProps={{ shrink: true }}
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                sx={{ width: { xs: "100%", sm: 160 } }}
              />
              {filtered && (
                <Button
                  size="small"
                  onClick={clearAll}
                  sx={{ textTransform: "none", color: TEAL }}
                >
                  Clear filters
                </Button>
              )}
            </Stack>
          </Paper>

          {loading && !allRows.length ? (
            <Box sx={{ py: 8, textAlign: "center" }}>
              <CircularProgress sx={{ color: TEAL }} />
            </Box>
          ) : (
            <>
              <Typography sx={{ fontWeight: 700, mb: 1.5 }}>
                {rows.length} container{rows.length === 1 ? "" : "s"}
                {statuses.length ? ` in ${statuses.join(", ")}` : ""}
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
                  gap: 1.5,
                  mb: 2.5,
                }}
              >
                {byStatus.map((s) => (
                  <SummaryCard
                    key={s.status}
                    color={colorOf(s.status)}
                    label={s.status}
                    count={s.count}
                    from={s.from}
                    to={s.to}
                    selected={statuses.includes(s.status)}
                    onClick={() => toggleStatus(s.status)}
                  />
                ))}
                {!byStatus.length && (
                  <Typography variant="body2" sx={{ color: GREY }}>
                    No containers match the filters.
                  </Typography>
                )}
              </Box>

              {routes.length > 0 && (
                <Accordion
                  defaultExpanded
                  disableGutters
                  variant="outlined"
                  sx={{
                    mb: 2.5,
                    borderRadius: 2.5,
                    borderColor: LINE,
                    overflow: "hidden",
                    "&:before": { display: "none" },
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Box>
                      <Typography sx={{ fontWeight: 700 }}>
                        Routes: POL to POD
                      </Typography>
                      <Typography variant="caption" sx={{ color: GREY }}>
                        {routes.length} route{routes.length === 1 ? "" : "s"}.
                        Click a row to filter the list.
                      </Typography>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails sx={{ p: 0 }}>
                    <TableContainer sx={{ maxHeight: 300 }}>
                      <Table
                        size="small"
                        stickyHeader
                        sx={{ tableLayout: "fixed" }}
                      >
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ ...HEAD_SX, width: "36%" }}>
                              POL
                            </TableCell>
                            <TableCell sx={{ ...HEAD_SX, width: 56 }} />
                            <TableCell sx={{ ...HEAD_SX, width: "36%" }}>
                              POD
                            </TableCell>
                            <TableCell sx={HEAD_SX} align="right">
                              Containers
                            </TableCell>
                            <TableCell sx={HEAD_SX} align="right">
                              Boxes
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {routes.map((x) => {
                            const active = pol === x.pol && pod === x.pod;
                            return (
                              <TableRow
                                key={pairKey(x.pol, x.pod)}
                                hover
                                selected={active}
                                onClick={() => {
                                  setPol(active ? null : x.pol);
                                  setPod(active ? null : x.pod);
                                }}
                                sx={{ cursor: "pointer" }}
                              >
                                <TableCell sx={{ fontWeight: 600 }}>
                                  {x.pol}
                                </TableCell>
                                <TableCell sx={{ color: TEAL }}>
                                  <EastIcon fontSize="small" />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>
                                  {x.pod}
                                </TableCell>
                                <TableCell
                                  align="right"
                                  sx={{ fontWeight: 700 }}
                                >
                                  {x.containers}
                                </TableCell>
                                <TableCell align="right">{x.boxes}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </AccordionDetails>
                </Accordion>
              )}

              <Paper
                variant="outlined"
                sx={{
                  borderRadius: 2.5,
                  borderColor: LINE,
                  overflow: "hidden",
                }}
              >
                <TableContainer sx={{ maxHeight: 560 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={HEAD_SX}>Container</TableCell>
                        <TableCell sx={HEAD_SX}>Status</TableCell>
                        <TableCell sx={HEAD_SX}>ETA</TableCell>
                        <TableCell sx={HEAD_SX}>POL to POD</TableCell>
                        <TableCell sx={HEAD_SX} align="right">
                          Orders
                        </TableCell>
                        <TableCell sx={HEAD_SX} align="right">
                          Boxes
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pageRows.map((r) => {
                        const note = etaNote(r.eta);
                        return (
                          <TableRow key={r.cid} hover>
                            <TableCell sx={{ whiteSpace: "nowrap" }}>
                              <Typography
                                sx={{ fontWeight: 700, fontSize: 13 }}
                              >
                                {r.containerNumber}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{ color: GREY }}
                              >
                                {[r.size, r.type].filter(Boolean).join(" · ")}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                size="small"
                                label={r.status}
                                sx={{
                                  fontWeight: 700,
                                  bgcolor: `${colorOf(r.status)}1a`,
                                  color: colorOf(r.status),
                                  border: `1px solid ${colorOf(r.status)}55`,
                                }}
                              />
                            </TableCell>
                            <TableCell sx={{ whiteSpace: "nowrap" }}>
                              <Typography
                                sx={{ fontWeight: 600, fontSize: 13 }}
                              >
                                {fmtDate(r.eta)}
                              </Typography>
                              {note && (
                                <Typography
                                  variant="caption"
                                  sx={{ color: note.color, fontWeight: 600 }}
                                >
                                  {note.text}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              {r.routes.map((x) => (
                                <Typography
                                  key={routeKey(x)}
                                  sx={{ fontSize: 13 }}
                                >
                                  {x.pol}{" "}
                                  <Box component="span" sx={{ color: GREY }}>
                                    to
                                  </Box>{" "}
                                  {x.pod}
                                  <Box
                                    component="span"
                                    sx={{ color: GREY, ml: 0.75, fontSize: 12 }}
                                  >
                                    ({x.boxes} box{x.boxes === 1 ? "" : "es"})
                                  </Box>
                                  {x.consignment && (
                                    <Box
                                      component="span"
                                      sx={{
                                        ml: 0.75,
                                        fontWeight: 700,
                                        color: TEAL,
                                      }}
                                    >
                                      · {x.consignment}
                                    </Box>
                                  )}
                                  {x.assignedOn && (
                                    <Box
                                      component="span"
                                      sx={{
                                        ml: 0.75,
                                        color: GREY,
                                        fontSize: 12,
                                      }}
                                    >
                                      · Assigned {fmtDate(x.assignedOn)}
                                    </Box>
                                  )}
                                </Typography>
                              ))}
                            </TableCell>
                            <TableCell align="right">{r.orders}</TableCell>
                            <TableCell align="right">{r.boxes}</TableCell>
                          </TableRow>
                        );
                      })}
                      {!pageRows.length && (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            align="center"
                            sx={{ py: 5, color: GREY }}
                          >
                            No containers match the filters.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination
                  component="div"
                  count={rows.length}
                  page={page}
                  onPageChange={(_, p) => setPage(p)}
                  rowsPerPage={rowsPerPage}
                  onRowsPerPageChange={(e) => {
                    setRowsPerPage(parseInt(e.target.value, 10));
                    setPage(0);
                  }}
                  rowsPerPageOptions={[25, 50, 100]}
                />
              </Paper>
              {data.generatedAt && (
                <Typography
                  variant="caption"
                  sx={{ color: GREY, display: "block", mt: 1 }}
                >
                  Generated{" "}
                  {dayjs(data.generatedAt).format("DD MMM YYYY, HH:mm")}. Only
                  containers with boxes currently assigned are listed. Each
                  route shows its boxes and the consignment they belong to.
                </Typography>
              )}
            </>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
