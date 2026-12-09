import { useState, useEffect, useContext, useRef, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Stack,
  Table,
  TableBody,
  Card,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  InputAdornment,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  CircularProgress,
  Snackbar,
  CardContent,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  AlertTitle,
  Checkbox,
  Collapse,
  Divider,
  Tabs,
  Tab,
  useMediaQuery,
  useTheme,
  Autocomplete,
  FormControlLabel,
  LinearProgress,
  Switch,
  Badge,
} from "@mui/material";
import XLSX from "xlsx-js-style";
import Avatar from "@mui/material/Avatar";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import EditIcon from "@mui/icons-material/Edit";
import DescriptionIcon from "@mui/icons-material/Description";
import CloseIcon from "@mui/icons-material/Close";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import ImageIcon from "@mui/icons-material/Image";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import Tooltip from "@mui/material/Tooltip";
import List from "@mui/material/List";
import AssignmentIcon from "@mui/icons-material/Assignment";
import CargoIcon from "@mui/icons-material/LocalShipping";
import { styled, keyframes } from "@mui/material/styles";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AddIcon from "@mui/icons-material/Add";
import PrintIcon from "@mui/icons-material/Print";
import SendIcon from "@mui/icons-material/Send";
import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Close";
import UpdateIcon from "@mui/icons-material/Update";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import SearchIcon from "@mui/icons-material/Search";
import FilterListIcon from "@mui/icons-material/FilterList";
import { useNavigate } from "react-router-dom";
import OrderModalView from "../../components/orders/OrderModalView";
import AssignModal from "./AssignContainer";
import { api } from "../../api";
import { Description } from "@mui/icons-material";
import { AppContext } from "../../context/AppContext";
import {
  buildStatusRankMap,
  isBackwardStatus,
} from "../../constants/lockedStatuses";
import { useLoading } from "../../context/LoadingContext";
import { useAuth } from "../../context/AuthContext";
import CollectionsModal from "../../components/orders/CollectionsModal";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import Menu from "@mui/material/Menu";
import { toast } from "react-toastify";
import { OrderConfirmation } from "../../documents/orderConfirmationGenerator";
import OrderConfirmationEmailModal from "../../components/orders/OrderConfirmationModal";
import SendSigningDialog from "../../components/SendDocumentDialog";
import SigningTracker from "../../components/DocumentTracker";
import { WharfageConsignmentNote } from "../../documents/mblGenerator";
import { HouseBillOfLading } from "../../documents/hblGenerator";
import RichTextEditor from "../../components/RichTextEditor";

const StyledTooltip = styled(Tooltip)(({ theme }) => ({
  [`& .MuiTooltip-tooltip`]: {
    borderRadius: theme.shape.borderRadius,
    fontSize: theme.typography.body2.fontSize,
    width: 600,
  },
  [`& .MuiTooltip-arrow`]: {},
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "&:nth-of-type(odd)": { backgroundColor: theme.palette.action.hover },
  "&:last-child td, &:last-child th": { border: 0 },
  "&:hover": { backgroundColor: theme.palette.action.selected },
}));

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  borderBottom: `1px solid ${theme.palette.divider}`,
  fontSize: "12px",
  padding: theme.spacing(1.5, 2),
}));

const StyledTableHeadCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  fontWeight: "bold",
  fontSize: "0.875rem",
  padding: theme.spacing(1.5, 2),
  borderBottom: `2px solid ${theme.palette.primary.dark}`,
}));

const STATUS_COLORS = {
  "Ready for Loading": {
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
    text: (t) => (t.palette.mode === "dark" ? "#cf90ea" : "#7b1fa2"),
  },
  "Loaded Into Container": {
    bg: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1"),
    text: (t) => (t.palette.mode === "dark" ? "#8eebe0" : "#00695c"),
  },
  "Shipment Processing": {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00"),
  },
  "In Transit": {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    text: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
  },
  "Under Processing": {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebbd8e" : "#f57c00"),
  },
  "Arrived at Sort Facility": {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#f1f8e9"),
    text: (t) => (t.palette.mode === "dark" ? "#bbdc9d" : "#689f38"),
  },
  "Ready for Delivery": {
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#fce4ec"),
    text: (t) => (t.palette.mode === "dark" ? "#eb8eb3" : "#c2185b"),
  },
  "Shipment Delivered": {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e8"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  Loaded: {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e8"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  "Assigned to Job": {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebbd8e" : "#f57c00"),
  },
  default: { bg: "#555555", text: "#ededed" },
};

const DELIVERED_STATUS = "Shipment Delivered";
const isDelivered = (s) => s === DELIVERED_STATUS;

const getOrderItems = (order) =>
  (order?.receivers || []).flatMap(
    (r) => r.shippingdetails || r.shippingDetails || [],
  );

const isItemDelivered = (item) => {
  const cds = item?.containerDetails || [];
  return (
    isDelivered(item?.status) ||
    (cds.length > 0 && cds.every((cd) => isDelivered(cd.item_status)))
  );
};

const isOrderFullyDelivered = (order) => {
  const items = getOrderItems(order);
  return items.length > 0 && items.every(isItemDelivered);
};

const getStatusColors = (status) =>
  STATUS_COLORS[status] || STATUS_COLORS.default;

const fmtEtaDMY = (v) => {
  if (!v) return "";
  const s = String(v);
  const d = /^\d{4}-\d{2}-\d{2}/.test(s)
    ? new Date(`${s.slice(0, 10)}T00:00:00`)
    : new Date(v);
  return isNaN(d.getTime())
    ? ""
    : d
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-");
};

const etaLabelFor = (status) =>
  status === "Ready for Delivery"
    ? "RFD"
    : status === "Shipment Delivered"
      ? "Delivered"
      : "ETA";

const statusPulse = keyframes`
  0%   { box-shadow: 0 0 0 0 var(--pulse-a); }
  70%  { box-shadow: 0 0 0 5px var(--pulse-b); }
  100% { box-shadow: 0 0 0 0 var(--pulse-b); }
`;

const getCollectionProgress = (order) => {
  const rows = (order?.receivers || []).flatMap((r) =>
    (r.shippingdetails || r.shippingDetails || []).map((d) => {
      const total = Number(d.totalNumber) || 0;
      const delivered = Math.min(Number(d.deliveredQty) || 0, total);
      const cds = d.containerDetails || [];
      const assigned = cds.reduce(
        (s, cd) => s + (Number(cd.assign_total_box) || 0),
        0,
      );
      const dates = [
        ...new Set(
          (r.collections || [])
            .filter((c) =>
              (c.items || []).some(
                (ci) =>
                  (ci.orderItemId != null && ci.orderItemId === d.id) ||
                  (ci.itemRef && ci.itemRef === d.itemRef),
              ),
            )
            .map((c) => c.deliveryDate)
            .filter(Boolean),
        ),
      ].sort();
      return {
        key: d.id ?? d.itemRef,
        dates,
        receiver: r.receiverName || "",
        category: d.category || "Unknown",
        subcategory: d.subcategory || "",
        status: d.status || "",
        total,
        delivered,
        left: total - delivered,
        containers: cds.length,
        notShipped: Math.max(0, total - assigned),
      };
    }),
  );
  const total = rows.reduce((s, i) => s + i.total, 0);
  const itemsDelivered = rows.reduce((s, i) => s + i.delivered, 0);
  const collected = Math.min(
    Math.max(Number(order?.order_qty_delivered) || 0, itemsDelivered),
    total,
  );
  return {
    rows,
    total,
    collected,
    left: Math.max(0, total - collected),
    pct: total > 0 ? Math.round((collected / total) * 100) : 0,
    isPartial: total > 0 && collected > 0 && collected < total,
  };
};

const ProgressBar = ({ value, color = "#0d6c6a", height = 8 }) => (
  <LinearProgress
    variant="determinate"
    value={value}
    sx={{
      height,
      borderRadius: height / 2,
      bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e3ecea"),
      "& .MuiLinearProgress-bar": {
        borderRadius: height / 2,
        bgcolor: color,
      },
    }}
  />
);

const CollectionHover = ({ progress }) => (
  <Card
    variant="outlined"
    sx={{
      p: 2,
      borderRadius: 2,
      borderColor: "divider",
      bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
      width: 420,
      boxShadow: 6,
      color: "text.primary",
    }}
  >
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      sx={{ pb: 1, mb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}
    >
      <Typography
        variant="subtitle2"
        sx={{ fontWeight: "bold", color: "#f58220" }}
      >
        Collection Progress
      </Typography>
      <Chip
        label="Partially collected"
        size="small"
        sx={{
          height: 20,
          fontSize: "0.65rem",
          fontWeight: 700,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff4e8"),
          color: (t) => (t.palette.mode === "dark" ? "#ebba8e" : "#d96f10"),
        }}
      />
    </Stack>

    <Box
      sx={{
        p: 1.5,
        borderRadius: 1.5,
        bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#eef6f5"),
        mb: 1.5,
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="baseline"
      >
        <Typography
          variant="body2"
          fontWeight={800}
          sx={{
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
          }}
        >
          {progress.collected.toLocaleString()} collected
        </Typography>
        <Typography
          variant="body2"
          fontWeight={800}
          sx={{
            color: (t) => (t.palette.mode === "dark" ? "#ebba8e" : "#d96f10"),
          }}
        >
          {progress.left.toLocaleString()} left
        </Typography>
      </Stack>
      <Box sx={{ my: 0.75 }}>
        <ProgressBar value={progress.pct} height={10} />
      </Box>
      <Typography variant="caption" color="text.secondary">
        {progress.pct}% of {progress.total.toLocaleString()} packages collected
      </Typography>
    </Box>

    <Typography
      variant="caption"
      sx={{
        fontWeight: 800,
        letterSpacing: 0.6,
        textTransform: "uppercase",
        color: "text.secondary",
      }}
    >
      By item
    </Typography>
    <Stack spacing={1} sx={{ mt: 0.75, maxHeight: 280, overflow: "auto" }}>
      {progress.rows.map((it, i) => {
        const pct =
          it.total > 0 ? Math.round((it.delivered / it.total) * 100) : 0;
        const c = getStatusColors(it.status);
        const done = it.left === 0;
        return (
          <Box
            key={it.key ?? i}
            sx={{
              p: 1.25,
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  noWrap
                  display="block"
                >
                  {it.receiver}
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {it.category}
                  {it.subcategory ? ` - ${it.subcategory}` : ""}
                </Typography>
              </Box>
              <Box sx={{ textAlign: "right" }}>
                <Chip
                  label={it.status || "N/A"}
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: "0.6rem",
                    bgcolor: c.bg,
                    color: c.text,
                  }}
                />
                {it.dates.map((dt) => (
                  <Typography
                    key={dt}
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    display="block"
                    sx={{ lineHeight: 1.4, mt: 0.25 }}
                  >
                    {fmtEtaDMY(dt)}
                  </Typography>
                ))}
              </Box>
            </Stack>
            <Box sx={{ my: 0.75 }}>
              <ProgressBar
                value={pct}
                height={6}
                color={done ? "#16a34a" : "#0d6c6a"}
              />
            </Box>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" fontWeight={700}>
                {it.delivered.toLocaleString()} / {it.total.toLocaleString()}{" "}
                collected
              </Typography>
              <Typography
                variant="caption"
                fontWeight={700}
                sx={{
                  color: done
                    ? (t) => (t.palette.mode === "dark" ? "#8eebb1" : "#16a34a")
                    : (t) =>
                        t.palette.mode === "dark" ? "#ebba8e" : "#d96f10",
                }}
              >
                {done ? "Fully collected" : `${it.left.toLocaleString()} left`}
              </Typography>
            </Stack>
            {(it.containers > 1 || it.notShipped > 0) && (
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                sx={{ mt: 0.25 }}
              >
                {it.containers > 1
                  ? `Split across ${it.containers} containers`
                  : ""}
                {it.containers > 1 && it.notShipped > 0 ? " · " : ""}
                {it.notShipped > 0
                  ? `${it.notShipped.toLocaleString()} not yet shipped`
                  : ""}
              </Typography>
            )}
          </Box>
        );
      })}
    </Stack>
  </Card>
);

const PartialPulse = ({ status, children }) => {
  const colors = getStatusColors(status);
  const ring =
    typeof colors.text === "function"
      ? colors.text({ palette: { mode: "light" } })
      : colors.text;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        borderRadius: "16px",
        ml: 2,
        cursor: "help",
        "--pulse-a": `${ring}aa`,
        "--pulse-b": `${ring}00`,
        animation: `${statusPulse} 1.6s ease-out infinite`,
        "& > .MuiChip-root": { marginLeft: 0 },
      }}
    >
      {children}
    </Box>
  );
};

// Items (status + date) on top, collection progress below for partial orders
const ItemsStatusHover = ({ items }) => (
  <Card
    variant="outlined"
    sx={{
      p: 2,
      borderRadius: 2,
      borderColor: "divider",
      bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
      width: 420,
      boxShadow: 6,
      color: "text.primary",
    }}
  >
    <Typography
      variant="subtitle2"
      sx={{
        fontWeight: "bold",
        color: "#f58220",
        pb: 1,
        mb: 1.5,
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      Items ({items.length})
    </Typography>
    <Stack spacing={1} sx={{ maxHeight: 260, overflow: "auto" }}>
      {items.map((it, i) => {
        const lines = it.containerLines.length
          ? it.containerLines
          : [
              {
                key: "x",
                no: null,
                status: it.shippingDetailStatus,
                eta: it.eta,
              },
            ];
        return (
          <Box
            key={it.key ?? i}
            sx={{
              p: 1.25,
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              display="block"
            >
              {it.receiver}
            </Typography>
            <Typography variant="body2" fontWeight="bold" sx={{ mb: 0.5 }}>
              {it.category}
              {it.subcategory ? ` - ${it.subcategory}` : ""}
            </Typography>
            {lines.map((ln) => {
              const c = getStatusColors(ln.status);
              return (
                <Stack
                  key={ln.key}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  spacing={1}
                  sx={{ mt: 0.25 }}
                >
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    <Chip
                      label={ln.status || "N/A"}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: "0.6rem",
                        bgcolor: c.bg,
                        color: c.text,
                      }}
                    />
                    {ln.no && (
                      <Typography variant="caption" color="text.secondary">
                        {ln.no}
                      </Typography>
                    )}
                  </Stack>
                  {ln.eta && fmtEtaDMY(ln.eta) && (
                    <Typography variant="caption" fontWeight={700}>
                      {etaLabelFor(ln.status)}: {fmtEtaDMY(ln.eta)}
                    </Typography>
                  )}
                </Stack>
              );
            })}
          </Box>
        );
      })}
    </Stack>
  </Card>
);

const StatusHover = ({ items, progress, children }) => (
  <Tooltip
    placement="left"
    title={
      <Stack spacing={1}>
        <ItemsStatusHover items={items} />
        {progress && <CollectionHover progress={progress} />}
      </Stack>
    }
    slotProps={{
      tooltip: {
        sx: {
          bgcolor: "transparent",
          p: 0,
          maxWidth: "none",
          boxShadow: "none",
        },
      },
    }}
  >
    <Box component="span" sx={{ display: "inline-block", cursor: "help" }}>
      {children}
    </Box>
  </Tooltip>
);

const StatusChip = ({ status, height, size, eta }) => {
  const colors = getStatusColors(status);
  return (
    <Chip
      label={
        eta ? (
          <Box
            sx={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}
          >
            <span>{status}</span>
            <span
              style={{ fontSize: "0.6rem", fontWeight: 600, opacity: 0.85 }}
            >
              {eta}
            </span>
          </Box>
        ) : (
          status
        )
      }
      size={size}
      sx={{
        height: eta ? "auto" : height,
        py: eta ? 0.5 : 0,
        fontSize: "0.65rem",
        marginLeft: 2,
        backgroundColor: colors.bg,
        color: colors.text,
        "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
      }}
    />
  );
};

const formatAddress = (v) => {
  if (!v) return "";
  let obj = null;
  if (typeof v === "object") obj = v;
  else {
    const s = String(v).trim();
    if (!s.startsWith("{")) return s;
    try {
      obj = JSON.parse(s);
    } catch {
      return s;
    }
  }
  return [obj.address, obj.street2, obj.city, obj.state, obj.zip, obj.country]
    .map((x) => String(x ?? "").trim())
    .filter(Boolean)
    .join(", ");
};

const OrdersList = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const { places, statuses, companies, customers } = useContext(AppContext);
  const { isLoading, setIsLoading } = useLoading();
  const { isAccounts } = useAuth();
  const readOnlyRole = isAccounts();
  const [rawOrders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [openDocumentsModal, setOpenDocumentsModal] = useState(false);
  // Documents hub: 0 = Documents, 1 = Send for signature, 2 = Booking Confirmation
  const [hubTab, setHubTab] = useState(0);
  const [signPreselect, setSignPreselect] = useState([]); // ticked customs docs (file names or keys)
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [trackerKey, setTrackerKey] = useState(0);
  const SIGNABLE_DOCS = [
    "3rd Party Shipper Undertaking for ANF.pdf",
    "3rd Party Shipper Indemnity for each order format.pdf",
    "Dubai Letter of Idemnity for Customs.pdf",
    "Karachi Govt. Customs Stamp paper undertaking format.pdf",
    "Karachi, Undertaking for Customs, Each sender should give.pdf",
    "Receiver Undertaking for Dubai Customs.pdf",
    "Receiver Undertaking Dubai ANF.pdf",
    "Sender Undertaking for 3rd Party Shipper.pdf",
  ];
  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [error, setError] = useState(null);
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [loadingContainers, setLoadingContainers] = useState(false);
  const [assignmentError, setAssignmentError] = useState(null);
  const [selectedContainers, setSelectedContainers] = useState([]);
  const [assigning, setAssigning] = useState(false);

  const filterPlaces = useMemo(
    () =>
      (places || []).map((p) => ({ value: p.id.toString(), label: p.name })),
    [places],
  );

  const customersById = useMemo(() => {
    const map = new Map();
    (customers || []).forEach((c) => {
      if (c.zoho_id) map.set(String(c.zoho_id), c);
      if (c.id) map.set(String(c.id), c);
    });
    return map;
  }, [customers]);

  const orders = useMemo(
    () =>
      rawOrders.map((order) => {
        const ownerPrefix =
          order.sender_type === "sender" ? "sender" : "receiver";
        const ownerNameKey = `${ownerPrefix}_name`;
        const ownerId = order.selected_sender_owner;
        if (!ownerId || order[ownerNameKey]?.trim()) return order;
        const customer = customersById.get(String(ownerId));
        if (!customer) return order;
        return {
          ...order,
          [ownerNameKey]:
            customer.contact_name || customer.contact_persons?.[0]?.name || "",
          [`${ownerPrefix}_contact`]:
            customer.primary_phone ||
            customer.contact_persons?.[0]?.phone ||
            "",
          [`${ownerPrefix}_address`]:
            customer.zoho_notes || customer.billing_address || "",
          [`${ownerPrefix}_email`]:
            customer.email || customer.contact_persons?.[0]?.email || "",
          [`${ownerPrefix}_ref`]: customer.zoho_id || customer.ref || "",
          [`${ownerPrefix}_remarks`]:
            customer.zoho_notes || customer.system_notes || "",
        };
      }),
    [rawOrders, customersById],
  );

  const [filters, setFilters] = useState({
    status: "",
    partial: false,
    noTracking: false,
    multipleContainers: false,
    search: new URLSearchParams(window.location.search).get("search") || "",
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "info",
  });

  const [openModal, setOpenModal] = useState(false);
  const [assignments, setAssignments] = useState({});
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [hasActiveFilter, setHasActiveFilter] = useState(false);
  const [tempOrderId, setTempOrderId] = useState(null);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [selectAllFiltered, setSelectAllFiltered] = useState(false);
  const selectAllFilteredRef = useRef(false);
  const lastQueryRef = useRef({
    status: "",
    search: "",
    partial: false,
    noTracking: false,
    multipleContainers: false,
  });
  const [openAssignModal, setOpenAssignModal] = useState(false);
  const [containers, setContainers] = useState([]);
  const [selectedContainer, setSelectedContainer] = useState("");

  const [openDirectAssign, setOpenDirectAssign] = useState(false);
  const [directSelectedContainers, setDirectSelectedContainers] =
    useState(null);

  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [selectedOrderForUpdate, setSelectedOrderForUpdate] = useState(null);
  const [selectedReceiverForUpdate, setSelectedReceiverForUpdate] =
    useState(null);
  const [
    selectedReceiverForUpdateDetails,
    setSelectedReceiverForUpdateDetails,
  ] = useState(null);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedEta, setSelectedEta] = useState("");
  const [selectedCid, setSelectedCid] = useState("");
  const [etaSaving, setEtaSaving] = useState(false);
  const [updateMenuAnchor, setUpdateMenuAnchor] = useState(null);

  const [openCollectionsModal, setOpenCollectionsModal] = useState(false);
  const [collectionsOrder, setCollectionsOrder] = useState(null);

  const [actionMenuAnchor, setActionMenuAnchor] = useState(null);
  const [actionMenuOrder, setActionMenuOrder] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);

  const [docTab, setDocTab] = useState(0);
  const [activeDocKey, setActiveDocKey] = useState(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [activeOrderData, setActiveOrderData] = useState(null);
  const printFrameRef = useRef(null);
  const [mblVariant, setMblVariant] = useState("original");
  const [hblCustomText, setHblCustomText] = useState("");

  const toLocalISO = (v) => {
    if (!v) return "";
    const d = v instanceof Date ? v : new Date(v);
    if (isNaN(d.getTime())) return "";
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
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

  const getCurrentEta = () => {
    const d = selectedReceiverForUpdateDetails;
    const cd = selectedCid
      ? d?.containerDetails?.find((c) => c.container.cid === selectedCid)
      : null;
    return cd?.eta || d?.trackingEta || d?.eta;
  };

  const toDateInput = (v) => toLocalISO(v);

  const calcEtaForStatus = (statusName) => {
    const matched = (statuses || []).find((s) => s.order_status === statusName);
    if (matched?.days_offset == null) return "";
    const d = new Date();
    d.setDate(d.getDate() + matched.days_offset);
    const calc = toLocalISO(d);
    const { min, max } = etaBounds(getCurrentEta());
    return calc < min ? min : calc > max ? max : calc;
  };

  const handleOpenActionMenu = (e, order) => {
    e.preventDefault();
    e.stopPropagation();

    setActionMenuOrder(order);
    setMenuPosition({
      top: e.clientY,
      left: e.clientX,
    });
  };

  const handleCloseActionMenu = () => {
    setMenuPosition(null);
    setActionMenuOrder(null);
  };

  const handleStatusUpdate = (orderId, order) => {
    if (readOnlyRole) return;
    setSelectedCid("");
    setSelectedOrderForUpdate(orderId);
    setSelectedReceiverForUpdateDetails(null);
    setSelectedEta("");
    if (orderId && orderId.length) {
      const firstRec = orderId[0];
      setSelectedReceiverForUpdate(firstRec);
      setSelectedStatus(firstRec.status || "Received for Shipment");
    }
    setOpenStatusDialog(true);
  };

  const handleCloseStatusDialog = () => {
    setSelectedCid("");
    setOpenStatusDialog(false);
    setSelectedOrderForUpdate(null);
    setSelectedReceiverForUpdate(null);
    setSelectedReceiverForUpdateDetails(null);
    setSelectedStatus("");
    setSelectedEta("");
  };

  const handleStatusChange = (event) => {
    const value = event.target.value;
    setSelectedStatus(value);
    const calculated = calcEtaForStatus(value);
    if (calculated) setSelectedEta(calculated);
  };

  const handleReceiverChange = (event) => {
    setSelectedCid("");
    const recId = event.target.value;
    const rec = selectedOrderForUpdate?.receivers?.find((r) => r.id === recId);
    setSelectedReceiverForUpdate(rec);
    setSelectedReceiverForUpdateDetails(null);
    setSelectedStatus(rec?.status || "Received for Shipment");
    setSelectedEta("");
  };

  const handleShippingChange = (event) => {
    const recId = event.target.value;
    const rec = selectedReceiverForUpdate?.shippingdetails?.find(
      (r) => r.itemRef === recId,
    );
    setSelectedReceiverForUpdateDetails(rec);
    const cds = rec?.containerDetails || [];
    if (cds.length === 1) {
      setSelectedCid(cds[0].container.cid);
      setSelectedStatus(cds[0].item_status || rec?.status || selectedStatus);
      setSelectedEta(toDateInput(cds[0].eta || rec?.trackingEta || rec?.eta));
      return;
    }
    setSelectedCid("");
    if (rec?.status) setSelectedStatus(rec.status);
    setSelectedEta(toDateInput(rec?.trackingEta || rec?.eta));
  };

  const handleContainerChange = (event) => {
    const cid = event.target.value;
    setSelectedCid(cid);
    const cd = selectedReceiverForUpdateDetails?.containerDetails?.find(
      (c) => c.container.cid === cid,
    );
    if (cd?.item_status) setSelectedStatus(cd.item_status);
    setSelectedEta(
      toDateInput(cd?.eta || selectedReceiverForUpdateDetails?.eta),
    );
  };

  const handleCopyContainer = async (containerNumber) => {
    try {
      await navigator.clipboard.writeText(containerNumber);

      setSnackbar({
        open: true,
        message: `Copied: ${containerNumber}`,
        severity: "success",
      });
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const handleConfirmStatusUpdate = async () => {
    if (selectedItemDelivered) return;
    if (
      !selectedOrderForUpdate ||
      !selectedReceiverForUpdate ||
      !selectedStatus
    )
      return;

    setIsLoading(true);

    try {
      await api.put(
        `/api/orders/${selectedOrderForUpdate.id}/receivers/${selectedReceiverForUpdate.id}/items/${selectedReceiverForUpdateDetails.itemRef}/status`,
        {
          status: selectedStatus,
          itemRefs: [selectedReceiverForUpdateDetails.itemRef],
          cid: selectedCid || null,
        },
      );
      setSnackbar({
        open: true,
        message: `Status updated to "${selectedStatus}" successfully!`,
        severity: "success",
      });
      fetchOrders();
    } catch (err) {
      setSnackbar({
        open: true,
        message:
          err.response?.data?.details ||
          err.response?.message ||
          "Failed to update status",
        severity: "error",
      });
      console.error("Error updating status:", err);
    } finally {
      setIsLoading(false);
      handleCloseStatusDialog();
    }
  };

  const handleUpdateEta = async () => {
    if (
      !selectedOrderForUpdate ||
      !selectedReceiverForUpdateDetails?.itemRef ||
      !selectedEta
    ) {
      setSnackbar({
        open: true,
        message: "Select an item and an ETA first",
        severity: "warning",
      });
      return;
    }
    setEtaSaving(true);
    try {
      await api.put(
        `/api/orders/${selectedOrderForUpdate.id}/items/${selectedReceiverForUpdateDetails.itemRef}/eta`,
        { eta: selectedEta, cid: selectedCid || null },
      );
      setSnackbar({
        open: true,
        message: "ETA updated successfully!",
        severity: "success",
      });
      handleCloseStatusDialog();
      fetchOrders();
    } catch (err) {
      setSnackbar({
        open: true,
        message:
          err.response?.data?.details ||
          err.response?.data?.message ||
          "Failed to update ETA",
        severity: "error",
      });
    } finally {
      setEtaSaving(false);
    }
  };

  const handleUpdateStatusAndEta = async () => {
    if (selectedItemDelivered) return;
    if (
      !selectedOrderForUpdate ||
      !selectedReceiverForUpdate ||
      !selectedReceiverForUpdateDetails?.itemRef ||
      !selectedStatus ||
      !selectedEta
    ) {
      setSnackbar({
        open: true,
        message: "Select an item, a status and an ETA first",
        severity: "warning",
      });
      return;
    }
    const itemRef = selectedReceiverForUpdateDetails.itemRef;
    setIsLoading(true);
    let statusDone = false;
    try {
      await api.put(
        `/api/orders/${selectedOrderForUpdate.id}/receivers/${selectedReceiverForUpdate.id}/items/${itemRef}/status`,
        {
          status: selectedStatus,
          itemRefs: [itemRef],
          cid: selectedCid || null,
        },
      );
      statusDone = true;
      await api.put(
        `/api/orders/${selectedOrderForUpdate.id}/items/${itemRef}/eta`,
        { eta: selectedEta, cid: selectedCid || null },
      );
      setSnackbar({
        open: true,
        message: `Status updated to "${selectedStatus}" and ETA updated!`,
        severity: "success",
      });
    } catch (err) {
      const msg =
        err.response?.data?.details ||
        err.response?.data?.message ||
        "Failed to update";
      setSnackbar({
        open: true,
        message: statusDone ? `Status updated, but ETA failed: ${msg}` : msg,
        severity: statusDone ? "warning" : "error",
      });
      console.error("Error updating status + ETA:", err);
    } finally {
      setIsLoading(false);
      handleCloseStatusDialog();
      fetchOrders();
    }
  };

  const handleNotify = async () => {
    if (
      !selectedOrderForUpdate ||
      !selectedReceiverForUpdate ||
      !selectedStatus
    )
      return;
    setIsLoading(true);
    try {
      await api.post(`/api/orders/${selectedOrderForUpdate.id}/notify`, {
        status: selectedStatus,
        itemRefs: [selectedReceiverForUpdateDetails.itemRef],
        notifyClient: true,
        notifyParties: true,
      });
      setSnackbar({
        open: true,
        message: `Notifications queued for status "${selectedStatus}".`,
        severity: "success",
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message:
          err.response?.data?.details ||
          err.response?.message ||
          "Failed to queue notifications",
        severity: "error",
      });
      console.error("Error triggering notifications:", err);
    } finally {
      setIsLoading(false);
      handleCloseStatusDialog();
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(0);
  };

  const fetchOrders = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const params = {
        status: "",
        search: "",
        page: page + 1,
        limit: rowsPerPage,
        includeContainer: true,
      };

      if (filters.status?.trim()) {
        params.status = filters.status.trim();
      }

      if (filters.partial) {
        params.partial = "true";
      }

      if (filters.noTracking) {
        params.noTracking = "true";
      }

      if (filters.multipleContainers) {
        params.multipleContainers = "true";
      }

      if (filters.search?.trim()) {
        params.search = filters.search.trim();
      }

      const response = await api.get("/api/orders", { params });

      const nextQuery = {
        status: params.status || "",
        search: params.search || "",
        partial: !!params.partial,
        noTracking: !!params.noTracking,
        multipleContainers: !!params.multipleContainers,
      };
      const filtersChanged =
        JSON.stringify(nextQuery) !== JSON.stringify(lastQueryRef.current);
      lastQueryRef.current = nextQuery;
      setHasActiveFilter(
        !!(
          nextQuery.status ||
          nextQuery.search ||
          nextQuery.partial ||
          nextQuery.noTracking ||
          nextQuery.multipleContainers
        ),
      );

      const ordersData =
        response.data.data || response.data.orders || response.data || [];
      if (filtersChanged) {
        selectAllFilteredRef.current = false;
        setSelectAllFiltered(false);
        setSelectedOrders([]);
      } else if (selectAllFilteredRef.current) {
        setSelectedOrders(ordersData.map((o) => o.id));
      }
      const totalCount =
        response.data.pagination.total ||
        response.data.pagination.count ||
        response.data.pagination.totalCount ||
        0;
      setOrders(ordersData);
      setTotal(totalCount);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to fetch orders");
      setSnackbar({
        open: true,
        message:
          err.response?.data?.error || err.message || "Failed to fetch orders",
        severity: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const refreshOrdersSilently = async () => {
    try {
      const params = {
        status: filters.status?.trim() || "",
        search: filters.search?.trim() || "",
        partial: filters.partial ? "true" : "",
        noTracking: filters.noTracking ? "true" : "",
        multipleContainers: filters.multipleContainers ? "true" : "",
        page: page + 1,
        limit: rowsPerPage,
        includeContainer: true,
      };
      const response = await api.get("/api/orders", { params });
      const ordersData =
        response.data.data || response.data.orders || response.data || [];
      setOrders(ordersData);
    } catch (err) {
      console.error("Silent refresh failed:", err);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [
    page,
    rowsPerPage,
    filters.status,
    filters.partial,
    filters.noTracking,
    filters.multipleContainers,
  ]);

  const [openFilterModal, setOpenFilterModal] = useState(false);
  const [filterDraft, setFilterDraft] = useState({
    partial: false,
    noTracking: false,
    multipleContainers: false,
  });
  const FILTER_OPTIONS = [
    {
      key: "partial",
      label: "Partially Collected",
      hint: "Some packages collected, some still left",
      color: "#f58220",
      bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff4e8"),
    },
    {
      key: "noTracking",
      label: "No Tracking ID",
      hint: "Orders that have no tracking ID yet",
      color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
      bg: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4"),
    },
    {
      key: "multipleContainers",
      label: "Multiple Containers",
      hint: "Orders loaded in more than one container",
      color: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
      bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    },
  ];
  const activeFilterCount = FILTER_OPTIONS.filter((f) => filters[f.key]).length;
  const openFilters = () => {
    setFilterDraft({
      partial: !!filters.partial,
      noTracking: !!filters.noTracking,
      multipleContainers: !!filters.multipleContainers,
    });
    setOpenFilterModal(true);
  };
  const applyFilters = () => {
    setFilters((prev) => ({ ...prev, ...filterDraft }));
    setPage(0);
    setOpenFilterModal(false);
  };
  const resetFilters = () => {
    setFilters((prev) => ({
      ...prev,
      partial: false,
      noTracking: false,
      multipleContainers: false,
    }));
    setPage(0);
    setOpenFilterModal(false);
  };

  const [openSync, setOpenSync] = useState(false);
  const [syncFileName, setSyncFileName] = useState("");
  const [syncRows, setSyncRows] = useState([]);
  const [syncParseError, setSyncParseError] = useState("");
  const [syncRunning, setSyncRunning] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  const normHeader = (v) =>
    String(v ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9#]/g, "");

  const handleSyncFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSyncFileName(file.name);
    setSyncRows([]);
    setSyncResult(null);
    setSyncParseError("");
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheetName =
        wb.SheetNames.find((n) => n.trim().toLowerCase() === "orders") ||
        wb.SheetNames[0];
      const grid = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], {
        header: 1,
        raw: false,
        defval: "",
      });

      let headerIdx = -1;
      let refCol = -1;
      let orderCol = -1;
      for (let i = 0; i < Math.min(grid.length, 15); i++) {
        const cells = grid[i].map(normHeader);
        const r = cells.findIndex((c) => c === "refid");
        const o = cells.findIndex((c) => c === "order#" || c === "order");
        if (r !== -1 && o !== -1) {
          headerIdx = i;
          refCol = r;
          orderCol = o;
          break;
        }
      }
      if (headerIdx === -1) {
        setSyncParseError(
          `Could not find "Ref ID" and "Order #" columns in sheet "${sheetName}".`,
        );
        return;
      }

      const seen = new Set();
      const rows = [];
      grid.slice(headerIdx + 1).forEach((row) => {
        const refId = String(row[refCol] ?? "")
          .trim()
          .toUpperCase();
        const orderNo = String(row[orderCol] ?? "")
          .trim()
          .toUpperCase();
        if (!refId || !orderNo) return;
        const k = `${refId}|${orderNo}`;
        if (seen.has(k)) return;
        seen.add(k);
        rows.push({ refId, orderNo });
      });
      if (!rows.length) {
        setSyncParseError("No rows with both Ref ID and Order # were found.");
        return;
      }
      setSyncRows(rows);
    } catch (err) {
      console.error("Sync file parse failed:", err);
      setSyncParseError("Could not read the file. Use .xlsx or .csv.");
    }
  };

  const baseOfOrderNo = (no) => {
    const m = /^(\d+)([A-Z])?$/.exec(no);
    return m ? m[1] : no;
  };

  const runTrackingSync = async () => {
    if (!syncRows.length) return;
    setSyncRunning(true);
    setSyncResult(null);
    try {
      const byBase = new Map();
      syncRows.forEach((r) => {
        const b = baseOfOrderNo(r.orderNo);
        if (!byBase.has(b)) byBase.set(b, []);
        byBase.get(b).push(r);
      });
      const chunks = [];
      let cur = [];
      byBase.forEach((rows) => {
        if (cur.length + rows.length > 1000 && cur.length) {
          chunks.push(cur);
          cur = [];
        }
        cur.push(...rows);
      });
      if (cur.length) chunks.push(cur);

      const total = {
        updated: 0,
        unchanged: 0,
        mapInserted: 0,
        mapUpdated: 0,
        unmatched: [],
        conflicts: [],
      };
      for (const rows of chunks) {
        const { data } = await api.post("/api/orders/tracking-sync", { rows });
        total.updated += data.updated || 0;
        total.unchanged += data.unchanged || 0;
        total.mapInserted += data.mapInserted || 0;
        total.mapUpdated += data.mapUpdated || 0;
        total.unmatched.push(...(data.unmatched || []));
        total.conflicts.push(...(data.conflicts || []));
      }
      setSyncResult(total);
      fetchOrders();
    } catch (err) {
      console.error("Tracking sync failed:", err);
      setSnackbar({
        open: true,
        message:
          err.response?.data?.details ||
          err.response?.data?.message ||
          "Tracking ID sync failed",
        severity: "error",
      });
    } finally {
      setSyncRunning(false);
    }
  };

  const handleCloseSync = () => {
    if (syncRunning) return;
    setOpenSync(false);
    setSyncFileName("");
    setSyncRows([]);
    setSyncResult(null);
    setSyncParseError("");
  };

  const handleClearSearch = async () => {
    setFilters({
      status: "",
      partial: false,
      noTracking: false,
      multipleContainers: false,
      search: "",
    });

    setPage(0);
    window.location.assign(window.location.pathname);
  };

  // New customers with no order yet: open the hub straight on Booking Confirmation.
  const openBookingHub = () => {
    setTempOrderId(null);
    setDocuments([]);
    setActiveDocKey(null);
    setActiveOrderData(null);
    setSignPreselect([]);
    setHubTab(2);
    setOpenDocumentsModal(true);
  };

  const handleDocuments = async (orderId) => {
    setHubTab(0);
    setSignPreselect([]);
    setTempOrderId(orderId);
    setDocumentsLoading(true);
    setOpenDocumentsModal(true);
    setActiveDocKey(null);
    setSelectedCompanyId("");
    setActiveOrderData(null);
    setHblCustomText("");

    try {
      const { data } = await api.get(`/api/orders/pdf-data/${orderId}`);
      const normalizedData = {
        ...data,
        sender_name: data.sender?.name || data.sender_name || "",
        sender_contact: data.sender?.contact || data.sender_contact || "",
        sender_address: formatAddress(
          data.sender?.address || data.sender_address || "",
        ),
        receivers: data.receivers?.map((r) => ({
          ...r,
          receiverAddress: formatAddress(r.receiverAddress),
        })),
        sender_email: data.sender?.email || data.sender_email || "",
        sender_ref: data.sender?.ref || data.sender_ref || "",
        sender_cnic: data.sender?.cnic || data.sender_cnic || "",
        sender_passport_number:
          data.sender?.passportNumber || data.sender_passport_number || "",
        sender_trade_license:
          data.sender?.tradeLicense || data.sender_trade_license || "",
        sender_emirates_id:
          data.sender?.emiratesId || data.sender_emirates_id || "",
        sender_kyc_approved:
          data.sender?.kycApproved ?? data.sender_kyc_approved ?? false,
        sender_kyc_name: data.sender?.name || data.sender_name || "",
        sender_signature_url:
          data.sender?.signatureUrl || data.sender_signature_url || "",
      };

      const mblList = (
        await Promise.all(
          (data.mbl_consignment_ids || []).map((cid) =>
            api
              .get(`/api/orders/consignment-mbl/${cid}`)
              .then((r) => r.data)
              .catch((e) => {
                console.error("MBL fetch failed", cid, e);
                return null;
              }),
          ),
        )
      ).filter(Boolean);
      setActiveOrderData({ ...normalizedData, mblList });
    } catch (err) {
      console.error("Error fetching order data for preview:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.error || "Failed to load order data",
        severity: "error",
      });
    } finally {
      setDocumentsLoading(false);
    }
  };

  const handleCloseDocumentsModal = () => {
    setOpenDocumentsModal(false);
    setHubTab(0);
    setSignPreselect([]);
    setDocuments([]);
    setTempOrderId(null);
    setActiveDocKey(null);
    setSelectedCompanyId("");
    setActiveOrderData(null);
  };

  const getPlaceName = (placeId) => {
    if (!placeId) return "-";
    const place = filterPlaces.find((p) => p.value === placeId.toString());
    return place ? place.label : placeId;
  };

  const getPlacePort = (placeId) => {
    if (!placeId) return "-";
    const key = String(placeId).trim().toLowerCase();
    const place = (places || []).find(
      (p) =>
        String(p.id) === String(placeId) ||
        String(p.name || "")
          .trim()
          .toLowerCase() === key,
    );
    if (!place) return placeId;
    return place.port?.trim() || place.name;
  };

  const handleReceiverAction = (receiver) => {
    alert(`Editing receiver: ${receiver.receiver_name}`);
  };
  const HorizontalKeyValue = ({ data, spacing = 3 }) => (
    <Grid container spacing={spacing}>
      {Object.entries(data).map(([key, value]) => (
        <Grid item xs={12} sm={6} md={4} key={key}>
          <Box
            sx={{
              p: 2,
              border: (t) =>
                t.palette.mode === "dark"
                  ? "1px solid rgba(25,118,210,0.4)"
                  : "1px solid #e3f2fd",
              borderRadius: 2,
              bgcolor: "linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)",
              transition: "all 0.3s ease",
              "&:hover": {
                boxShadow: "0 4px 12px rgba(245, 130, 32, 0.15)",
                transform: "translateY(-2px)",
                borderColor: "#f58220",
              },
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{
                textTransform: "uppercase",
                fontWeight: "bold",
                fontSize: "0.75rem",
                mb: 0.5,
              }}
            >
              {key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
            </Typography>
            <Typography
              variant="body2"
              fontWeight="bold"
              color="text.primary"
              sx={{ fontSize: "1rem" }}
            >
              {value || "N/A"}
            </Typography>
          </Box>
        </Grid>
      ))}
    </Grid>
  );
  const handleUpdateReceiver = (updatedReceiver) => {
    setOrders((prevOrders) =>
      prevOrders.map(
        (order) =>
          order.receivers?.map((rec) =>
            rec.id === updatedReceiver.id
              ? { ...rec, ...updatedReceiver }
              : rec,
          ) || order.receivers,
      ),
    );
  };

  const containersCache = useRef({ data: null, at: 0 });
  const loadContainers = async (force) => {
    const cache = containersCache.current;
    if (!force && cache.data && Date.now() - cache.at < 60 * 1000) {
      return cache.data;
    }
    const response = await api.get("/api/containers");
    cache.data = response.data.data || [];
    cache.at = Date.now();
    return cache.data;
  };

  const fetchContainers = async (force = true) => {
    if (loadingContainers) return;
    setLoadingContainers(true);
    setAssignmentError(null);
    try {
      const availableContainers = await loadContainers(force !== false);
      setContainers(availableContainers);
    } catch (err) {
      console.error("Error fetching containers:", err);
      setAssignmentError(
        'Failed to fetch containers. Please check the backend query for table "cm".',
      );
      setSnackbar({
        open: true,
        message: "Failed to fetch containers",
        severity: "error",
      });
    } finally {
      setLoadingContainers(false);
    }
  };
  const fetchOrderDetails = async (orderId) => {
    setModalLoading(true);
    setModalError(null);
    try {
      const response = await api.get(`/api/orders/${orderId}`);
      setSelectedOrder(response.data);
    } catch (err) {
      console.error("Error fetching order details:", err);
      setModalError(
        err.response?.data?.error ||
          err.message ||
          "Failed to fetch order details",
      );
      setSnackbar({
        open: true,
        message:
          err.response?.data?.error ||
          err.message ||
          "Failed to fetch order details",
        severity: "error",
      });
    } finally {
      setModalLoading(false);
    }
  };
  const handleClick = (id) => {
    // Unticking a single row means it is no longer "everything"
    if (selectAllFilteredRef.current) {
      selectAllFilteredRef.current = false;
      setSelectAllFiltered(false);
    }
    const selectedIndex = selectedOrders.indexOf(id);
    let newSelected = [...selectedOrders];
    if (selectedIndex === -1) {
      newSelected.push(id);
    } else {
      newSelected.splice(selectedIndex, 1);
    }
    setSelectedOrders(newSelected);
  };
  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      selectAllFilteredRef.current = true;
      setSelectAllFiltered(true);
      setSelectedOrders(orders.map((n) => n.id));
      return;
    }
    selectAllFilteredRef.current = false;
    setSelectAllFiltered(false);
    setSelectedOrders([]);
  };
  const isSelected = (id) => selectedOrders.indexOf(id) !== -1;
  const handleAssign = async (assignments) => {
    if (!assignments || Object.keys(assignments).length === 0) {
      setSnackbar({
        open: true,
        message: "No valid assignments provided.",
        severity: "warning",
      });
      return;
    }

    let hasValid = false;
    Object.values(assignments).forEach((orderAssign) => {
      Object.values(orderAssign).forEach((recAssign) => {
        Object.values(recAssign).forEach((detail) => {
          const qty = parseInt(detail.qty, 10);
          const assignedWeight = parseFloat(
            detail.totalAssignedWeight ?? detail.weight ?? 0,
          );

          if (
            qty > 0 &&
            assignedWeight > 0 &&
            Array.isArray(detail.containers) &&
            detail.containers.length > 0 &&
            detail.orderItemId
          ) {
            hasValid = true;
          }
        });
      });
    });

    if (!hasValid) {
      setSnackbar({
        open: true,
        message:
          "Please assign qty > 0, weight > 0, containers, and orderItemId to at least one detail.",
        severity: "warning",
      });
      return;
    }

    const cleanAssignments = {};
    Object.entries(assignments).forEach(([orderIdStr, orderAssign]) => {
      const cleanOrder = {};
      Object.entries(orderAssign).forEach(([recIdStr, recAssign]) => {
        const cleanRec = {};
        Object.entries(recAssign).forEach(([idxStr, detail]) => {
          if (!detail.orderItemId) {
            console.warn(`Skipping detail ${idxStr}: missing orderItemId`);
            return;
          }

          const containers = (detail.containers || [])
            .map((cid) => parseInt(cid, 10))
            .filter((cid) => !isNaN(cid));

          const qty = parseInt(detail.qty, 10);
          const weightKg = parseFloat(
            detail.totalAssignedWeight ?? detail.weight ?? 0,
          );

          if (qty > 0 && weightKg > 0 && containers.length > 0) {
            cleanRec[idxStr] = {
              orderItemId: parseInt(detail.orderItemId),
              qty,
              totalAssignedWeight: weightKg,
              containers,
              loadingDate: detail.loadingDate || null,
            };
          }
        });

        if (Object.keys(cleanRec).length > 0) {
          cleanOrder[recIdStr] = cleanRec;
        }
      });

      if (Object.keys(cleanOrder).length > 0) {
        cleanAssignments[orderIdStr] = cleanOrder;
      }
    });

    if (Object.keys(cleanAssignments).length === 0) {
      setSnackbar({
        open: true,
        message: "No valid assignments after cleaning.",
        severity: "warning",
      });
      return;
    }

    try {
      const res = await api.post("/api/orders/assign-container", {
        assignments: cleanAssignments,
      });

      const { success, message, updatedOrders, tracking } = res.data;

      if (success) {
        setSnackbar({
          open: true,
          message:
            message ||
            `Assigned successfully (${tracking?.length || 0} receivers)`,
          severity: "success",
        });

        fetchContainers();
        fetchOrders();

        setSelectedOrders([]);
        setSelectedContainer("");
      } else {
        throw new Error(message || "Assignment failed");
      }
    } catch (err) {
      console.error("Assignment error:", err);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.details ||
        err.message ||
        "Failed to assign containers";
      setSnackbar({ open: true, message: msg, severity: "error" });
    }
  };

  const onUpdateAssignedQty = (receiverId, newQty) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) => ({
        ...order,
        receivers: order.receivers?.map((rec) =>
          rec.id === receiverId ? { ...rec, qty_delivered: newQty } : rec,
        ),
      })),
    );
  };
  const onRemoveContainers = (receiverId) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) => ({
        ...order,
        receivers: order.receivers?.map((rec) =>
          rec.id === receiverId ? { ...rec, containers: [] } : rec,
        ),
      })),
    );
  };

  // Exports are never split by pagination:
  //   "selected" -> only the rows ticked in the table
  //   "filtered" -> every order matching the active filters (all of them,
  //                 e.g. 50 results = 50 rows, not just the visible page)
  //   "all"      -> every order from the first to the latest (no filters)
  // One API call returns all the data.
  const exportOrders = async (mode = "filtered") => {
    setExportMenuAnchor(null);
    if (total === 0) {
      setSnackbar({
        open: true,
        message: "No orders to export",
        severity: "warning",
      });
      return;
    }
    setExporting(true);
    try {
      const payload =
        mode === "all" ? { filters: {} } : { filters: lastQueryRef.current };
      if (mode === "selected") payload.ids = [...selectedOrders];

      const { data } = await api.post("/api/orders/export", payload);

      if (!data?.total) {
        setSnackbar({
          open: true,
          message: "No orders found to export",
          severity: "warning",
        });
        return;
      }

      const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("en-GB") : "");
      const ordersRows = (data.orders || []).map((r) => ({
        ...r,
        "Created At": fmtDateTime(r["Created At"]),
        "Place of Loading": getPlaceName(r["Place of Loading"]),
        "Place of Delivery": getPlaceName(r["Place of Delivery"]),
        "Final Destination": getPlaceName(r["Final Destination"]),
      }));
      const itemsRows = data.items || [];
      const assignmentRows = (data.assignments || []).map((r) => ({
        ...r,
        "Assigned At": fmtDateTime(r["Assigned At"]),
      }));

      const TITLE = "Royal Gulf Shipping and Logistics (Consolidate)";
      const titleStyle = {
        font: { bold: true, sz: 16, color: { rgb: "0D6C6A" } },
        alignment: { horizontal: "left", vertical: "center" },
      };
      const headerStyle = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { patternType: "solid", fgColor: { rgb: "1F2937" } },
        alignment: { horizontal: "center", vertical: "center", wrapText: true },
      };

      const wb = XLSX.utils.book_new();
      const addSheet = (name, rows) => {
        const headers = rows.length ? Object.keys(rows[0]) : ["No data"];
        const ws = XLSX.utils.aoa_to_sheet([[TITLE], [], headers]);
        if (rows.length) {
          XLSX.utils.sheet_add_json(ws, rows, {
            origin: "A4",
            header: headers,
            skipHeader: true,
          });
        }

        const lastCol = headers.length - 1;
        ws["A1"].s = titleStyle;
        if (lastCol > 0) {
          ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } }];
        }
        headers.forEach((_, c) => {
          ws[XLSX.utils.encode_cell({ r: 2, c })].s = headerStyle;
        });

        ws["!cols"] = headers.map((h) => ({
          wch: Math.min(
            45,
            Math.max(
              h.length + 2,
              12,
              ...rows.slice(0, 200).map((r) => String(r[h] ?? "").length + 2),
            ),
          ),
        }));
        ws["!rows"] = [{ hpt: 30 }, {}, { hpt: 24 }];
        ws["!autofilter"] = {
          ref: XLSX.utils.encode_range({
            s: { r: 2, c: 0 },
            e: { r: 2 + rows.length, c: lastCol },
          }),
        };

        XLSX.utils.book_append_sheet(wb, ws, name);
      };

      addSheet("Orders", ordersRows);
      addSheet("Order Items", itemsRows);
      addSheet("Container Assignments", assignmentRows);

      XLSX.writeFile(
        wb,
        `orders-${new Date().toISOString().split("T")[0]}.xlsx`,
      );

      setSnackbar({
        open: true,
        message: `Successfully exported ${data.total} orders`,
        severity: "success",
      });
    } catch (err) {
      console.error("Error exporting orders:", err);
      setSnackbar({
        open: true,
        message:
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "Failed to export orders",
        severity: "error",
      });
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (openAssignModal) fetchContainers(false);
  }, [openAssignModal]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleEdit = (orderId) => {
    navigate(`/orders/${orderId}/edit/`, { state: { orderId } });
  };
  const handleView = (orderId) => {
    fetchOrderDetails(orderId);
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setSelectedOrder(null);
    setModalError(null);
  };
  const handleSnackbarClose = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const getLeastStatus = (productsSummary, statuses) => {
    if (!productsSummary.length) {
      return { label: "Created", count: 0, eta: null };
    }

    const rankMap = {};

    statuses.forEach((s, idx) => {
      rankMap[s.order_status] = idx;
    });

    const ranked = productsSummary.map((p) => {
      const status = p.shippingDetailStatus || "Created";

      return {
        status,
        rank: rankMap[status] ?? -1,
        eta: p.eta,
      };
    });

    const minRank = Math.min(...ranked.map((r) => r.rank));

    const leastGroup = ranked.filter((r) => r.rank === minRank);
    const lastInGroup = leastGroup[leastGroup.length - 1];
    return {
      label: lastInGroup.status,
      count: ranked.length,
      eta: lastInGroup.eta,
    };
  };

  const normalizeContainers = (containers) => {
    if (!containers) return [];
    if (typeof containers === "string") {
      return [containers.trim()];
    }
    if (Array.isArray(containers)) {
      return containers;
    }
    return [];
  };

  const handleDirectAssign = async () => {
    if (!directSelectedContainers || !selectedOrders.length) {
      setSnackbar({
        open: true,
        message: "Please select a container and at least one order.",
        severity: "warning",
      });
      return;
    }

    setAssigning(true);

    try {
      const status = (directSelectedContainers.current_status || "").trim();

      if (status !== "Available" && status !== "Assigned to Job") {
        throw new Error(
          `Container ${directSelectedContainers.container_number} cannot be assigned. Current status: ${status}`,
        );
      }

      const targets = [];

      for (const orderId of selectedOrders) {
        const order = orders.find((o) => o.id === orderId);

        if (!order?.receivers?.length) continue;

        for (const receiver of order.receivers) {
          if (!receiver?.id) continue;

          const details =
            receiver.shippingdetails || receiver.shippingDetails || [];

          details.forEach((detail, idx) => {
            targets.push({
              orderId: String(orderId),
              receiverId: String(receiver.id),
              detailIndex: String(idx),
              remainingQty: parseInt(detail.totalNumber || 0, 10),
            });
          });
        }
      }

      if (!targets.length) {
        throw new Error(
          "No receivers with remaining quantity found in selected orders",
        );
      }

      const containerId =
        directSelectedContainers.cid ||
        directSelectedContainers.container_number;

      if (!containerId) {
        throw new Error("Selected container is invalid");
      }

      const assignmentList = targets.map((target) => ({
        orderId: target.orderId,
        receiverId: target.receiverId,
        detailIndex: target.detailIndex,
        containerId: String(containerId),
        qty: target.remainingQty,
      }));

      const payload = {
        assignments: assignmentList,
        requestedOrderIds: selectedOrders.map(String),
        totalContainers: 1,
      };

      const response = await api.post(
        "/api/orders/assign-containers-batch",
        payload,
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Server rejected assignment");
      }

      const { updatedCount, updatedOrders = [], skipped = [] } = response.data;

      setSnackbar({
        open: true,
        message: `Container ${directSelectedContainers.container_number} assigned successfully.`,
        severity: "success",
      });

      if (skipped.length > 0) {
        setSnackbar({
          open: true,
          message: `${skipped.length} assignment(s) skipped.`,
          severity: "warning",
        });
      }

      await fetchContainers();
      await fetchOrders();
    } catch (err) {
      console.error("Direct assignment error:", err);

      let msg = err.message || "Failed to assign container";

      if (err.response?.data) {
        const { error, details, message, skipped } = err.response.data;

        msg = details || message || error || msg;

        if (skipped?.length) {
          msg += ` (${skipped.length} skipped)`;
        }
      }

      setSnackbar({
        open: true,
        message: msg,
        severity: "error",
      });
    } finally {
      setAssigning(false);
      setOpenDirectAssign(false);
      setDirectSelectedContainers(null);
    }
  };
  const handleOpenDirectAssign = async (tempData) => {
    setLoadingContainers(true);
    setAssignmentError(null);

    let orderIdRaw;

    if (Array.isArray(tempData) && tempData.length > 0) {
      orderIdRaw = tempData[0];
    } else if (
      typeof tempData === "number" ||
      (typeof tempData === "string" && !isNaN(Number(tempData)))
    ) {
      orderIdRaw = tempData;
    } else if (tempData && typeof tempData === "object") {
      orderIdRaw =
        tempData?.orderId ||
        tempData?.id ||
        tempData?.order_id ||
        tempData?.OrderId ||
        tempData?.orderID;
    }

    const orderId = Number(orderIdRaw);

    if (!orderIdRaw || isNaN(orderId) || orderId <= 0) {
      console.error("No valid orderId could be extracted from tempData:", {
        rawInput: tempData,
        extractedRaw: orderIdRaw,
        converted: orderId,
      });

      setSnackbar({
        open: true,
        message: "Cannot open assignment dialog — no valid order selected",
        severity: "error",
      });
      setLoadingContainers(false);
      return;
    }

    setTempOrderId(orderId);

    try {
      const allContainers = await loadContainers(false);

      const selectedOrderObjects = orders.filter((o) =>
        selectedOrders.includes(o.id),
      );

      const placeIds = [
        ...new Set(
          selectedOrderObjects.map((o) => o.place_of_loading).filter(Boolean),
        ),
      ];

      const placeNames = places
        .filter((p) => placeIds.includes(p.id))
        .map((p) => p.name);

      const availableContainers = allContainers.filter((c) => {
        const status =
          c.current_status === "Available" ||
          c.current_status === "Assigned to Job";

        const location = placeNames.includes(c.location);

        return status && location;
      });

      setContainers(availableContainers);
    } catch (err) {
      console.error("Error fetching containers:", err);
      setAssignmentError("Failed to fetch containers.");
      setSnackbar({
        open: true,
        message: "Failed to fetch containers",
        severity: "error",
      });
    } finally {
      setLoadingContainers(false);
      setOpenDirectAssign(true);
    }
  };
  const handleCloseDirectAssign = () => {
    setOpenDirectAssign(false);
    setDirectSelectedContainers(null);
  };

  const parseSummaryToList = (receivers, order) => {
    if (!receivers || !Array.isArray(receivers)) return [];
    return receivers;
  };

  const parseSummaryToListTwo = (receivers, order) => {
    if (!receivers || !Array.isArray(receivers)) return [];

    const containerList = [];

    receivers.forEach((rec) => {
      if (rec.shippingdetails && Array.isArray(rec.shippingdetails)) {
        rec.shippingdetails.forEach((detail) => {
          if (
            detail.containerDetails &&
            Array.isArray(detail.containerDetails)
          ) {
            detail.containerDetails.forEach((containerDetail) => {
              if (containerDetail.container && containerDetail.status) {
                containerList.push({
                  primary: `${containerDetail.container.container_number} (${rec.receiver_name || "Unnamed Receiver"})`,
                  status: containerDetail.status,
                  receiverId: rec.id,
                  shippingDetailId: detail.id,
                  containerNumber: containerDetail.container.container_number,
                });
              }
            });
          }
        });
      }
    });

    return containerList;
  };

  const PrettyList = ({ receivers, title }) => {
    return (
      <Card
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 2,
          border: "1px solid",
          borderColor: "divider",
          backgroundColor: (t) =>
            t.palette.mode === "dark" ? "#243044" : "#fafafa",
          width: 600,
          boxShadow: "none",
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              pb: 1,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{ fontWeight: "bold", color: "#f58220" }}
            >
              {title}
            </Typography>
            <Chip
              label={`(${receivers?.length || 0})`}
              size="small"
              color="primary"
              variant="outlined"
              sx={{
                fontSize: "0.7rem",
                height: 20,
                "& .MuiChip-label": { px: 0.5 },
              }}
            />
          </Box>

          <Stack spacing={1} sx={{ maxHeight: "auto", overflow: "auto" }}>
            {receivers?.length > 0 ? (
              receivers.map((receiver, rIdx) => (
                <Card
                  key={rIdx}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: 1.5,
                    border: "1px solid",
                    borderColor: "divider",
                    backgroundColor: "background.paper",
                    boxShadow: "none",
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight="medium" noWrap>
                        {receiver.receiverName || "Unnamed Receiver"}
                      </Typography>
                    </Box>
                    <StatusChip
                      status={receiver.status}
                      size="small"
                      height={18}
                    />
                  </Stack>

                  <Divider sx={{ mt: 1 }} />

                  {receiver.shippingdetails?.length > 0 ? (
                    receiver.shippingdetails.map((item, sIdx) => (
                      <Box key={sIdx} sx={{ mt: 1, pl: 1 }}>
                        <Box sx={{ flexDirection: "column" }}>
                          <Typography variant="body2" fontWeight="bold">
                            {item.category || "Unknown Category"} -{" "}
                            {item.subcategory || "Unknown Subcategory"} (
                            {item.type || "Unknown Type"}) Total:{" "}
                            {item.totalNumber ?? 0}, Weight: {item.weight ?? 0}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Qty Total Assigned:{" "}
                            {Math.max(
                              0,
                              parseInt(item.totalNumber || 0) -
                                parseInt(item.remainingItems || 0),
                            ).toLocaleString()}{" "}
                            / Remaining Items:{" "}
                            {parseInt(
                              item.remainingItems || 0,
                            ).toLocaleString()}
                          </Typography>
                        </Box>
                        {item.containerDetails?.length > 0 ? (
                          <Stack
                            direction="row"
                            justifyContent={"space-between"}
                            alignItems={"center"}
                            display={"flex"}
                            spacing={1}
                            sx={{
                              justifyContent: "space-between",
                              flexWrap: "wrap",
                            }}
                          >
                            {item.containerDetails.map((c, cIdx) => (
                              <div
                                style={{
                                  marginTop: 5,
                                  flexDirection: "row",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  alignSelf: "center",
                                  flex: 1,
                                  display: "flex",
                                }}
                              >
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                  }}
                                >
                                  <Chip
                                    key={cIdx}
                                    label={`${c.container.container_number} - ${c.assign_total_box} boxes (${c.assign_weight} kg)`}
                                    size="large"
                                    color="secondary"
                                    variant="outlined"
                                    sx={{ marginBottom: 2 }}
                                  />

                                  <Tooltip
                                    title="Copy Container Number"
                                    sx={{ marginBottom: 2 }}
                                  >
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        handleCopyContainer(
                                          c.container.container_number,
                                        )
                                      }
                                    >
                                      <ContentCopyIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                                <Chip
                                  label={`${etaLabelFor(c.item_status || item.status)}: ${fmtEtaDMY(c.eta || item.trackingEta) || "N/A"}`}
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: "0.65rem",
                                    backgroundColor: "#00695c",
                                    color: "#fff",
                                  }}
                                />
                              </div>
                            ))}
                          </Stack>
                        ) : (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                          >
                            No containers assigned
                          </Typography>
                        )}
                      </Box>
                    ))
                  ) : (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 1 }}
                    >
                      No shipping details
                    </Typography>
                  )}

                  {receiver.drop_off_details?.length > 0 && (
                    <Box sx={{ mt: 1, pl: 1 }}>
                      <Typography variant="body2" fontWeight="medium">
                        Drop Off Details:
                      </Typography>
                      {receiver.drop_off_details.map((dod, dIdx) => (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          key={dIdx}
                          display="block"
                        >
                          {dod.drop_method} - {dod.dropoff_name} (
                          {dod.drop_off_mobile}) on {dod.drop_date}
                        </Typography>
                      ))}
                    </Box>
                  )}
                </Card>
              ))
            ) : (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  py: 3,
                  color: "text.secondary",
                }}
              >
                <EmojiEventsIcon
                  sx={{ fontSize: 40, color: "grey.300", mb: 1 }}
                />
                <Typography variant="body2" sx={{ fontStyle: "italic" }}>
                  No receivers available
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>
      </Card>
    );
  };

  const CombinedTooltip = ({ order }) => {
    return (
      <PrettyList receivers={order.receivers} title="Receivers & Containers" />
    );
  };

  const parseContainersToList = (order) => {
    if (!order || !order.receivers || order.receivers.length === 0) {
      return [];
    }

    const containerSet = new Set();
    order.receivers.forEach((receiver) => {
      if (receiver.shippingdetails && Array.isArray(receiver.shippingdetails)) {
        receiver.shippingdetails.forEach((shippingDetail) => {
          if (
            shippingDetail.containerDetails &&
            Array.isArray(shippingDetail.containerDetails)
          ) {
            shippingDetail.containerDetails.forEach((containerDetail) => {
              if (
                containerDetail.container &&
                containerDetail.container.container_number
              ) {
                containerSet.add(
                  containerDetail.container.container_number.trim(),
                );
              } else if (containerDetail.container_number) {
                containerSet.add(containerDetail.container_number.trim());
              }
            });
          }
        });
      }
    });

    return Array.from(containerSet).map((num) => ({ primary: num }));
  };

  const PrettyContainersList = ({ items, title }) => {
    return (
      <Box sx={{ p: 1, maxWidth: 280 }}>
        <Typography
          variant="caption"
          sx={{
            fontWeight: "medium",
            color: "text.secondary",
            mb: 1,
            display: "block",
          }}
        >
          {title} ({items.length})
        </Typography>
        <Stack direction="row" flexWrap="wrap" spacing={0.75} useFlexGap>
          {items.length > 0 ? (
            items.map((item, index) => (
              <Chip
                key={index}
                label={item.primary}
                icon={<CargoIcon fontSize="small" />}
                size="small"
                variant="outlined"
                sx={{
                  borderRadius: 1.5,
                  borderColor: "divider",
                  backgroundColor: "#0d6c6a",
                  "& .MuiChip-icon": { color: "secondary.main" },
                  fontSize: "0.75rem",
                  height: 24,
                  "&:hover": {
                    backgroundColor: (t) =>
                      t.palette.mode === "dark" ? "#2f3b52" : "#e9ecef",
                  },
                }}
              />
            ))
          ) : (
            <Chip
              label="No containers"
              size="small"
              variant="outlined"
              sx={{
                borderRadius: 1.5,
                borderColor: "divider",
                backgroundColor: (t) =>
                  t.palette.mode === "dark" ? "#243044" : "#f8f9fa",
                color: "text.secondary",
                fontSize: "0.75rem",
                height: 24,
              }}
            />
          )}
        </Stack>
      </Box>
    );
  };

  const numSelected = selectedOrders.length;
  const rowCount = orders.length;

  const getReceiverName = (orderData) => {
    if (orderData.receivers && orderData.receivers.length > 0) {
      return orderData.receivers[0].receiverName || null;
    }
    return null;
  };
  const getReceiverAddress = (orderData) => {
    const list = [
      ...new Set(
        (orderData.receivers || [])
          .map((r) => r.receiverAddress)
          .filter(Boolean),
      ),
    ];
    return list.length ? list.join("; ") : "___________";
  };
  const getReceiverEmail = (orderData) => {
    if (orderData.receivers && orderData.receivers.length > 0) {
      return orderData.receivers[0].receiverEmail || null;
    }
    return null;
  };

  const getReceiverKyc = (orderData) => {
    if (orderData.receivers && orderData.receivers.length > 0) {
      return orderData.receivers[0];
    }
    return {};
  };

  const handleFilterText = (e) => {
    setFilters((prev) => ({
      ...prev,
      search: e.target.value,
    }));
  };

  const onSearchClick = () => {
    if (filters.search?.trim()) {
      fetchOrders(filters.search.trim());
    }
  };

  function extractContainers(orderData) {
    const containers = [];
    (orderData.receivers || []).forEach((receiver) => {
      (receiver.shippingdetails || []).forEach((detail) => {
        (detail.containerAssignments || []).forEach((a) => {
          if (a.container_number && !containers.includes(a.container_number)) {
            containers.push(a.container_number);
          }
        });
      });
      if (containers.length === 0 && receiver.containers?.length) {
        receiver.containers.forEach((c) => {
          if (!containers.includes(c)) containers.push(c);
        });
      }
    });
    if (containers.length === 0) {
      containers.push(orderData.associated_container || "_________");
    }
    return containers;
  }

  function getContainerData(orderData, containerNumber) {
    const containerData = {
      ...orderData,
      container_number: containerNumber,
      orders: [],
    };
    (orderData.receivers || []).forEach((receiver) => {
      (receiver.shippingdetails || []).forEach((detail) => {
        const assignmentsForThisContainer = (
          detail.containerAssignments || []
        ).filter((a) => a.container_number === containerNumber);
        if (assignmentsForThisContainer.length > 0) {
          assignmentsForThisContainer.forEach((a) => {
            containerData.orders.push({
              orderRef: orderData.rgl_booking_number || "_________",
              itemName: detail.itemName || "",
              quantity: a.assigned_qty || 0,
              weight: a.assigned_weight_kg || 0,
            });
          });
        }
      });
    });
    if (containerData.orders.length === 0) {
      const firstDetail = orderData.receivers?.[0]?.shippingdetails?.[0];
      containerData.orders.push({
        orderRef: orderData.rgl_booking_number || "_________",
        itemName: firstDetail?.itemName || "",
        quantity: firstDetail?.totalNumber || 0,
        weight: firstDetail?.weight || 0,
      });
    }
    return containerData;
  }

  function generateOrderRows(containerData) {
    if (!containerData.orders || containerData.orders.length === 0) {
      return `<tr><td>_________</td><td>_________</td><td>_________</td><td>_________</td></tr>`;
    }
    return containerData.orders
      .map(
        (order) => `
        <tr>
            <td>${order.orderRef || "_________"}</td>
            <td>${order.itemName || "_________"}</td>
            <td>${order.quantity || "_________"}</td>
            <td>${order.weight || "_________"}</td>
        </tr>
    `,
      )
      .join("");
  }

  function getContainerCategory(containerData) {
    const blank = "_________________";
    if (!containerData.receivers || containerData.receivers.length === 0) {
      return containerData.category || blank;
    }
    for (const receiver of containerData.receivers) {
      for (const detail of receiver.shippingdetails || []) {
        for (const a of detail.containerAssignments || []) {
          if (a.container_number === containerData.container_number) {
            return detail.itemName || blank;
          }
        }
      }
    }
    return containerData.category || blank;
  }

  function generateContainerPage(containerData, pageNumber, totalPages) {
    return `
    <div class="page">
        <div class="page-content">
            <div class="stamp-paper"></div>
            <div class="date-section">
                Dated: ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-")}
            </div>

            <div class="address-block">
                <div class="address-line">To,</div>
                <div class="address-line">Anti Narcotics Force,</div>
                <div class="address-line">Port Qasim / Karachi,</div>
                <div class="address-line">The Deputy Collector of Customs Exports,</div>
                <div class="address-line">West Wharf / East Wharf / KICT / PICT / PORT QASIM,</div>
                <div class="address-line">Karachi,</div>
            </div>

            <div class="title">Letter of Indemnity, Undertaking</div>

            <div class="subject-line">
                <span style="font-weight: bold;">SUBJECT:</span> 
                Container No <span style="color: #000000;">${containerData.container_number} , </span>
                Vide GD No : <span style="color: #000000;">${containerData.gd_number || "_________"} </span>
                ${containerData.system_number ? `Order Form # <span style="color: #000000;">${containerData.system_number}` : ""}</span>
            </div>
            
            <div class="exporter-info">
                <span style="font-weight: bold;">EXPORTER:</span> 
                <span style="color: #000000;">${containerData.sender_name || "_________________________"}</span>
            </div>

            <div class="cnic-info">
                <span class="cnic-label">CNIC</span>
                <span>: <span style="color: #000000;">${containerData.sender_emirates_id || "_____-_______-_"}</span></span>
            </div>

            <div class="content-margin">
                WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS, BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
            </div>

            <div class="content-margin point">
                1. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY 
                <span style="color: #000000; font-weight: bold; text-decoration: underline; letter-spacing: 2px;">
                ${getContainerCategory(containerData) || "_____________________"}
                </span>AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC. AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>

            <div class="content-margin point">
                2. WE FURTHER LIKE TO BRING IN YOUR KNOWLEDGE THE SAID CONSIGNMENT CONTAINERS THE BELOW ORDERS FOR EXPORT (CONTAINER ${containerData.container_number}).
            </div>

            <div class="content-margin">
                <table>
                    <thead>
                        <tr><th>Order No</th><th>Item Name</th><th>Qty / Pkgs</th><th>Weight (kg)</th></tr>
                    </thead>
                    <tbody>
                        ${generateOrderRows(containerData)}
                    </tbody>
                </table>
            </div>

            <div class="content-margin point">
                3. IT IS THEREFORE, REQUESTED TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
            </div>

            <div class="signature-section">
                <div class="signature-item">
                    <span class="signature-label">Signature</span>
                    <span class="signature-colon">:</span>
                    ${
                      containerData.sender_signature_url
                        ? `<img style="width:150px;height:auto;filter:grayscale(100%) contrast(100%);mix-blend-mode:multiply;" src="${containerData.sender_signature_url}" />`
                        : ""
                    }
                </div>
                <div class="signature-item">
                    <span class="signature-label">Name</span>
                    <span class="signature-colon">:</span>
                    <span class="signature-line">${containerData.sender_name || ""}</span>
                </div>
            </div>
        </div>
    </div>
  `;
  }

  const resolveCompanyName = (company, fallback) =>
    company?.company?.trim() || fallback;

  const PartyShipperUndertakingForANF = (orderData) => {
    const containers = extractContainers(orderData);
    let allPagesHTML = "";

    containers.forEach((container, containerIndex) => {
      const containerData = getContainerData(orderData, container);

      containerData.orders.forEach((order, orderIndex) => {
        const singleOrderData = {
          ...containerData,
          orders: [order],
        };

        const totalOrders = containerData.orders.length;
        const globalPageNumber = containerIndex * totalOrders + orderIndex + 1;
        const totalPages = containers.reduce((acc, curr) => {
          const currData = getContainerData(orderData, curr);
          return acc + currData.orders.length;
        }, 0);

        allPagesHTML += generateContainerPage(
          singleOrderData,
          globalPageNumber,
          totalPages,
        );
      });
    });

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3rd Party Shipper Undertaking for ANF</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Times New Roman', Arial, sans-serif;
            background-color: #f5f5f5;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 0;
            margin: 0;
            width: 100%;
        }
            .stamp-paper
            {
                height: 385px;
            }
        
        .page {
            width: 210mm;
            min-height: auto;
            background-color: white;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
            padding: 15mm 15mm 15mm 15mm;
            position: relative;
            margin: 0 auto 20px auto;
            box-sizing: border-box;
        }
        
        .page:not(:last-child) {
            page-break-after: always;
        }
        
        @media print {
            @page {
                size: legal portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            border: 1px solid #000;
            margin: 10px 0;
        }
        
        th, td {
            border: 1px solid #000;
            padding: 8px;
            text-align: center;
            font-family: Arial, sans-serif;
            font-size: 14px;
        }
        
        th {
            font-weight: bold;
            background-color: #f2f2f2;
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 250px;
            height: 20px;
            display: inline-block;
            margin-left: 10px;
        }
        
        .date-section {
            font-family: Arial, sans-serif;
            font-size: 15px;
            color: #000000;
            line-height: 1.4;
            margin-top: 0;
            margin-bottom: 15px;
            text-align: left;
        }

        .address-block {
            margin-top: 0;
            margin-bottom: 15px;
        }

        .address-line {
            font-family: Arial, sans-serif;
            font-size: 15px;
            line-height: 1.6;
        }

        .title {
            text-align: center;
            font-weight: bold;
            font-family: Arial, sans-serif;
            font-size: 18px;
            margin: 15px 0;
            letter-spacing: 1px;
        }

        .subject-line {
            font-family: Arial, sans-serif;
            font-size: 15px;
            margin: 10px 0;
        }

        .exporter-info {
            margin: 10px 0;
            font-family: Arial, sans-serif;
            font-size: 15px;
        }

        .cnic-info {
            margin: 10px 0;
            display: flex;
            font-family: Arial, sans-serif;
            font-size: 15px;
        }

        .cnic-label {
            width: 70px;
            font-weight: bold;
        }

        .content-margin {
            font-family: Arial, sans-serif;
            font-size: 12px;
        }

        .point {
            margin: 15px 0;
            line-height: 1.5;
        }

        .signature-section {
            margin-top: 20px;
            margin-bottom: 0;
        }

        .signature-item {
            margin-bottom: 5px;
            font-family: Arial, sans-serif;
            font-size: 15px;
            display: flex;
            align-items: center;
        }

        .signature-label {
            width: 70px;
        }

        .signature-colon {
            width: 20px;
        }

        .page-content {
            display: flex;
            flex-direction: column;
            height: auto;
        }

        .order-indicator {
            font-size: 12px;
            color: #666;
            margin-bottom: 10px;
            text-align: right;
        }
    </style>
</head>
<body>
    ${allPagesHTML}
</body>
</html>
`;
  };

  const PartyShipperIndemnityForEachOrderFormat = (orderData, company) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Cargo Aviation Systems (Pvt) Ltd",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const senderEmiratesID = safeOrder.sender_emirates_id || "________";
    const senderPassport = safeOrder.sender_passport_number || "________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || 0;
      }
      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        (receiver.shippingdetails || []).forEach((detail) => {
          total += parseInt(detail.totalNumber) || 0;
        });
      });
      return total;
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;
      const categories = new Set();
      (safeOrder.receivers || []).forEach((r) => {
        (r.shippingdetails || []).forEach((d) => {
          const label = [d.category, d.subcategory]
            .filter(Boolean)
            .join(" ")
            .trim();
          if (label) categories.add(label);
        });
      });
      return categories.size ? Array.from(categories).join(", ") : "";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3rd Party Shipper Indemnity for each order format</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 ;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 40px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">CNIC # : ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No : ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">3rd Party Shipper</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Address,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Karachi - Pakistan.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "_________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">CNIC ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
    <td style="padding: 2px 0; vertical-align: top;">Signature</td>
    <td style="padding: 2px 0; vertical-align: top;">
        ${
          safeOrder.sender_signature_url
            ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
            : ": __________"
        }
    </td>
</tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 10px; line-height: 1.6;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
  };

  const DubaiLetterOfIndemnityForCustoms = (orderData, company) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Royal Gulf Shipping & Logistics LLC",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const trade_license = safeOrder.sender_trade_license || "________";
    const senderPassport = safeOrder.sender_kyc_approved
      ? safeOrder.sender_passport_number || "________"
      : "__________";
    const senderEmiratesID = safeOrder.sender_kyc_approved
      ? safeOrder.sender_emirates_id || "________"
      : "__________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || 0;
      }

      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        if (
          receiver.shippingdetails &&
          Array.isArray(receiver.shippingdetails)
        ) {
          receiver.shippingdetails.forEach((detail) => {
            total += parseInt(detail.totalNumber) || 0;
          });
        }
      });
      return total;
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;
      const categories = new Set();
      (safeOrder.receivers || []).forEach((r) => {
        (r.shippingdetails || []).forEach((d) => {
          const label = [d.category, d.subcategory]
            .filter(Boolean)
            .join(" ")
            .trim();
          if (label) categories.add(label);
        });
      });
      return categories.size ? Array.from(categories).join(", ") : "";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dubai Letter of Idemnity for Customs</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Dubai, Sharjah Customs,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">United Arab Emirates.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORTER : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>            
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:50px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 10px; line-height: 1.6;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
  };

  const KarachiGovtCustomsStampPaperUndertakingFormat = (
    orderData,
    company,
  ) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Cargo Aviation Systems (Pvt) Ltd",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const senderCNIC = safeOrder.sender_cnic || "_____-_______-_";
    const senderEmiratesID = safeOrder.sender_emirates_id || "_____-_______-_";
    const senderPassport = safeOrder.sender_passport_number || "________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || "123";
      }

      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        if (
          receiver.shippingdetails &&
          Array.isArray(receiver.shippingdetails)
        ) {
          receiver.shippingdetails.forEach((detail) => {
            total += parseInt(detail.totalNumber) || 0;
          });
        }
      });
      return total || "123";
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;

      if (safeOrder.receivers && safeOrder.receivers[0]?.shippingdetails?.[0]) {
        const detail = safeOrder.receivers[0].shippingdetails[0];
        return `${detail.category || "TEXTILE"} ${detail.subcategory || ""}`.trim();
      }

      return "TEXTILE";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Karachi Govt. Customs Stamp paper undertaking format</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
.stamp-paper
            {
                height: 385px;
            }
        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: legal portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div class="stamp-paper"></div>
        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 15px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 0px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Dubai, Sharjah Customs,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">United Arab Emirates.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORTER : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that "<span style="color: #000000;">${getSafeValue(senderCompany)}</span> & their agents" ${companyName}, are only a Warehousing & Distribution agents on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
            </div>
            <div style="font-family: Arial; font-size: 13.2px; color: #000000; text-align: justify;">
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 30px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">CNIC ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>
    </div>
</body>
</html>
    `;
  };

  const KarachiUndertakingForCustomsEachSenderShouldGive = (
    orderData,
    company,
  ) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Cargo Aviation Systems (Pvt) Ltd",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const senderCNIC = safeOrder.sender_cnic || "_____-_______-_";
    const senderEmiratesID = safeOrder.sender_emirates_id || "_____-_______-_";
    const senderPassport = safeOrder.sender_passport_number || "________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || "123";
      }

      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        if (
          receiver.shippingdetails &&
          Array.isArray(receiver.shippingdetails)
        ) {
          receiver.shippingdetails.forEach((detail) => {
            total += parseInt(detail.totalNumber) || 0;
          });
        }
      });
      return total || "123";
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;

      if (safeOrder.receivers && safeOrder.receivers[0]?.shippingdetails?.[0]) {
        const detail = safeOrder.receivers[0].shippingdetails[0];
        return `${detail.category || "TEXTILE"} ${detail.subcategory || ""}`.trim();
      }

      return "TEXTILE";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Karachi, Undertaking for Customs, Each sender should give</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
.stamp-paper
            {
                height: 385px;
            }
        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: legal portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div class="stamp-paper"></div>
        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 20px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Port Qasim / Karachi,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">The Deputy Collector of Customs Exports,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">West Wharf / East Wharf / KICT / PICT / PORT QASIM,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Karachi,</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORTER : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that "<span style="color: #000000;">${getSafeValue(senderCompany)}</span> & their agents" ${companyName}, are only a Warehousing & Distribution agents on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "__TEXTILE_____________")}</span>
            </div>
            <div style="font-family: Arial; font-size: 13.2px; color: #000000; text-align: justify;">
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 30px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
                <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">CNIC ID #</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>
    </div>
</body>
</html>
    `;
  };

  const ReceiverUndertakingForDubaiCustoms = (orderData, company) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Royal Gulf Shipping & Logistics LLC",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const trade_license = safeOrder.sender_trade_license || "________";
    const senderPassport = safeOrder.sender_kyc_approved
      ? safeOrder.sender_passport_number || "________"
      : "__________";
    const senderEmiratesID = safeOrder.sender_kyc_approved
      ? safeOrder.sender_emirates_id || "________"
      : "__________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const receiverKyc = getReceiverKyc(safeOrder);

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || "123";
      }

      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        if (
          receiver.shippingdetails &&
          Array.isArray(receiver.shippingdetails)
        ) {
          receiver.shippingdetails.forEach((detail) => {
            total += parseInt(detail.totalNumber) || 0;
          });
        }
      });
      return total || "123";
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;

      if (safeOrder.receivers && safeOrder.receivers[0]?.shippingdetails?.[0]) {
        const detail = safeOrder.receivers[0].shippingdetails[0];
        return `${detail.category || "TEXTILE"} ${detail.subcategory || ""}`.trim();
      }

      return "TEXTILE";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receiver Undertaking for Dubai Customs</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">3rd Party Consignee</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Address, </div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Dubai UAE.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;"> IMPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
            <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
            <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID # 	</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:50PX;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 5px;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
  };

  const ReceiverUndertakingDubaiANF = (orderData, company) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Royal Gulf Shipping & Logistics LLC",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const trade_license = safeOrder.sender_trade_license || "________";
    const senderPassport = safeOrder.sender_kyc_approved
      ? safeOrder.sender_passport_number || "________"
      : "__________";
    const senderEmiratesID = safeOrder.sender_kyc_approved
      ? safeOrder.sender_emirates_id || "________"
      : "__________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const receiverKyc = getReceiverKyc(safeOrder);

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || "123";
      }

      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        if (
          receiver.shippingdetails &&
          Array.isArray(receiver.shippingdetails)
        ) {
          receiver.shippingdetails.forEach((detail) => {
            total += parseInt(detail.totalNumber) || 0;
          });
        }
      });
      return total || "123";
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;

      if (safeOrder.receivers && safeOrder.receivers[0]?.shippingdetails?.[0]) {
        const detail = safeOrder.receivers[0].shippingdetails[0];
        return `${detail.category || "TEXTILE"} ${detail.subcategory || ""}`.trim();
      }

      return "TEXTILE";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receiver Undertaking Dubai ANF</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">Anti Narcotics Force,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Dubai, Sharjah Customs,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">United Arab Emirates. </div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">IMPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
            <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
            <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID # 	</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:50px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 5px;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
  };

  const SenderUndertakingForThirdPartyShipper = (orderData, company) => {
    const safeOrder = orderData || {};
    const companyName = resolveCompanyName(
      company,
      "Cargo Aviation Systems (Pvt) Ltd",
    );

    const getSafeValue = (value, defaultValue = "_________________") => {
      return value && value !== "" && value !== null && value !== undefined
        ? value
        : defaultValue;
    };

    const senderName = safeOrder.sender_name || "";
    const senderCNIC = safeOrder.sender_cnic || "_____-_______-_";
    const trade_license = safeOrder.sender_trade_license || "________";
    const senderPassport = safeOrder.sender_passport_number || "________";
    const senderEmiratesID = safeOrder.sender_emirates_id || "________";
    const consignmentNumber =
      safeOrder.consignment?.consignment_number || "________";
    const consignmentVessel = safeOrder.consignment?.vessel || "________";
    const consignmentVoyage = safeOrder.consignment?.voyage || "________";
    const senderPhone = safeOrder.sender_contact || "________";
    const senderAddress = safeOrder.sender_address || "Address in Karachi";
    const senderCompany =
      safeOrder.sender_company ||
      safeOrder.sender_name ||
      "Company Name / Individual Name";

    const calculateTotalPackages = () => {
      if (!safeOrder.receivers || !Array.isArray(safeOrder.receivers)) {
        return safeOrder.total_packages || "123";
      }

      let total = 0;
      safeOrder.receivers.forEach((receiver) => {
        if (
          receiver.shippingdetails &&
          Array.isArray(receiver.shippingdetails)
        ) {
          receiver.shippingdetails.forEach((detail) => {
            total += parseInt(detail.totalNumber) || 0;
          });
        }
      });
      return total || "123";
    };

    const getGoodsDescription = () => {
      if (safeOrder.goods_description) return safeOrder.goods_description;

      if (safeOrder.receivers && safeOrder.receivers[0]?.shippingdetails?.[0]) {
        const detail = safeOrder.receivers[0].shippingdetails[0];
        return `${detail.category || "TEXTILE"} ${detail.subcategory || ""}`.trim();
      }

      return "TEXTILE";
    };

    const totalPackages = calculateTotalPackages();
    const goodsDescription = getGoodsDescription();
    const currentDate = new Date()
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sender Undertaking for 3rd Party Shipper</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            background-color: #f5f5f5;
            padding: 20px;
        }

        .document {
            width: 850px;
            margin: 0 auto;
            background-color: white;
            padding: 50px;
            box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
        }
        
        .signature-line {
            border-bottom: 1px solid #000;
            min-width: 300px;
            height: 1px;
            display: inline-block;
            margin-left: 5px;
        }
            @media print {
            @page {
                size: A4 portrait;
                margin: 0;
            }
            
            body {
                background-color: white;
                padding: 0;
                margin: 0;
                width: 100%;
            }
            
            .page {
                box-shadow: none;
                margin: 0;
                padding: 15mm 15mm 15mm 15mm;
                page-break-after: always;
                page-break-inside: avoid;
                width: 100%;
                height: auto;
                min-height: auto;
                position: relative;
                background: white;
                border: none;
            }
            
            .page:last-child {
                page-break-after: auto;
            }
            
            html, body {
                height: auto;
                overflow: visible;
            }
        }
    </style>
</head>
<body>
    <div class="document">
        <div style="text-align: right; margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderCompany)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 5px;">${getSafeValue(senderAddress)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Trade Liceness #: ${getSafeValue(trade_license)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Passport No: ${getSafeValue(senderPassport)}</div>
            <div style="font-family: Arial; font-size: 13.1px; color: #000000; margin-bottom: 5px;">Emirates ID #: ${getSafeValue(senderEmiratesID)}</div>
            <div style="font-family: Arial; font-size: 14.1px; color: #000000;">Tel #: ${getSafeValue(senderPhone)}</div>
        </div>

        <div style="font-style: italic; font-family: Arial; font-size: 14.1px; color: #000000; margin-bottom: 10px;">
            Dated: ${currentDate}
        </div>

        <div style="margin-bottom: 10px;">
                        <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">To,</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 5px;">3rd Party Shipper</div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Address, </div>
            <div style="font-family: Arial; font-size: 15.0px; color: #000000;">Karachi - Pakistan.</div>
        </div>

        <div style="font-weight: bold; font-family: Arial; font-size: 15.0px; color: #000000; margin-bottom: 10px; text-align: center;">
            Letter of Indemnity, Agreement
        </div>

        <div style="margin-bottom: 20px;">
            <div style="margin-bottom: 10px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000; font-weight: bold;">SUBJECT:</span>
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">EXPORT OF <span style="color: #000000;">${totalPackages} Pkgs</span> , Order Number: <span style="color: #000000;">${getSafeValue(safeOrder.rgl_booking_number)}</span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Co-Loader : <span style="color: #000000;">${getSafeValue(senderName)}</span></span>
            </div>
            <div style="margin-bottom: 5px; margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">Passport No : <span style="color: #000000;">${getSafeValue(senderPassport)}</span></span>
            </div>
            <div style="margin-left: 99px;">
                <span style="font-family: Arial; font-size: 15.0px; color: #000000;">CNIC : <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></span>
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000;">
            WE, THE UNDERSIGNED, DO HEREBY UNDERTAKE, AND AGREE AS FOLLOWS,
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            1. BOUND AND UNDERTAKE OURSELVES THAT IF ANY CONTRABAND DRUG OR NARCOTICS ARE FOUND OR REPORTED IN THE GOODS, ITS PACKING OR CONCEALED IN THE SUBJECT QTY AT ANY STAGE UNDER RULES AND REGULATION MADE THEREUNDER.
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 20px; text-align: justify;">
            2. We hereby agree that ${companyName}, are only a Warehousing & Distribution agent on behalf our ourselves to arrange the transport and clearance of the subject shipment and holds no responsibility in event of any prohibited goods, drugs or narcotics found in the consignment at any point of inspection/examination by ports/customs authorities while in process of shipping and clearance.
        </div>

        <div style="margin-bottom: 20px;">
            <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
                3. FURTHER UNDERTAKE THAT THIS CONSIGNMENT CONTAIN ONLY
                <span style="font-weight: bold; font-family: Arial; font-size: 13.6px; color: #000000; text-decoration: underline;">${getSafeValue(goodsDescription, "____________________")}</span>
                AND DOES NOT CONTAIN ANY CONTRABAND NARCOTIC / DRUGS ETC., AND UNDERTAKE TO BE FULLY HELD GOOD OWNER RESPONSIBLE IF FOUND IN THE CONSIGNMENT AT ANY STAGE.
            </div>
        </div>

        <div style="font-family: Arial; font-size: 15.0px; color: #000000; line-height: 1.6; margin-bottom: 10px;">
            4. IF IS THEREFORE, REQUEST TO ACCEPT OUR UNDERTAKING FOR ALLOWING SHIPMENT OF GOODS.
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-family: Arial; font-size: 15.0px;">
            <tr>
            <td style="padding: 2px 0; width: 150px; vertical-align: top;">GOODS OWNER</td>
            <td style="padding: 2px 0; vertical-align: top;">: <span style="font-weight: bold; color: #000000;">${getSafeValue(senderName)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Company Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderCompany)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Delivery Address</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getReceiverAddress(safeOrder)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Emirates ID # 	</td>
                <td style="padding: 2px 0; vertical-align: top;">: <span style="color: #000000;">${getSafeValue(senderEmiratesID)}</span></td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Signature</td>
                <td style="padding: 2px 0; vertical-align: top;">
                    ${
                      safeOrder.sender_kyc_approved &&
                      safeOrder.sender_signature_url
                        ? `<img src="${safeOrder.sender_signature_url}" style="height:40px;filter: grayscale(100%) contrast(100%);mix-blend-mode: multiply;" />`
                        : ": __________"
                    }
                </td>
            </tr>
            <tr>
                <td style="padding: 2px 0; vertical-align: top;">Name</td>
                <td style="padding: 2px 0; vertical-align: top;">: ${getSafeValue(senderName)}</td>
            </tr>
        </table>

        <div style="text-align: center; font-family: Arial; font-size: 12px; color: #000000; margin-top: 5px;">
            We hereby understand and confirm the document is digitally signed and is fully authorized to use if needed in event of any clearance process.
        </div>
    </div>
</body>
</html>
    `;
  };

  const withParty = (role, generator) => (orderData, company, opts) => {
    if (role !== "receiver" || !orderData) {
      return generator(orderData, company, opts);
    }
    const rec = (orderData.receivers || [])[0] || {};
    return generator(
      {
        ...orderData,
        sender_name: rec.receiverName || "",
        sender_company: rec.receiverName || "",
        sender_contact: rec.receiverContact || "",
        sender_address: rec.receiverAddress || "",
        sender_email: rec.receiverEmail || "",
        sender_cnic: "",
        sender_passport_number: rec.passportNumber || "",
        sender_trade_license: rec.tradeLicense || "",
        sender_emirates_id: rec.emiratesId || "",
        sender_kyc_approved: !!rec.kycApproved,
        sender_signature_url: rec.signatureUrl || "",
      },
      company,
      opts,
    );
  };

  const BRANDABLE_DOCUMENT_GENERATORS = {
    "WHARFAGE - CONSIGNMENT NOTE.pdf": (d, c, o) =>
      WharfageConsignmentNote(d, c, {
        ...o,
        placeLabel: (x) => (x ? getPlacePort(x) : x),
      }),
    "House Bill of Lading (HBL).pdf": (d, c, o) =>
      HouseBillOfLading(d, c, getPlacePort, o),
    "3rd Party Shipper Undertaking for ANF.pdf": PartyShipperUndertakingForANF,
    "3rd Party Shipper Indemnity for each order format.pdf":
      PartyShipperIndemnityForEachOrderFormat,
    "Dubai Letter of Idemnity for Customs.pdf": withParty(
      "receiver",
      DubaiLetterOfIndemnityForCustoms,
    ),
    "Karachi Govt. Customs Stamp paper undertaking format.pdf":
      KarachiGovtCustomsStampPaperUndertakingFormat,
    "Karachi, Undertaking for Customs, Each sender should give.pdf":
      KarachiUndertakingForCustomsEachSenderShouldGive,
    "Receiver Undertaking for Dubai Customs.pdf": withParty(
      "receiver",
      ReceiverUndertakingForDubaiCustoms,
    ),
    "Receiver Undertaking Dubai ANF.pdf": withParty(
      "receiver",
      ReceiverUndertakingDubaiANF,
    ),
    "Sender Undertaking for 3rd Party Shipper.pdf":
      SenderUndertakingForThirdPartyShipper,
  };

  const isBrandable = (docName) => !!BRANDABLE_DOCUMENT_GENERATORS[docName];

  const activeCompany =
    companies?.find((c) => c.id === selectedCompanyId) || null;

  const activeDocHtml = useMemo(() => {
    if (!activeDocKey || !activeOrderData) return "";
    if (isBrandable(activeDocKey)) {
      if (!activeCompany) return "";
      return BRANDABLE_DOCUMENT_GENERATORS[activeDocKey](
        activeOrderData,
        activeCompany,
        { variant: mblVariant, customText: hblCustomText },
      );
    }
    return "";
  }, [
    activeDocKey,
    activeOrderData,
    activeCompany,
    places,
    mblVariant,
    hblCustomText,
  ]);

  const handlePrintActiveDoc = () => {
    if (!activeDocHtml || !printFrameRef.current) return;
    const frame = printFrameRef.current;
    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(activeDocHtml);
    doc.close();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };

  const selectedContainerDetail =
    selectedReceiverForUpdateDetails?.containerDetails?.find(
      (c) => c.container.cid === selectedCid,
    );
  const isMultiContainer =
    (selectedReceiverForUpdateDetails?.containerDetails?.length || 0) > 1;
  const selectedItemDelivered = !selectedReceiverForUpdateDetails
    ? false
    : isMultiContainer
      ? isDelivered(selectedContainerDetail?.item_status)
      : isItemDelivered(selectedReceiverForUpdateDetails);

  const needsCid =
    (selectedReceiverForUpdateDetails?.containerDetails?.length || 0) > 1 &&
    !selectedCid;

  const etaRange = etaBounds(getCurrentEta());
  const etaInvalid =
    !!selectedEta && (selectedEta < etaRange.min || selectedEta > etaRange.max);

  const statusRankMap = buildStatusRankMap(statuses);
  const currentItemStatus =
    selectedContainerDetail?.item_status ||
    selectedReceiverForUpdateDetails?.status ||
    "";

  const baseEta = toDateInput(getCurrentEta());
  const statusChanged =
    !!selectedStatus && selectedStatus !== currentItemStatus;
  const etaChanged = !!selectedEta && selectedEta !== baseEta;
  const canStatus = !needsCid && !selectedItemDelivered && statusChanged;
  const canBoth = canStatus && etaChanged && !etaInvalid;
  const canEta =
    !needsCid &&
    !!selectedReceiverForUpdateDetails &&
    etaChanged &&
    !statusChanged &&
    !etaInvalid;
  const updateOptions = [
    {
      key: "both",
      label: "Status + ETA",
      enabled: canBoth,
      run: handleUpdateStatusAndEta,
    },
    {
      key: "status",
      label: "Status",
      enabled: canStatus,
      run: handleConfirmStatusUpdate,
    },
    { key: "eta", label: "ETA", enabled: canEta, run: handleUpdateEta },
  ].sort((x, y) => Number(y.enabled) - Number(x.enabled));

  if (isLoading) {
    return (
      <Paper
        sx={{
          p: 3,
          borderRadius: 3,
          boxShadow: 3,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="center"
          spacing={1}
        >
          <CircularProgress size={24} />
          <Typography variant="h6" color="#f58220">
            Loading orders...
          </Typography>
        </Stack>
      </Paper>
    );
  }
  if (error) {
    return (
      <Paper
        sx={{
          p: 3,
          borderRadius: 3,
          boxShadow: 3,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
        }}
      >
        <Typography variant="h6" color="error">
          {error}
        </Typography>
        <Button
          variant="contained"
          onClick={fetchOrders}
          sx={{ mt: 2, backgroundColor: "#f58220" }}
        >
          Retry
        </Button>
      </Paper>
    );
  }

  return (
    <>
      <Dialog
        open={openDocumentsModal}
        onClose={handleCloseDocumentsModal}
        maxWidth="xxl"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 2 },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: (t) => `1px solid ${t.palette.divider}`,
            px: 1,
          }}
        >
          <Tabs value={hubTab} onChange={(e, v) => setHubTab(v)}>
            <Tab
              label="Order documents"
              sx={{ textTransform: "none", fontWeight: 600 }}
            />
            <Tab
              label="Sent & review"
              sx={{ textTransform: "none", fontWeight: 600 }}
            />
            <Tab
              label="New customer booking"
              sx={{ textTransform: "none", fontWeight: 600 }}
            />
          </Tabs>
          <IconButton size="small" onClick={handleCloseDocumentsModal}>
            <CloseIcon />
          </IconButton>
        </Box>

        {hubTab === 1 && (
          <Box sx={{ height: "75vh" }}>
            <SigningTracker
              orderId={tempOrderId}
              refreshKey={trackerKey}
              onSendAgain={(keys) => {
                setSignPreselect(keys);
                setSendDialogOpen(true);
              }}
            />
          </Box>
        )}

        {/* Kept mounted (just hidden) so a half-filled booking form survives tab switches */}
        <Box sx={{ height: "75vh", display: hubTab === 2 ? "block" : "none" }}>
          <OrderConfirmationEmailModal
            embedded
            open={openDocumentsModal && hubTab === 2}
            onClose={handleCloseDocumentsModal}
            companies={companies}
            getPlaceName={getPlacePort}
          />
        </Box>

        <DialogContent
          sx={{ mt: 1, p: 0, display: hubTab === 0 ? "block" : "none" }}
        >
          <Box sx={{ display: "flex", height: "75vh" }}>
            <Box sx={{ overflow: "auto" }}>
              {(() => {
                const docGroups = [
                  {
                    label: "Branded Documents",
                    color: (t) =>
                      t.palette.mode === "dark" ? "#92e8dd" : "#1a7a6e",
                    docs: [
                      "House Bill of Lading (HBL).pdf",
                      "WHARFAGE - CONSIGNMENT NOTE.pdf",
                    ],
                  },
                  {
                    label: "Customs & Undertakings",
                    color: (t) =>
                      t.palette.mode === "dark" ? "#b3a0d9" : "#5c3d99",
                    docs: [
                      "3rd Party Shipper Undertaking for ANF.pdf",
                      "3rd Party Shipper Indemnity for each order format.pdf",
                      "Dubai Letter of Idemnity for Customs.pdf",
                      "Karachi Govt. Customs Stamp paper undertaking format.pdf",
                      "Karachi, Undertaking for Customs, Each sender should give.pdf",
                      "Receiver Undertaking for Dubai Customs.pdf",
                      "Receiver Undertaking Dubai ANF.pdf",
                      "Sender Undertaking for 3rd Party Shipper.pdf",
                    ],
                  },
                ];

                const getFileIcon = (docName) => {
                  const ext = docName.split(".").pop()?.toLowerCase() || "";
                  if (ext === "pdf") return <PictureAsPdfIcon color="error" />;
                  if (ext === "docx" || ext === "doc")
                    return <DescriptionIcon color="primary" />;
                  if (ext === "xlsx" || ext === "xls")
                    return <AssignmentIcon color="success" />;
                  return <InsertDriveFileIcon />;
                };

                const activeGroup = docGroups[docTab];

                return (
                  <>
                    <Box
                      sx={{
                        borderBottom: (t) => `1px solid ${t.palette.divider}`,
                        bgcolor: (t) =>
                          t.palette.mode === "dark" ? "#243044" : "#fafafa",
                      }}
                    >
                      <Tabs
                        value={docTab}
                        onChange={(e, v) => setDocTab(v)}
                        variant="scrollable"
                        scrollButtons="auto"
                        TabIndicatorProps={{ style: { height: 3 } }}
                        sx={{
                          minHeight: 44,
                          "& .MuiTab-root": {
                            minHeight: 44,
                            textTransform: "none",
                            fontWeight: 600,
                            fontSize: "0.8rem",
                            px: 2,
                          },
                        }}
                      >
                        {docGroups.map((g, i) => (
                          <Tab
                            key={i}
                            label={
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 0.75,
                                }}
                              >
                                <Box
                                  sx={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: "50%",
                                    bgcolor: g.color,
                                    flexShrink: 0,
                                  }}
                                />
                                {g.label}
                                <Chip
                                  label={g.docs.length}
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: "0.65rem",
                                    bgcolor:
                                      docTab === i
                                        ? g.color
                                        : (t) =>
                                            t.palette.mode === "dark"
                                              ? "#2f3b52"
                                              : "#e0e0e0",
                                    color:
                                      docTab === i ? "#fff" : "text.secondary",
                                    "& .MuiChip-label": { px: 0.75 },
                                  }}
                                />
                              </Box>
                            }
                          />
                        ))}
                      </Tabs>
                    </Box>

                    <Box sx={{ p: 2 }}>
                      <TableContainer
                        component={Paper}
                        variant="outlined"
                        sx={{ borderRadius: 2 }}
                      >
                        <Table size="small">
                          <TableHead>
                            <TableRow
                              sx={{
                                bgcolor: (t) =>
                                  t.palette.mode === "dark"
                                    ? "#243044"
                                    : "#f5f5f5",
                              }}
                            >
                              <TableCell sx={{ fontWeight: "bold", width: 40 }}>
                                #
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: "bold", maxWidth: 350 }}
                              >
                                Document Name
                              </TableCell>
                              <TableCell
                                sx={{ fontWeight: "bold", maxWidth: 260 }}
                              >
                                Actions
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {activeGroup.docs.map((docName, index) => (
                              <TableRow
                                key={index}
                                hover
                                selected={activeDocKey === docName}
                                sx={{
                                  "&:nth-of-type(odd)": {
                                    bgcolor: (t) =>
                                      t.palette.mode === "dark"
                                        ? "#243044"
                                        : "#fafafa",
                                  },
                                }}
                              >
                                <TableCell
                                  sx={{
                                    color: "text.disabled",
                                    fontSize: "0.75rem",
                                  }}
                                >
                                  {SIGNABLE_DOCS.includes(docName) ? (
                                    <Checkbox
                                      size="small"
                                      checked={signPreselect.includes(docName)}
                                      onChange={() =>
                                        setSignPreselect((cur) =>
                                          cur.includes(docName)
                                            ? cur.filter((x) => x !== docName)
                                            : [...cur, docName],
                                        )
                                      }
                                    />
                                  ) : (
                                    index + 1
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 1,
                                    }}
                                  >
                                    {getFileIcon(docName)}
                                    <Typography
                                      variant="body2"
                                      fontWeight="medium"
                                    >
                                      {docName}
                                    </Typography>
                                  </Box>
                                </TableCell>
                                <TableCell>
                                  <Stack
                                    direction="row"
                                    spacing={1}
                                    alignItems="center"
                                  >
                                    {isBrandable(docName) && (
                                      <Select
                                        size="small"
                                        value={
                                          activeDocKey === docName
                                            ? selectedCompanyId
                                            : ""
                                        }
                                        displayEmpty
                                        onChange={(e) => {
                                          setSelectedCompanyId(e.target.value);
                                          setActiveDocKey(docName);
                                        }}
                                        sx={{
                                          minWidth: 140,
                                          height: 32,
                                          fontSize: "0.75rem",
                                        }}
                                      >
                                        <MenuItem value="" disabled>
                                          Select company
                                        </MenuItem>
                                        {[...(companies || [])]
                                          .reverse()
                                          .map((c) => (
                                            <MenuItem key={c.id} value={c.id}>
                                              {c.company}
                                            </MenuItem>
                                          ))}
                                      </Select>
                                    )}
                                    <Tooltip title="Preview">
                                      <span>
                                        <IconButton
                                          size="small"
                                          disabled={
                                            !activeOrderData ||
                                            (isBrandable(docName) &&
                                              !selectedCompanyId &&
                                              activeDocKey !== docName)
                                          }
                                          onClick={() =>
                                            setActiveDocKey(docName)
                                          }
                                          sx={{
                                            color: (t) =>
                                              t.palette.mode === "dark"
                                                ? "#8eebe9"
                                                : "#0d6c6a",
                                            "&:hover": {
                                              bgcolor: "rgba(13,108,106,0.1)",
                                            },
                                          }}
                                        >
                                          <VisibilityIcon fontSize="small" />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  </Stack>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Box>
                  </>
                );
              })()}
            </Box>

            <Divider orientation="vertical" flexItem />

            <Box
              sx={{
                flex: "1 1 0",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ p: 1.5 }}
              >
                <Button
                  size="small"
                  startIcon={<PrintIcon />}
                  disabled={!activeDocHtml}
                  onClick={handlePrintActiveDoc}
                >
                  Print
                </Button>
                {activeDocKey &&
                  ![
                    "House Bill of Lading (HBL).pdf",
                    "WHARFAGE - CONSIGNMENT NOTE.pdf",
                  ].includes(activeDocKey) && (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<SendIcon />}
                      onClick={() => {
                        setSignPreselect((cur) => [
                          ...new Set([...cur, activeDocKey]),
                        ]);
                        setSendDialogOpen(true);
                      }}
                    >
                      Send for signature
                    </Button>
                  )}
              </Stack>
              {activeDocKey === "House Bill of Lading (HBL).pdf" && (
                <Box sx={{ px: 1.5, pb: 1.5 }}>
                  <RichTextEditor
                    label="Custom text (optional)"
                    helperText="Appears below the goods description, above the container list"
                    value={hblCustomText}
                    onChange={setHblCustomText}
                  />
                </Box>
              )}
              <Paper
                variant="outlined"
                sx={{
                  flex: 1,
                  m: 1.5,
                  mt: 0,
                  p: 2,
                  overflow: "auto",
                  bgcolor: "background.paper",
                }}
              >
                {!activeDocKey ? (
                  <Typography variant="body2" color="text.secondary">
                    Select a document to preview.
                  </Typography>
                ) : !activeOrderData ? (
                  <Box
                    sx={{ display: "flex", justifyContent: "center", py: 4 }}
                  >
                    <CircularProgress size={22} />
                  </Box>
                ) : isBrandable(activeDocKey) && !selectedCompanyId ? (
                  <Typography variant="body2" color="text.secondary">
                    Select a company for this document.
                  </Typography>
                ) : (
                  <Box dangerouslySetInnerHTML={{ __html: activeDocHtml }} />
                )}
              </Paper>
            </Box>
          </Box>
          {hubTab === 0 && tempOrderId && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                px: 2,
                py: 1,
                borderTop: (t) => `1px solid ${t.palette.divider}`,
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#243044" : "#fafafa",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                {signPreselect.length
                  ? `${signPreselect.length} customs / undertaking document${signPreselect.length > 1 ? "s" : ""} ticked`
                  : "Tick customs / undertaking documents on the left to send them for signature"}
              </Typography>
              <Stack direction="row" spacing={1}>
                {signPreselect.length > 0 && (
                  <Button size="small" onClick={() => setSignPreselect([])}>
                    Clear
                  </Button>
                )}
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<SendIcon />}
                  disabled={!signPreselect.length}
                  onClick={() => setSendDialogOpen(true)}
                  sx={{
                    backgroundColor: "#f58220",
                    "&:hover": { backgroundColor: "#f58220" },
                  }}
                >
                  Send for signature
                </Button>
              </Stack>
            </Box>
          )}
        </DialogContent>
        <SendSigningDialog
          open={sendDialogOpen}
          onClose={() => setSendDialogOpen(false)}
          orderId={tempOrderId}
          companies={companies}
          defaultCompanyId={selectedCompanyId}
          initialSelected={signPreselect}
          onSent={() => {
            setSignPreselect([]);
            setTrackerKey((k) => k + 1);
            setHubTab(1);
          }}
        />
        <iframe
          ref={printFrameRef}
          title="print-frame"
          style={{ position: "absolute", width: 0, height: 0, border: "none" }}
        />
      </Dialog>

      <Paper
        sx={{
          p: 3,
          borderRadius: 3,
          boxShadow: 3,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <Typography variant="h4" fontWeight="bold" color="#f58220">
            Orders List
          </Typography>
          {!readOnlyRole && (
            <Stack direction="row" spacing={2}>
              <Button
                variant="contained"
                disabled={numSelected === 0}
                onClick={() => setOpenAssignModal(true)}
                startIcon={<AddIcon />}
                sx={{
                  borderRadius: 2,
                  backgroundColor: "#0d6c6a",
                  color: "#fff",
                  "&:hover": { backgroundColor: "#0d6c6a" },
                }}
              >
                Add Selected to Container ({numSelected})
              </Button>
              <Button
                variant="contained"
                disabled={numSelected === 0 || loadingContainers}
                onClick={() => handleOpenDirectAssign(selectedOrders)}
                startIcon={<AssignmentIcon />}
                sx={{
                  borderRadius: 2,
                  backgroundColor: "#f58220",
                  color: "#fff",
                  "&:hover": { backgroundColor: "#f58220" },
                }}
              >
                Direct Assign Containers ({numSelected})
              </Button>
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={(e) => setExportMenuAnchor(e.currentTarget)}
                endIcon={<KeyboardArrowDownIcon />}
                disabled={isLoading || exporting || total === 0}
                sx={{
                  borderRadius: 2,
                  borderColor: "#0d6c6a",
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                  "&:hover": {
                    borderColor: "#0d6c6a",
                    backgroundColor: "#0d6c6a",
                    color: "#fff",
                  },
                }}
              >
                {exporting ? (
                  <CircularProgress size={20} color="inherit" />
                ) : null}
                Export Orders
              </Button>
              <Menu
                anchorEl={exportMenuAnchor}
                open={Boolean(exportMenuAnchor)}
                onClose={() => setExportMenuAnchor(null)}
              >
                {numSelected > 0 && !selectAllFiltered && (
                  <MenuItem onClick={() => exportOrders("selected")}>
                    Export selected orders ({numSelected})
                  </MenuItem>
                )}
                {hasActiveFilter && (
                  <MenuItem onClick={() => exportOrders("filtered")}>
                    Export filtered orders ({total})
                  </MenuItem>
                )}
                <MenuItem
                  disabled={hasActiveFilter}
                  onClick={() => exportOrders("all")}
                >
                  Export ALL orders (from start to today)
                </MenuItem>
              </Menu>
              <Button
                variant="outlined"
                onClick={openBookingHub}
                startIcon={<DescriptionIcon />}
                sx={{
                  borderRadius: 2,
                  borderColor: "#f58220",
                  color: "#f58220",
                  "&:hover": {
                    borderColor: "#f58220",
                    backgroundColor: "#f58220",
                    color: "#fff",
                  },
                }}
              >
                Booking Confirmation
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate("/orders/add")}
                sx={{
                  borderRadius: 2,
                  backgroundColor: "#0d6c6a",
                  color: "#fff",
                  "&:hover": { backgroundColor: "#0d6c6a" },
                }}
              >
                New Order
              </Button>
            </Stack>
          )}
        </Stack>
        <Stack direction="row" spacing={2} mb={3} alignItems="center">
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <TextField
              label="Search Orders"
              placeholder="Booking Ref, Form No, Sender, Receiver, Status..."
              type="search"
              name="search"
              value={filters.search || ""}
              onChange={(e) => {
                setFilters((prev) => ({
                  ...prev,
                  search: e.target.value,
                }));
              }}
              size="small"
              sx={{ width: 320 }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (filters.search?.trim()) {
                    fetchOrders(filters.search.trim());
                  } else {
                    setFilters((prev) => ({ ...prev, search: "" }));
                    fetchOrders("");
                  }
                }
              }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => {
                        if (filters.search?.trim()) {
                          fetchOrders(filters.search.trim());
                        } else {
                          setFilters((prev) => ({ ...prev, search: "" }));
                          fetchOrders();
                        }
                      }}
                      sx={{
                        color: "primary.main",
                      }}
                    >
                      {filters.search?.trim() ? <SearchIcon /> : <SearchIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="outlined"
              disabled={!filters.search}
              onClick={handleClearSearch}
            >
              Clear Search
            </Button>
          </Box>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Status</InputLabel>
            <Select
              name="status"
              value={filters.status}
              label="Status"
              onChange={handleFilterChange}
            >
              <MenuItem value="">All</MenuItem>
              {statuses.map((status) => (
                <MenuItem key={status.id} value={status.order_status}>
                  {status.order_status}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Badge
            badgeContent={activeFilterCount}
            color="warning"
            invisible={!activeFilterCount}
          >
            <Button
              variant="outlined"
              startIcon={<FilterListIcon />}
              onClick={openFilters}
              sx={{
                height: 40,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                borderColor: activeFilterCount ? "#0d6c6a" : "divider",
                color: activeFilterCount
                  ? (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a")
                  : "text.primary",
                bgcolor: activeFilterCount
                  ? (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4")
                  : "background.paper",
                "&:hover": {
                  borderColor: "#0d6c6a",
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#1a3b47" : "#f3faf9",
                },
              }}
            >
              Filters
            </Button>
          </Badge>
          {!readOnlyRole && (
            <Button
              variant="outlined"
              startIcon={<UpdateIcon />}
              onClick={() => setOpenSync(true)}
              sx={{
                height: 40,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                borderColor: "#f58220",
                color: "#f58220",
                "&:hover": {
                  borderColor: "#f58220",
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#523e35" : "#fff4e8",
                },
              }}
            >
              Sync Tracking IDs
            </Button>
          )}
        </Stack>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50, 75, 100, 125]}
          component="div"
          count={total}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Rows per page:"
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} of ${count !== -1 ? count : `more than ${to}`}`
          }
          sx={{
            borderTop: "1px solid rgba(224, 224, 224, 1)",
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows":
              {
                color: "#f58220",
                fontWeight: "medium",
                fontSize: "0.875rem",
              },
            "& .MuiTablePagination-select, & .MuiTablePagination-input": {
              fontSize: "0.875rem",
              borderRadius: 1,
              "&:focus": { borderColor: "#0d6c6a" },
            },
            "& .MuiTablePagination-actions button": {
              color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
              "& svg": { fontSize: "1.125rem" },
              "&:hover": { backgroundColor: "rgba(13, 108, 106, 0.08)" },
              "&:focus": { outline: "2px solid #0d6c6a" },
            },
          }}
        />
        <TableContainer
          sx={{
            borderRadius: 2,
            overflow: "scroll",
            boxShadow: 2,
            width: "100%",
            "&::-webkit-scrollbar": {
              height: 6,
              width: 6,
            },
            "&::-webkit-scrollbar-track": {
              background: "background.paper",
            },
            "&::-webkit-scrollbar-thumb": {
              background: "#0d6c6a",
              borderRadius: 3,
              display: "table-cell",
            },
            mb: 4,
          }}
        >
          <Table
            stickyHeader
            size="small"
            aria-label="Consignments table"
            sx={{}}
          >
            <TableHead>
              <TableRow sx={{ bgcolor: "#0d6c6a" }}>
                <StyledTableHeadCell
                  padding="checkbox"
                  sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                >
                  <Tooltip title="Select all orders matching the current filters (all pages)">
                    <Checkbox
                      checked={selectAllFiltered}
                      indeterminate={!selectAllFiltered && numSelected > 0}
                      onChange={handleSelectAllClick}
                      disabled={rowCount === 0}
                      inputProps={{ "aria-label": "select all orders" }}
                      sx={{
                        color: "#fff",
                        "&.Mui-checked, &.MuiCheckbox-indeterminate": {
                          color: "#fff",
                        },
                      }}
                    />
                  </Tooltip>
                </StyledTableHeadCell>
                {[
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="created"
                  >
                    Created At
                  </StyledTableHeadCell>,

                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="ref"
                  >
                    Tracking ID
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="form_no"
                  >
                    Form No
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff", width: 200 }}
                    key="receivers"
                  >
                    Receivers & Containers
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="dest"
                  >
                    POD
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="sender"
                  >
                    Sender
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="total_items"
                  >
                    Total Items & Weight
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="status"
                  >
                    Status
                  </StyledTableHeadCell>,
                  <StyledTableHeadCell
                    sx={{ bgcolor: "#0d6c6a", color: "#fff" }}
                    key="actions"
                  >
                    Actions
                  </StyledTableHeadCell>,
                ]}
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => {
                const isItemSelected = isSelected(order.id);
                const status =
                  order.overall_status || order.status || "Created";
                const colors = getStatusColors(status);
                const productsSummary = order.receivers.flatMap((receiver) =>
                  (receiver.shippingdetails || []).map((detail) => {
                    return {
                      category: detail.category || "Unknown",
                      subcategory: detail.subcategory || "",
                      type: detail.type || "Package",
                      weight: parseFloat(detail.weight || 0),
                      total_number: parseInt(detail.totalNumber || 0),
                      itemRef: detail.itemRef || "",
                      shippingDetailStatus: detail.status || "",
                      isDelayed: !!detail.isDelayed,
                      eta: detail.trackingEta || receiver.eta || null,
                      key: detail.id ?? detail.itemRef,
                      receiver: receiver.receiver_name || "",
                      containerLines:
                        (detail.containerDetails || []).length > 1
                          ? detail.containerDetails.map((cd, i) => ({
                              key: `${cd.container?.cid ?? i}`,
                              no: cd.container?.container_number || null,
                              status: cd.item_status || detail.status || "",
                              eta: cd.eta || detail.trackingEta || null,
                            }))
                          : [],
                    };
                  }),
                );
                const totalItems = productsSummary.reduce(
                  (sum, p) => sum + p.total_number,
                  0,
                );
                const totalWeight = productsSummary.reduce(
                  (sum, p) => sum + p.weight,
                  0,
                );
                const delayedCount = productsSummary.filter(
                  (p) => p.isDelayed,
                ).length;
                const categoryList = [
                  ...new Set(productsSummary.map((p) => p.category)),
                ].join(", ");
                const containerNos = new Set(
                  order.receivers.flatMap((r) =>
                    (r.shippingdetails || []).flatMap((d) =>
                      (d.containerDetails || [])
                        .map((cd) => cd.container?.container_number)
                        .filter(Boolean),
                    ),
                  ),
                );
                const containerCount = Math.max(
                  containerNos.size,
                  Number(order.container_count) || 0,
                );
                const {
                  label: leastStatusLabel,
                  count: leastStatusRemaining,
                  eta: leastStatusEta,
                } = getLeastStatus(productsSummary, statuses);
                const collection = getCollectionProgress(order);
                const statusChip = (
                  <StatusChip
                    size="large"
                    height={24}
                    status={leastStatusLabel}
                    eta={fmtEtaDMY(leastStatusEta)}
                  />
                );

                return (
                  <StyledTableRow
                    key={order.id}
                    onClick={() => handleView(order.id)}
                    selected={isItemSelected}
                    sx={{ cursor: "pointer" }}
                  >
                    <StyledTableCell
                      padding="checkbox"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!readOnlyRole && (
                        <Checkbox
                          checked={isItemSelected}
                          onChange={() => handleClick(order.id)}
                          inputProps={{
                            "aria-labelledby": `enhanced-table-checkbox-${order.id}`,
                          }}
                        />
                      )}
                    </StyledTableCell>

                    <StyledTableCell>
                      {new Date(order.created_at).toLocaleDateString()}
                    </StyledTableCell>
                    <StyledTableCell>
                      {order.tracking_id ? (
                        <Tooltip title="Click to copy">
                          <Box
                            component="span"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyContainer(order.tracking_id);
                            }}
                            sx={{
                              cursor: "pointer",
                              fontWeight: 600,
                              "&:hover": {
                                color: (t) =>
                                  t.palette.mode === "dark"
                                    ? "#8eebe9"
                                    : "#0d6c6a",
                                textDecoration: "underline",
                              },
                            }}
                          >
                            {order.tracking_id}
                          </Box>
                        </Tooltip>
                      ) : (
                        "-"
                      )}
                    </StyledTableCell>
                    <StyledTableCell>
                      {order?.rgl_booking_number ? (
                        <Tooltip title="Click to copy">
                          <Box
                            component="span"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyContainer(order.rgl_booking_number);
                            }}
                            sx={{
                              cursor: "pointer",
                              fontWeight: 600,
                              "&:hover": {
                                color: (t) =>
                                  t.palette.mode === "dark"
                                    ? "#8eebe9"
                                    : "#0d6c6a",
                                textDecoration: "underline",
                              },
                            }}
                          >
                            {order.rgl_booking_number}
                          </Box>
                        </Tooltip>
                      ) : (
                        "-"
                      )}
                    </StyledTableCell>
                    <TableCell colSpan={1.5}>
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 0.5,
                        }}
                      >
                        <StyledTooltip
                          title={<CombinedTooltip order={order} />}
                          arrow
                          placement="bottom-start"
                          PopperProps={{
                            sx: {
                              "& .MuiTooltip-tooltip": {
                                border: (t) => `1px solid ${t.palette.divider}`,
                                background: "transparent",
                                width: 600,
                              },
                            },
                          }}
                        >
                          <Typography
                            variant="body2"
                            noWrap
                            sx={{ maxWidth: 150, cursor: "help" }}
                          >
                            {order.receivers.length > 0 ? (
                              <>
                                {order.receivers.length > 1 && (
                                  <sup
                                    style={{
                                      padding: 4,
                                      borderRadius: 50,
                                      float: "left",
                                      background: "#00695c",
                                      color: "#fff",
                                    }}
                                  >
                                    ({order.receivers.length})
                                  </sup>
                                )}
                                <span style={{ padding: 0 }}>
                                  {order.receivers.map(
                                    (r) => r.receiverName || "",
                                  )}
                                </span>
                              </>
                            ) : (
                              "-"
                            )}
                          </Typography>
                        </StyledTooltip>
                      </Box>
                    </TableCell>
                    <StyledTableCell>
                      {getPlaceName(order.place_of_delivery)}
                    </StyledTableCell>
                    <StyledTableCell colSpan={1.5}>
                      {order.sender_name?.substring(0, 20)}
                    </StyledTableCell>

                    <StyledTableCell
                      sx={{ flexWrap: "wrap", display: "list-item" }}
                    >
                      <Typography
                        variant="text.seconday"
                        sx={{
                          paddingLeft: 0,
                          fontWeight: "bold",
                          color: "text.primary",
                        }}
                      >
                        {totalItems.toFixed()} Packages
                      </Typography>
                      <Typography
                        variant="text.seconday"
                        sx={{
                          marginLeft: 4,
                          fontWeight: "bold",
                          color: "text.secondary",
                        }}
                      >
                        {totalWeight.toFixed()} kg
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell sx={{ fontWeight: "bold" }}>
                      <StatusHover
                        items={productsSummary}
                        progress={collection.isPartial ? collection : null}
                      >
                        {collection.isPartial ? (
                          <PartialPulse status={leastStatusLabel}>
                            {statusChip}
                          </PartialPulse>
                        ) : (
                          statusChip
                        )}
                      </StatusHover>
                      {containerCount > 1 && (
                        <Chip
                          size="small"
                          label={`${containerCount} containers`}
                          sx={{
                            display: "flex",
                            width: "fit-content",
                            ml: 2,
                            mt: 1,
                            height: 20,
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            bgcolor: (t) =>
                              t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4",
                            color: (t) =>
                              t.palette.mode === "dark" ? "#8eebe9" : "#0a5250",
                            whiteSpace: "nowrap",
                          }}
                        />
                      )}
                      {delayedCount > 0 && (
                        <Chip
                          label={`Delayed${delayedCount > 1 ? ` (${delayedCount})` : ""}`}
                          size="small"
                          sx={{
                            ml: 1,
                            height: 24,
                            fontSize: "0.65rem",
                            fontWeight: 600,
                            bgcolor: (t) =>
                              t.palette.mode === "dark" ? "#492a38" : "#ffebee",
                            color: (t) =>
                              t.palette.mode === "dark" ? "#e99191" : "#c62828",
                          }}
                        />
                      )}
                    </StyledTableCell>
                    <StyledTableCell>
                      <IconButton
                        size="small"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleOpenActionMenu(e, order);
                        }}
                        title="Actions"
                      >
                        <MoreVertIcon />
                      </IconButton>
                    </StyledTableCell>
                  </StyledTableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        <OrderModalView
          openModal={openModal}
          handleCloseModal={handleCloseModal}
          selectedOrder={selectedOrder}
          modalLoading={modalLoading}
          modalError={modalError}
          places={filterPlaces}
        />
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={handleSnackbarClose}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          <Alert
            onClose={handleSnackbarClose}
            severity={snackbar.severity}
            sx={{ width: "100%" }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
        <AssignModal
          openAssignModal={openAssignModal}
          setOpenAssignModal={setOpenAssignModal}
          selectedOrders={selectedOrders}
          orders={orders}
          containers={containers}
          selectedContainers={selectedContainers}
          setSelectedContainers={setSelectedContainers}
          loadingContainers={loadingContainers}
          fetchContainers={fetchContainers}
          onUpdateAssignedQty={onUpdateAssignedQty}
          onRemoveContainers={onRemoveContainers}
          handleAssign={handleAssign}
          handleReceiverAction={handleReceiverAction}
          onUpdateReceiver={handleUpdateReceiver}
          fetchOrders={fetchOrders}
          places={places}
        />
        <CollectionsModal
          open={openCollectionsModal}
          onClose={() => setOpenCollectionsModal(false)}
          order={collectionsOrder}
          getPlaceName={getPlaceName}
          onSave={async () => {
            refreshOrdersSilently();
            try {
              const { data } = await api.get(
                `/api/orders/${collectionsOrder.id}`,
              );
              setCollectionsOrder(data);
            } catch (err) {
              console.error("Failed to refresh collections order:", err);
            }
          }}
        />
        <Dialog
          open={openFilterModal}
          onClose={() => setOpenFilterModal(false)}
          maxWidth="xs"
          fullWidth
          fullScreen={fullScreen}
        >
          <DialogTitle sx={{ pb: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <FilterListIcon
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                }}
              />
              <Typography variant="h6" fontWeight={800}>
                Filters
              </Typography>
            </Stack>
          </DialogTitle>
          <DialogContent>
            <Stack spacing={1.25} sx={{ mt: 0.5 }}>
              {FILTER_OPTIONS.map((f) => {
                const on = !!filterDraft[f.key];
                return (
                  <Box
                    key={f.key}
                    onClick={() =>
                      setFilterDraft((p) => ({ ...p, [f.key]: !p[f.key] }))
                    }
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      p: 1.5,
                      borderRadius: 2,
                      cursor: "pointer",
                      userSelect: "none",
                      border: "1.5px solid",
                      borderColor: on ? f.color : "divider",
                      bgcolor: on ? f.bg : "background.paper",
                      transition: "all .15s",
                      "&:hover": { borderColor: f.color },
                    }}
                  >
                    <Box>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        sx={{ color: on ? f.color : "text.primary" }}
                      >
                        {f.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {f.hint}
                      </Typography>
                    </Box>
                    <Switch
                      checked={on}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setFilterDraft((p) => ({
                          ...p,
                          [f.key]: e.target.checked,
                        }))
                      }
                      sx={{
                        "& .MuiSwitch-switchBase.Mui-checked": {
                          color: f.color,
                        },
                        "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track":
                          { bgcolor: f.color },
                      }}
                    />
                  </Box>
                );
              })}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={resetFilters} sx={{ textTransform: "none" }}>
              Reset
            </Button>
            <Box sx={{ flex: 1 }} />
            <Button
              onClick={() => setOpenFilterModal(false)}
              sx={{ textTransform: "none" }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={applyFilters}
              sx={{
                textTransform: "none",
                bgcolor: "#0d6c6a",
                "&:hover": { bgcolor: "#0a5250" },
              }}
            >
              Apply
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={openSync}
          onClose={handleCloseSync}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ bgcolor: "#0d6c6a", color: "#fff" }}>
            Sync Tracking IDs from Tracking Sheet
          </DialogTitle>
          <DialogContent sx={{ pt: "20px !important" }}>
            <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
              Upload the tracking sheet export (.xlsx / .csv). Only the{" "}
              <b>Ref ID</b> and <b>Order #</b> columns of the Orders tab are
              used. Matching orders get their Tracking ID overwritten. Split
              shipments (e.g. 38829A / 38829B) are added to the tracking map and
              the order gets the A ref.
            </Alert>
            <Stack direction="row" spacing={2} alignItems="center">
              <Button
                variant="outlined"
                component="label"
                disabled={syncRunning}
                startIcon={<FileDownloadIcon />}
                sx={{ textTransform: "none" }}
              >
                Choose file
                <input
                  type="file"
                  hidden
                  accept=".xlsx,.xls,.csv"
                  onChange={handleSyncFile}
                />
              </Button>
              <Typography variant="body2" color="text.secondary" noWrap>
                {syncFileName || "No file selected"}
              </Typography>
            </Stack>
            {syncParseError && (
              <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                {syncParseError}
              </Alert>
            )}
            {!syncParseError && syncRows.length > 0 && !syncResult && (
              <Alert severity="success" sx={{ mt: 2, borderRadius: 2 }}>
                {syncRows.length} rows ready to sync.
              </Alert>
            )}
            {syncResult && (
              <Box sx={{ mt: 2 }}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Chip
                    color="success"
                    label={`Updated: ${syncResult.updated}`}
                  />
                  <Chip label={`Already correct: ${syncResult.unchanged}`} />
                  <Chip
                    color="primary"
                    variant="outlined"
                    label={`Map added: ${syncResult.mapInserted}`}
                  />
                  <Chip
                    color="primary"
                    variant="outlined"
                    label={`Map updated: ${syncResult.mapUpdated}`}
                  />
                  <Chip
                    color="warning"
                    variant="outlined"
                    label={`Not in system: ${syncResult.unmatched.length}`}
                  />
                  <Chip
                    color="error"
                    variant="outlined"
                    label={`Conflicts: ${syncResult.conflicts.length}`}
                  />
                </Stack>
                {syncResult.conflicts.length > 0 && (
                  <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                    <AlertTitle>Skipped (needs a manual look)</AlertTitle>
                    {syncResult.conflicts.slice(0, 15).map((c, i) => (
                      <div key={i}>
                        {c.orderNo}: {c.reason}
                      </div>
                    ))}
                    {syncResult.conflicts.length > 15 &&
                      `…and ${syncResult.conflicts.length - 15} more`}
                  </Alert>
                )}
                {syncResult.unmatched.length > 0 && (
                  <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                    <AlertTitle>Order # not found in system</AlertTitle>
                    {syncResult.unmatched.slice(0, 30).join(", ")}
                    {syncResult.unmatched.length > 30 &&
                      ` …and ${syncResult.unmatched.length - 30} more`}
                  </Alert>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseSync} disabled={syncRunning}>
              {syncResult ? "Close" : "Cancel"}
            </Button>
            <Button
              variant="contained"
              onClick={runTrackingSync}
              disabled={syncRunning || !syncRows.length}
              startIcon={
                syncRunning ? (
                  <CircularProgress size={16} color="inherit" />
                ) : null
              }
              sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5250" } }}
            >
              {syncRunning ? "Syncing..." : "Sync Now"}
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={openDirectAssign}
          onClose={handleCloseDirectAssign}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            Select Containers for All Selected Orders ({numSelected})
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Choose one or more containers to assign to all shipping details of
              the selected orders (full quantity).
            </Typography>
            {loadingContainers ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <Autocomplete
                value={directSelectedContainers}
                onChange={(event, newValue) =>
                  setDirectSelectedContainers(newValue)
                }
                options={containers}
                getOptionLabel={(option) => option?.container_number || ""}
                isOptionEqualToValue={(option, value) =>
                  option.cid === value?.cid
                }
                renderOption={(props, option) => (
                  <li {...props} key={option.cid}>
                    <Box
                      sx={{
                        width: "100%",
                        display: "flex",
                        flexDirection: { xs: "column", sm: "row" },
                        justifyContent: "space-between",
                        alignItems: { xs: "flex-start", sm: "center" },
                        gap: 1,
                        py: 0.5,
                      }}
                    >
                      <Box>
                        <Typography fontWeight={600}>
                          {option.container_number}
                        </Typography>

                        <Typography variant="caption" color="text.secondary">
                          {option.container_size} {option.container_type}
                        </Typography>
                      </Box>

                      <Chip
                        label={option.owner_type || "N/A"}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    </Box>
                  </li>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Container"
                    placeholder="Search container..."
                    fullWidth
                  />
                )}
                sx={{ mt: 1 }}
              />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDirectAssign}>Cancel</Button>
            <Button
              onClick={handleDirectAssign}
              variant="contained"
              disabled={!directSelectedContainers || loadingContainers}
              startIcon={<AssignmentIcon />}
            >
              Assign Container
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={openStatusDialog}
          onClose={handleCloseStatusDialog}
          maxWidth="sm"
          fullWidth
          fullScreen={fullScreen}
          PaperProps={{ sx: { borderRadius: fullScreen ? 0 : 3 } }}
        >
          <DialogTitle
            sx={{
              bgcolor: "#0d6c6a",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              py: 1.5,
            }}
          >
            <Box>
              <Typography variant="h6" fontWeight="bold" lineHeight={1.2}>
                Update Status
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.85, mt: 1 }}>
                Order: {selectedOrderForUpdate?.rgl_booking_number || "-"}
              </Typography>
            </Box>
            <IconButton
              onClick={handleCloseStatusDialog}
              size="small"
              sx={{ color: "#fff" }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: "20px !important", px: { xs: 2, sm: 3 } }}>
            <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
              Notifications will be sent based on configured rules.
            </Alert>
            {selectedItemDelivered && (
              <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
                This item is already delivered. Status is locked; you can still
                update the ETA or send a notification.
              </Alert>
            )}

            <Stack spacing={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Receiver</InputLabel>
                <Select
                  value={selectedReceiverForUpdate?.id || ""}
                  label="Receiver"
                  onChange={handleReceiverChange}
                >
                  {selectedOrderForUpdate?.receivers?.map((rec) => (
                    <MenuItem key={rec.id} value={rec.id}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ width: "100%", gap: 1 }}
                      >
                        <Typography variant="body2" noWrap>
                          {rec.receiverName}
                        </Typography>
                        <StatusChip
                          status={rec.status}
                          size="small"
                          height={18}
                        />
                      </Stack>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth size="small">
                <InputLabel>Item</InputLabel>
                <Select
                  value={selectedReceiverForUpdateDetails?.itemRef || ""}
                  label="Item"
                  onChange={handleShippingChange}
                  disabled={!selectedReceiverForUpdate}
                  renderValue={(val) => {
                    const it = selectedReceiverForUpdate?.shippingdetails?.find(
                      (r) => r.itemRef === val,
                    );
                    return it
                      ? `${it.category || "-"} — ${it.subcategory || "-"}`
                      : val;
                  }}
                >
                  {selectedReceiverForUpdate?.shippingdetails?.map((rec) => (
                    <MenuItem key={rec.itemRef} value={rec.itemRef}>
                      <Tooltip
                        title={`Item Ref: ${rec.itemRef}`}
                        placement="right"
                        arrow
                      >
                        <Box
                          sx={{
                            width: "100%",
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 1,
                          }}
                        >
                          <Typography variant="body2" fontWeight={600}>
                            {rec.category || "-"} — {rec.subcategory || "-"}
                          </Typography>
                          {isItemDelivered(rec) && (
                            <Chip
                              label="Delivered"
                              size="small"
                              sx={{ height: 18, fontSize: "0.65rem" }}
                            />
                          )}
                        </Box>
                      </Tooltip>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {(selectedReceiverForUpdateDetails?.containerDetails?.length ||
                0) > 1 && (
                <FormControl fullWidth size="small">
                  <InputLabel>Container</InputLabel>
                  <Select
                    value={selectedCid}
                    label="Container"
                    onChange={handleContainerChange}
                  >
                    {selectedReceiverForUpdateDetails.containerDetails.map(
                      (cd) => (
                        <MenuItem
                          key={cd.container.cid}
                          value={cd.container.cid}
                        >
                          {cd.container.container_number} ({cd.assign_total_box}{" "}
                          boxes)
                        </MenuItem>
                      ),
                    )}
                  </Select>
                </FormControl>
              )}

              <Divider />

              <Grid container spacing={2}>
                <Grid item size={{ xs: 12, sm: 6, md: 6 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={selectedStatus}
                      label="Status"
                      onChange={handleStatusChange}
                      disabled={selectedItemDelivered}
                    >
                      {statuses.map((status) => (
                        <MenuItem
                          key={status.id}
                          value={status.order_status}
                          disabled={isBackwardStatus(
                            statusRankMap,
                            currentItemStatus,
                            status.order_status,
                          )}
                        >
                          {status.order_status}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item size={{ xs: 12, sm: 6, md: 6 }}>
                  <TextField
                    label="ETA"
                    type="date"
                    size="small"
                    fullWidth
                    value={selectedEta}
                    onChange={(e) => setSelectedEta(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    disabled={!selectedReceiverForUpdateDetails}
                    error={etaInvalid}
                    helperText={
                      etaInvalid
                        ? `Pick a date between ${etaRange.min} and ${etaRange.max}`
                        : ""
                    }
                    inputProps={etaRange}
                  />
                </Grid>
              </Grid>
              <Alert
                severity={canBoth || canStatus || canEta ? "success" : "info"}
                variant="outlined"
                sx={{ borderRadius: 2, py: 0.25 }}
              >
                {canBoth || (canStatus && etaChanged)
                  ? `Update will change the status to "${selectedStatus}" and the ETA to ${fmtEtaDMY(selectedEta)}.`
                  : canStatus
                    ? `Update will change only the status to "${selectedStatus}". The ETA stays ${fmtEtaDMY(baseEta) || "as is"}.`
                    : canEta
                      ? `Update will change only the ETA to ${fmtEtaDMY(selectedEta)}. The status stays "${currentItemStatus || "as is"}".`
                      : needsCid
                        ? "Select a container first."
                        : selectedItemDelivered
                          ? "This item is delivered, only a notification can be sent."
                          : "Change the status and/or ETA to enable Update."}
              </Alert>
            </Stack>
          </DialogContent>
          <DialogActions
            sx={{
              px: { xs: 2, sm: 3 },
              py: 2,
              gap: 1,
              flexWrap: "wrap",
              justifyContent: { xs: "stretch", sm: "flex-end" },
              "& > :not(style)": { m: 0 },
              "& .MuiButton-root": {
                flex: { xs: "1 1 45%", sm: "0 0 auto" },
                borderRadius: 2,
                textTransform: "none",
              },
            }}
          >
            <Button onClick={handleCloseStatusDialog} color="inherit">
              Cancel
            </Button>
            <Button
              onClick={handleNotify}
              disabled={isLoading || needsCid}
              variant="outlined"
              sx={{
                borderColor: "#0d6c6a",
                color: (t) =>
                  t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
              }}
            >
              Notify
            </Button>
            <Button
              onClick={(e) => setUpdateMenuAnchor(e.currentTarget)}
              disabled={
                isLoading || etaSaving || !updateOptions.some((o) => o.enabled)
              }
              variant="contained"
              endIcon={<KeyboardArrowDownIcon />}
              sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5250" } }}
            >
              Update
            </Button>
            <Menu
              anchorEl={updateMenuAnchor}
              open={!!updateMenuAnchor}
              onClose={() => setUpdateMenuAnchor(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
            >
              {updateOptions.map((o) => (
                <MenuItem
                  key={o.key}
                  disabled={!o.enabled}
                  onClick={() => {
                    setUpdateMenuAnchor(null);
                    o.run();
                  }}
                >
                  {o.label}
                </MenuItem>
              ))}
            </Menu>
          </DialogActions>
        </Dialog>
        <Menu
          open={!!menuPosition}
          onClose={handleCloseActionMenu}
          anchorReference="anchorPosition"
          anchorPosition={menuPosition}
        >
          {!readOnlyRole && [
            <MenuItem
              key="status"
              onClick={() => {
                handleStatusUpdate(actionMenuOrder);
                handleCloseActionMenu();
              }}
            >
              <UpdateIcon fontSize="small" sx={{ mr: 1.5 }} />
              Update Status
            </MenuItem>,
            <MenuItem
              key="docs"
              onClick={() => {
                handleDocuments(actionMenuOrder.id);
                handleCloseActionMenu();
              }}
            >
              <DescriptionIcon fontSize="small" sx={{ mr: 1.5 }} />
              Documents
            </MenuItem>,
          ]}
          <MenuItem
            onClick={() => {
              handleView(actionMenuOrder.id);
              handleCloseActionMenu();
            }}
          >
            <VisibilityIcon fontSize="small" sx={{ mr: 1.5 }} />
            View Details
          </MenuItem>
          {!readOnlyRole && [
            <MenuItem
              key="edit"
              onClick={() => {
                handleEdit(actionMenuOrder.id);
                handleCloseActionMenu();
              }}
            >
              <EditIcon fontSize="small" sx={{ mr: 1.5 }} />
              Edit
            </MenuItem>,
            <MenuItem
              key="collections"
              onClick={async () => {
                const orderToOpen = actionMenuOrder;
                handleCloseActionMenu();
                try {
                  const { data } = await api.get(
                    `/api/orders/${orderToOpen.id}`,
                  );
                  setCollectionsOrder(data);
                  setOpenCollectionsModal(true);
                } catch (err) {
                  setSnackbar({
                    open: true,
                    message: "Failed to load order for collections",
                    severity: "error",
                  });
                }
              }}
            >
              <CargoIcon fontSize="small" sx={{ mr: 1.5 }} />
              Add Collections
            </MenuItem>,
          ]}
        </Menu>
      </Paper>
    </>
  );
};
export default OrdersList;
