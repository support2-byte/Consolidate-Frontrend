import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useContext,
} from "react";
import {
  Box,
  Chip,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  ListItemIcon,
  TablePagination,
  Paper,
  TableSortLabel,
  Stack,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Slide,
} from "@mui/material";
import { AppContext } from "../../context/AppContext";
import {
  Add as AddIcon,
  Update as UpdateIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  ContentCopy as ContentCopyIcon,
  Check as CheckIcon,
  ReceiptLongOutlined as OrdersIcon,
  Inventory2Outlined as ItemsIcon,
  ViewInArOutlined as ContainerIcon,
} from "@mui/icons-material";
import { TimerReset } from "lucide-react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { styled } from "@mui/material/styles";
import { api } from "../../api";
import EditNoteIcon from "@mui/icons-material/EditNote";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { applyPlugin } from "jspdf-autotable";
import logoPic from "../../assets/logo.png";
import { get } from "lodash";
import { useLoading } from "../../context/LoadingContext";
import { useAuth } from "../../context/AuthContext";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EditAccessDialog from "../../components/consignments/EditAccessDialog";
import {
  isLockedStatus,
  consignmentLockedMessage,
  buildStatusRankMap,
  isBackwardStatus,
} from "../../constants/lockedStatuses";

applyPlugin(jsPDF);

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "&:nth-of-type(odd)": { backgroundColor: theme.palette.action.hover },
  "&:last-child td, &:last-child th": { border: 0 },
  "&:hover": { backgroundColor: theme.palette.action.selected },
  fontSize: 10,
}));

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  borderBottom: `1px solid ${theme.palette.divider}`,
  padding: theme.spacing(1.5, 2),
  fontSize: 10,
}));

const StyledTableHeadCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: "#0d6c6a",
  color: "#fff",
  fontWeight: 400,
  fontSize: 12,
  borderBottom: `2px solid ${theme.palette.primary.dark}`,
}));

const HOVER_STATUS_COLORS = {
  "Ready for Loading": { bg: (t) => t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5", text: (t) => t.palette.mode === "dark" ? "#cf90ea" : "#7b1fa2" },
  "Loaded Into Container": { bg: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1", text: (t) => t.palette.mode === "dark" ? "#8eebe0" : "#00695c" },
  "Shipment Processing": { bg: (t) => t.palette.mode === "dark" ? "#523e35" : "#fff3e0", text: (t) => t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00" },
  "In Transit": { bg: (t) => t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe", text: (t) => t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd" },
  "Under Processing": { bg: (t) => t.palette.mode === "dark" ? "#523e35" : "#fff3e0", text: (t) => t.palette.mode === "dark" ? "#ebbd8e" : "#f57c00" },
  "Arrived at Sort Facility": { bg: (t) => t.palette.mode === "dark" ? "#223d39" : "#f1f8e9", text: (t) => t.palette.mode === "dark" ? "#bbdc9d" : "#689f38" },
  "Ready for Delivery": { bg: (t) => t.palette.mode === "dark" ? "#492a38" : "#fce4ec", text: (t) => t.palette.mode === "dark" ? "#eb8eb3" : "#c2185b" },
  "Shipment Delivered": { bg: (t) => t.palette.mode === "dark" ? "#223d39" : "#e8f5e8", text: (t) => t.palette.mode === "dark" ? "#9edba1" : "#2e7d32" },
  default: { bg: (t) => t.palette.mode === "dark" ? "#2f3b52" : "#eeeeee", text: "text.secondary" },
};

const hoverTooltipProps = {
  tooltip: {
    sx: {
      bgcolor: "transparent",
      p: 0,
      maxWidth: "none",
      boxShadow: "none",
    },
  },
  popper: {
    modifiers: [
      {
        name: "flip",
        enabled: true,
        options: {
          fallbackPlacements: ["top-start", "bottom-end", "top-end"],
        },
      },
      { name: "preventOverflow", options: { padding: 8, altAxis: true } },
      { name: "offset", options: { offset: [0, 6] } },
    ],
  },
};

// Shared props so every hover opens the same way (and on tap for touch screens)
const hoverTooltipBase = {
  placement: "bottom-start",
  enterDelay: 120,
  enterTouchDelay: 0,
  leaveTouchDelay: 5000,
  slotProps: hoverTooltipProps,
};

// Small pill = "there is a hover here": icon + value, fills teal on hover
const HoverPill = ({ icon, children, sx }) => (
  <Box
    component="span"
    sx={{
      display: "inline-flex",
      alignItems: "center",
      gap: 0.5,
      px: 1,
      height: 24,
      borderRadius: 12,
      border: (t) => t.palette.mode === "dark" ? "1px solid rgba(15,118,110,0.4)" : "1px solid #b2dfdb",
      bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#f1f8f7",
      color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0a5250",
      fontSize: 12,
      fontWeight: 700,
      cursor: "help",
      transition: "all .15s",
      "& svg": { fontSize: 15 },
      "&:hover": {
        bgcolor: "#0d6c6a",
        borderColor: "#0d6c6a",
        color: "#fff",
        boxShadow: "0 2px 6px rgba(13,108,106,.35)",
      },
      ...sx,
    }}
  >
    {icon}
    {children}
  </Box>
);

const HoverCard = ({ title, count, icon, children }) => (
  <Card
    variant="outlined"
    sx={{
      borderRadius: 2.5,
      borderColor: "divider",
      bgcolor: "background.paper",
      width: "min(380px, calc(100vw - 24px))",
      maxWidth: "calc(100vw - 16px)",
      wordBreak: "break-word",
      boxShadow: "0 12px 32px rgba(0,0,0,.18)",
      color: "text.primary",
      overflow: "hidden",
    }}
  >
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      sx={{
        px: 2,
        py: 1.25,
        bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4",
        borderBottom: (t) => t.palette.mode === "dark" ? "1px solid rgba(15,118,110,0.4)" : "1px solid #cfe9e7",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box
          sx={{ display: "flex", color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a", "& svg": { fontSize: 20 } }}
        >
          {icon}
        </Box>
        <Typography
          variant="subtitle2"
          sx={{ fontWeight: 800, color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0a5250" }}
        >
          {title}
        </Typography>
      </Stack>
      <Chip
        label={count}
        size="small"
        sx={{
          height: 20,
          fontSize: "0.7rem",
          fontWeight: 700,
          bgcolor: "#0d6c6a",
          color: "#fff",
        }}
      />
    </Stack>
    <Stack
      spacing={1}
      sx={{ p: 1.5, maxHeight: "min(360px, 50vh)", overflow: "auto" }}
    >
      {children}
    </Stack>
  </Card>
);

const hoverRowSx = {
  p: 1.25,
  borderRadius: 1.5,
  border: "1px solid",
  borderColor: "divider",
  bgcolor: "background.paper",
  transition: "background-color .12s, border-color .12s",
  "&:hover": { bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#f7fbfb", borderColor: "#b2dfdb" },
};

const CopyBtn = ({ text }) => {
  const [done, setDone] = useState(false);
  return (
    <IconButton
      size="small"
      sx={{ p: 0.25 }}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard
          ?.writeText(String(text))
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          })
          .catch(() => {});
      }}
    >
      {done ? (
        <CheckIcon sx={{ fontSize: 14 }} color="success" />
      ) : (
        <ContentCopyIcon sx={{ fontSize: 14 }} />
      )}
    </IconButton>
  );
};

const ContainersHover = ({ containers }) => {
  const list = (Array.isArray(containers) ? containers : [])
    .map((c) => c?.containerNo || c?.container_number)
    .filter(Boolean);
  return (
    <HoverCard title="Containers" count={list.length} icon={<ContainerIcon />}>
      {list.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No containers
        </Typography>
      ) : (
        list.map((no) => (
          <Box key={no} sx={hoverRowSx}>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Typography variant="body2" fontWeight="bold">
                {no}
              </Typography>
              <CopyBtn text={no} />
            </Stack>
          </Box>
        ))
      )}
    </HoverCard>
  );
};

const EtaBadge = ({ eta, render }) => (
  <Typography
    component="span"
    sx={{ fontSize: 14, fontWeight: 700, color: "text.primary" }}
  >
    {eta ? render(eta) : "N/A"}
  </Typography>
);

const OrdersHover = ({ forms, items }) => {
  const [copied, setCopied] = useState(null);
  const list = Array.isArray(items) ? items : [];
  const groups = new Map();
  (Array.isArray(forms) ? forms : []).forEach((f) => groups.set(f, []));
  list.forEach((it) => {
    const k = it.formNo || "No form no";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  });
  return (
    <HoverCard title="Orders" count={groups.size} icon={<OrdersIcon />}>
      {groups.size === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No orders
        </Typography>
      ) : (
        [...groups.entries()].map(([form, its]) => (
          <Box key={form} sx={hoverRowSx}>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              Form No
            </Typography>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              sx={{ mb: 0.5 }}
            >
              <Typography variant="body2" fontWeight="bold">
                {form}
              </Typography>
              {form !== "No form no" && (
                <IconButton
                  size="small"
                  sx={{ p: 0.25 }}
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(form)
                      .then(() => {
                        setCopied(form);
                        setTimeout(() => setCopied(null), 1500);
                      })
                      .catch(() => {});
                  }}
                >
                  {copied === form ? (
                    <CheckIcon sx={{ fontSize: 14 }} color="success" />
                  ) : (
                    <ContentCopyIcon sx={{ fontSize: 14 }} />
                  )}
                </IconButton>
              )}
            </Stack>
            {its.map((it, i) => (
              <Typography
                key={it.id ?? i}
                variant="caption"
                color="text.secondary"
                display="block"
              >
                • {it.category || "Unknown"}
                {it.subcategory ? ` - ${it.subcategory}` : ""}
              </Typography>
            ))}
          </Box>
        ))
      )}
    </HoverCard>
  );
};

const ItemsHover = ({ items }) => {
  const list = Array.isArray(items) ? items : [];
  return (
    <HoverCard title="Items" count={list.length} icon={<ItemsIcon />}>
      {list.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No items
        </Typography>
      ) : (
        list.map((it, i) => {
          const c =
            HOVER_STATUS_COLORS[it.status] || HOVER_STATUS_COLORS.default;
          return (
            <Box key={it.id ?? i} sx={hoverRowSx}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
              >
                <Box sx={{ flex: 1, minWidth: 120 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                  >
                    Form No: {it.formNo || "N/A"}
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {it.category || "Unknown"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {it.subcategory || "No subcategory"}
                  </Typography>
                </Box>
                <Chip
                  label={it.status || "N/A"}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: "0.65rem",
                    bgcolor: c.bg,
                    color: c.text,
                  }}
                />
              </Stack>
            </Box>
          );
        })
      )}
    </HoverCard>
  );
};

export default function Consignments() {
  const navigate = useNavigate();
  const { statuses } = useContext(AppContext);
  const { isLoading, setIsLoading } = useLoading();
  const { isSuperAdmin, isAdmin, isAccounts } = useAuth();
  const canGrantAccess = isSuperAdmin() || isAdmin();
  // Accounts is view-only: no add / edit / status update
  const readOnlyRole = isAccounts();
  const [accessOpen, setAccessOpen] = useState(false);
  const [consignments, setConsignments] = useState([]);
  const [orderBy, setOrderBy] = useState("created_at");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filters, setFilters] = useState({
    consignment_id: "",
    status: "",
    container_number: "",
  });
  const [selected, setSelected] = useState([]);
  const [selectedExport, setSelectedExport] = useState([]);
  const [numSelected, setNumSelected] = useState(0);
  const [rowCount, setRowCount] = useState(0);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [selectedConsignmentForUpdate, setSelectedConsignmentForUpdate] =
    useState(null);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info",
  });
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const params = useMemo(
    () => ({
      page: page + 1,
      limit: rowsPerPage,
      order_by: orderBy,
      order,
      consignment_id: filters.consignment_id || undefined,
      container_number: filters.container_number || undefined,
      status: filters.status || undefined,
    }),
    [page, rowsPerPage, orderBy, order, filters],
  );

  const getConsignments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get("/api/consignments", { params });
      const data = response.data;

      setConsignments(data.data || []);
      setRowCount(data.total || 0);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to load consignments");
      setSnackbar({
        open: true,
        message: err.response?.data?.error || "Failed to load consignments",
        severity: "error",
      });
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  useEffect(() => {
    getConsignments();
  }, [getConsignments]);

  const consignmentStatuses = useMemo(
    () =>
      (statuses || [])
        .filter((s) => s.status === true && s.consignment_status)
        .sort((a, b) => a.sorting_number - b.sorting_number),
    [statuses],
  );

  const statusRankMap = useMemo(() => buildStatusRankMap(statuses), [statuses]);

  const renderDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const renderStatus = (status) => (
    <Chip
      label={status || "N/A"}
      color={
        status === "Delivered"
          ? "success"
          : status === "In Transit"
            ? "warning"
            : status === "Draft"
              ? "default"
              : "info"
      }
      size="small"
      sx={{ fontSize: 12 }}
    />
  );

  const columns = [
    { key: "consignment_number", label: "Consignment", sortable: true },
    { key: "shipper", label: "Shippers", sortable: true },
    { key: "consignee", label: "Consignee", sortable: true },
    { key: "eta", label: "ETA", sortable: true },
    { key: "created_at", label: "Created At", sortable: true },
    { key: "gross_weight", label: "Weight (kg)", sortable: true },
    { key: "orders", label: "Pieces", sortable: true },
    { key: "status", label: "Status", sortable: true },
  ];

  const handleRequestSort = (property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const partiallyDelivered = filters.status === "Partially Delivered";
  const handlePartiallyDeliveredToggle = (e) => {
    setFilters((prev) => ({
      ...prev,
      status: e.target.checked ? "Partially Delivered" : "",
    }));
    setPage(0);
  };

  const handleChangePage = (event, newPage) => setPage(newPage);

  const pageIds = consignments.map((r) => r.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const somePageSelected = pageIds.some((id) => selected.includes(id));
  const toggleRow = (id) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const togglePage = () =>
    setSelected((prev) =>
      allPageSelected
        ? prev.filter((id) => !pageIds.includes(id))
        : [...new Set([...prev, ...pageIds])],
    );

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleStatusUpdate = (consignment) => {
    if (readOnlyRole) return;
    if (isLockedStatus(consignment.status)) {
      setSnackbar({
        open: true,
        message: consignmentLockedMessage(consignment.status),
        severity: "warning",
      });
      return;
    }
    setSelectedConsignmentForUpdate(consignment);
    setSelectedStatus(consignment.status || "");
    setOpenStatusDialog(true);
  };

  const handleView = (id) => {
    navigate(`/consignments/${id}/view`);
  };

  const handleEdit = (id) => {
    navigate(`/consignments/${id}/edit`, {
      state: { mode: "edit", consignmentId: id },
    });
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this consignment?")) {
      setSnackbar({
        open: true,
        message: "Consignment deleted successfully!",
        severity: "success",
      });
    }
  };

  const handleStatusChange = (e) => {
    setSelectedStatus(e.target.value);
  };

  const handleConfirmStatusUpdate = async (row) => {
    if (isLockedStatus(row?.status)) {
      setSnackbar({
        open: true,
        message: consignmentLockedMessage(row.status),
        severity: "warning",
      });
      setOpenStatusDialog(false);
      return;
    }
    try {
      const selectedStatusObj = consignmentStatuses.find(
        (s) => s.consignment_status === selectedStatus,
      );
      const res = await api.put(`/api/consignments/${row.id}/status`, {
        newStatus: selectedStatus,
        days_offset: selectedStatusObj?.days_offset ?? 0,
        reason: "Status advanced via UI",
      });
      const { message } = res.data || {};
      getConsignments();
      setIsLoading(false);

      setSnackbar({
        open: true,
        message: message || "Status advanced successfully!",
        severity: "success",
      });
    } catch (err) {
      setIsLoading(false);

      console.error("Error advancing status:", err);
      const data = err.response?.data;
      if (data?.code) {
        getConsignments();
      }
      setSnackbar({
        open: true,
        message: data?.message || "Failed to advance status.",
        severity: data?.code ? "warning" : "error",
      });
    }

    setOpenStatusDialog(false);
  };

  const handleCloseStatusDialog = () => {
    setOpenStatusDialog(false);
    setSelectedConsignmentForUpdate(null);
    setSelectedStatus("");
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };
  const safeParseOrders = (orders) => {
    if (!orders) return [];
    if (
      Array.isArray(orders) ||
      (typeof orders === "object" && orders !== null)
    ) {
      return orders;
    }
    if (orders === "[]") return [];
    try {
      return JSON.parse(orders);
    } catch (e) {
      console.warn("Invalid orders JSON:", orders, e);
      return [];
    }
  };

  return (
    <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3, bgcolor: (t) => t.palette.mode === "dark" ? "#243044" : "#fafafa" }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography variant="h4" fontWeight="bold" color="#f58220">
          Consignments
        </Typography>
        <Stack direction="row" spacing={1}>
          {canGrantAccess && (
            <Button
              variant="outlined"
              startIcon={<ManageAccountsIcon />}
              disabled={selected.length === 0}
              onClick={() => setAccessOpen(true)}
              sx={{ borderColor: "#0d6c6a", color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a" }}
            >
              Edit Access{selected.length ? ` (${selected.length})` : ""}
            </Button>
          )}
          {!readOnlyRole && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate("/consignments/add")}
              sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5a59" } }}
            >
              New Consignment
            </Button>
          )}
        </Stack>
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} mb={3}>
        <TextField
          label="Search Consignment #"
          name="consignment_id"
          value={filters.consignment_id}
          onChange={handleFilterChange}
          size="small"
          fullWidth
        />

        <TextField
          label="Search Container #"
          name="container_number"
          value={filters.container_number}
          onChange={handleFilterChange}
          size="small"
          fullWidth
        />

        <FormControl size="small" fullWidth disabled={partiallyDelivered}>
          <InputLabel>Status</InputLabel>
          <Select
            name="status"
            value={partiallyDelivered ? "" : filters.status}
            label="Status"
            onChange={handleFilterChange}
          >
            <MenuItem value="">All</MenuItem>
            {consignmentStatuses.map((s) => (
              <MenuItem key={s.id} value={s.consignment_status}>
                {s.consignment_status}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControlLabel
          sx={{ whiteSpace: "nowrap", m: 0 }}
          control={
            <Checkbox
              size="small"
              checked={partiallyDelivered}
              onChange={handlePartiallyDeliveredToggle}
            />
          }
          label="Partially Delivered"
        />
      </Stack>

      <TablePagination
        rowsPerPageOptions={[5, 10, 25, 50]}
        component="div"
        count={rowCount}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={(e, newPage) => setPage(newPage)}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
      />

      <TableContainer
        sx={{
          borderRadius: 2,
          overflow: "auto",
          maxHeight: 600,
          mb: 4,
        }}
      >
        <Table sx={{ width: "100%", tableLayout: "fixed" }}>
          <TableHead>
            <TableRow>
              {canGrantAccess && (
                <StyledTableHeadCell sx={{ width: 48, px: 1 }}>
                  <Checkbox
                    size="small"
                    checked={allPageSelected}
                    indeterminate={!allPageSelected && somePageSelected}
                    onChange={togglePage}
                    sx={{
                      color: "#fff",
                      "&.Mui-checked, &.MuiCheckbox-indeterminate": {
                        color: "#fff",
                      },
                    }}
                  />
                </StyledTableHeadCell>
              )}
              <StyledTableHeadCell sx={{ width: 140 }}>
                Consignment #
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 160 }}>
                Shipper
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 160 }}>
                Consignee
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 110 }}>
                Arrival Date
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 110 }}>
                Created
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 100 }}>
                Gross Wt
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 80 }}>
                Orders
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 110 }}>
                Delivered Items
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 130 }}>
                Status
              </StyledTableHeadCell>
              <StyledTableHeadCell sx={{ width: 130 }}>
                Actions
              </StyledTableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length + 3} align="center">
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : consignments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + 3} align="center">
                  No consignments found
                </TableCell>
              </TableRow>
            ) : (
              consignments.map((row) => (
                <StyledTableRow
                  key={row.id}
                  hover
                  selected={selected.includes(row.id)}
                >
                  {canGrantAccess && (
                    <TableCell sx={{ px: 1 }}>
                      <Checkbox
                        size="small"
                        checked={selected.includes(row.id)}
                        onChange={() => toggleRow(row.id)}
                      />
                    </TableCell>
                  )}
                  <TableCell sx={{ fontSize: 12, wordBreak: "break-word" }}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={0.75}
                      useFlexGap
                      flexWrap="wrap"
                    >
                      <Tooltip title="Click to copy">
                        <Box
                          component="span"
                          onClick={() => {
                            if (!row.consignment_number) return;
                            navigator.clipboard
                              ?.writeText(row.consignment_number)
                              .then(() =>
                                setSnackbar({
                                  open: true,
                                  message: `Copied: ${row.consignment_number}`,
                                  severity: "success",
                                }),
                              )
                              .catch(() => {});
                          }}
                          sx={{
                            cursor: "pointer",
                            fontWeight: 600,
                            "&:hover": {
                              color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                              textDecoration: "underline",
                            },
                          }}
                        >
                          {row.consignment_number || "N/A"}
                        </Box>
                      </Tooltip>
                      {(row.containers || []).length > 0 && (
                        <Tooltip
                          title={
                            <ContainersHover containers={row.containers} />
                          }
                          {...hoverTooltipBase}
                        >
                          <span>
                            <HoverPill icon={<ContainerIcon />}>
                              {row.containers.length}
                            </HoverPill>
                          </span>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, wordBreak: "break-word" }}>
                    {row.shipperName?.substring(0, 20) ||
                      row.shipper?.substring(0, 20) ||
                      "N/A"}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, wordBreak: "break-word" }}>
                    {row.consigneeName?.substring(0, 20) ||
                      row.consignee?.substring(0, 20) ||
                      "N/A"}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>
                    <EtaBadge eta={row.eta} render={renderDate} />
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>
                    {renderDate(row.created_at)}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>
                    {row.gross_weight || 0} kg
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>
                    <Tooltip
                      title={
                        <OrdersHover
                          forms={row.order_forms}
                          items={row.items}
                        />
                      }
                      {...hoverTooltipBase}
                    >
                      <span>
                        <HoverPill icon={<OrdersIcon />}>
                          {row.total_orders ?? 0}
                        </HoverPill>
                      </span>
                    </Tooltip>
                  </TableCell>
                  <TableCell sx={{ fontSize: 12 }}>
                    <Tooltip
                      title={<ItemsHover items={row.items} />}
                      {...hoverTooltipBase}
                    >
                      <span>
                        <HoverPill icon={<ItemsIcon />}>
                          {row.delivered_items ?? 0}/{row.total_items ?? 0}
                        </HoverPill>
                      </span>
                    </Tooltip>
                  </TableCell>
                  <TableCell>{renderStatus(row.status)}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="View">
                        <IconButton
                          size="small"
                          onClick={() => handleView(row.id)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {!readOnlyRole && (
                        <>
                          <Tooltip
                            title={
                              row.can_edit === false
                                ? "Locked since In Transit - ask an admin for edit access"
                                : "Edit - Access Granted"
                            }
                          >
                            <span>
                              <IconButton
                                size="small"
                                disabled={row.can_edit === false}
                                onClick={() => handleEdit(row.id)}
                              >
                                {row.can_edit === false ? (
                                  <LockOutlinedIcon fontSize="small" />
                                ) : (
                                  <EditIcon fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip
                            title={
                              isLockedStatus(row.status)
                                ? `Locked - consignment is ${row.status}`
                                : "Update Status"
                            }
                          >
                            <IconButton
                              size="small"
                              onClick={() => handleStatusUpdate(row)}
                              sx={
                                isLockedStatus(row.status)
                                  ? { color: "text.disabled" }
                                  : undefined
                              }
                            >
                              {isLockedStatus(row.status) ? (
                                <LockOutlinedIcon fontSize="small" />
                              ) : (
                                <TimerReset fontSize="small" />
                              )}
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </StyledTableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog
        fullWidth
        open={openStatusDialog}
        onClose={() => setOpenStatusDialog(false)}
      >
        <DialogTitle>Update Status</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={selectedStatus}
              label="Status"
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              {consignmentStatuses.map((s) => {
                const isDeliveredOption = s.consignment_status === "Delivered";
                const anyItemDelivered =
                  Number(selectedConsignmentForUpdate?.delivered_items || 0) >
                  0;

                return (
                  <MenuItem
                    key={s.id}
                    value={s.consignment_status}
                    disabled={
                      (isDeliveredOption && anyItemDelivered) ||
                      isBackwardStatus(
                        statusRankMap,
                        selectedConsignmentForUpdate?.status,
                        s.consignment_status,
                      )
                    }
                  >
                    {s.consignment_status}
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenStatusDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() =>
              handleConfirmStatusUpdate(selectedConsignmentForUpdate)
            }
            sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5a59" } }}
            disabled={isLoading}
          >
            Update
          </Button>
        </DialogActions>
      </Dialog>

      <EditAccessDialog
        open={accessOpen}
        onClose={() => setAccessOpen(false)}
        consignmentIds={selected}
        onDone={() => {
          setSnackbar({
            open: true,
            message: "Edit access updated",
            severity: "success",
          });
          setSelected([]);
          getConsignments();
        }}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
      </Snackbar>
    </Paper>
  );
}
