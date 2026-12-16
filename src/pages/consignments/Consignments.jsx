import { useState, useEffect, useCallback, useMemo, useContext } from "react";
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
  TablePagination,
  Paper,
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
} from "@mui/material";
import { AppContext } from "../../context/AppContext";
import {
  MobileCard,
  MobileCardEmpty,
  MobileCardList,
  useIsPhone,
} from "../../components/common/MobileCards";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  ReceiptLongOutlined as OrdersIcon,
  Inventory2Outlined as ItemsIcon,
  ViewInArOutlined as ContainerIcon,
} from "@mui/icons-material";
import { TimerReset } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../../libs/client";
import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import { useLoading } from "../../context/LoadingContext";
import { useAuth } from "../../context/AuthContext";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EditAccessDialog from "../../components/consignments/EditAccessDialog";
import ManifestPrintDialog from "../../components/consignments/ManifestPrintDialog";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import {
  isLockedStatus,
  consignmentLockedMessage,
  buildStatusRankMap,
  isBackwardStatus,
} from "../../constants/lockedStatuses";
import {
  ContainersHover,
  EtaBadge,
  HoverPill,
  ItemsHover,
  OrdersHover,
  StyledTableHeadCell,
  StyledTableRow,
} from "../../components/consignments/Consignments.parts";
import { hoverTooltipBase } from "../../utils/consignments/Consignments.helpers";

applyPlugin(jsPDF);

export default function Consignments() {
  const isPhone = useIsPhone();
  const navigate = useNavigate();
  const { statuses } = useContext(AppContext);
  const { isLoading, setIsLoading } = useLoading();
  const { isSuperAdmin, isAdmin, isAccounts } = useAuth();
  const canGrantAccess = isSuperAdmin() || isAdmin();
  const readOnlyRole = isAccounts();
  const canSelect = canGrantAccess || !readOnlyRole;
  const [printOpen, setPrintOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [consignments, setConsignments] = useState([]);
  const [orderBy] = useState("created_at");
  const [order] = useState("desc");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filters, setFilters] = useState({
    consignment_id: "",
    status: "",
    container_number: "",
    vessel_id: "",
    voyage: "",
    date_field: "created_at",
    date_from: "",
    date_to: "",
  });
  const [vessels, setVessels] = useState([]);
  const [selected, setSelected] = useState([]);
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
  const [, setError] = useState(null);

  const params = useMemo(
    () => ({
      page: page + 1,
      limit: rowsPerPage,
      order_by: orderBy,
      order,
      consignment_id: filters.consignment_id || undefined,
      container_number: filters.container_number || undefined,
      status: filters.status || undefined,
      vessel_id: filters.vessel_id || undefined,
      voyage: filters.voyage || undefined,
      date_field:
        filters.date_from || filters.date_to ? filters.date_field : undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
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

  useEffect(() => {
    let active = true;
    api
      .get("/api/options/vessels")
      .then((res) => {
        const d = res.data;
        const list = Array.isArray(d) ? d : d?.data || d?.vessels || [];
        if (active)
          setVessels(
            [...list].sort((a, b) =>
              String(a?.name ?? "").localeCompare(
                String(b?.name ?? ""),
                undefined,
                { sensitivity: "base", numeric: true },
              ),
            ),
          );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

  const hasAdvancedFilters =
    filters.vessel_id || filters.voyage || filters.date_from || filters.date_to;
  const clearAdvancedFilters = () => {
    setFilters((prev) => ({
      ...prev,
      vessel_id: "",
      voyage: "",
      date_field: "created_at",
      date_from: "",
      date_to: "",
    }));
    setPage(0);
  };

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

  return (
    <Paper
      sx={{
        p: { xs: 1.5, sm: 3 },
        borderRadius: 3,
        boxShadow: 3,
        bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
      }}
    >
      <Stack
        direction={{ xs: "column", lg: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", lg: "center" }}
        spacing={{ xs: 1.5, lg: 0 }}
        mb={3}
      >
        <Typography variant="h4" fontWeight="bold" color="#f58220">
          Consignments
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          flexWrap={{ xs: "wrap", lg: "nowrap" }}
          useFlexGap
          sx={(theme) => ({
            [theme.breakpoints.down("lg")]: {
              width: "100%",
              "& > .MuiButton-root": {
                flex: "1 1 calc(50% - 8px)",
                minWidth: 0,
                whiteSpace: "normal",
                lineHeight: 1.25,
              },
            },
          })}
        >
          {canGrantAccess && (
            <Button
              variant="outlined"
              startIcon={<ManageAccountsIcon />}
              disabled={selected.length === 0}
              onClick={() => setAccessOpen(true)}
              sx={{
                borderColor: "#0d6c6a",
                color: (t) =>
                  t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
              }}
            >
              Edit Access{selected.length ? ` (${selected.length})` : ""}
            </Button>
          )}
          {!readOnlyRole && (
            <Button
              variant="outlined"
              startIcon={<PrintOutlinedIcon />}
              disabled={selected.length === 0}
              onClick={() => setPrintOpen(true)}
              sx={{ borderColor: "#f58220", color: "#f58220" }}
            >
              Print Manifests{selected.length ? ` (${selected.length})` : ""}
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

      <Stack
        direction="row"
        flexWrap={{ xs: "wrap", sm: "nowrap" }}
        useFlexGap
        spacing={2}
        mb={3}
        sx={(theme) => ({
          [theme.breakpoints.down("sm")]: {
            "& > *": { flex: "1 1 calc(50% - 8px)", minWidth: 140 },
          },
        })}
      >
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

      <Stack
        direction="row"
        flexWrap={{ xs: "wrap", md: "nowrap" }}
        useFlexGap
        spacing={2}
        mb={3}
        alignItems={{ md: "center" }}
        sx={(theme) => ({
          [theme.breakpoints.down("md")]: {
            "& > *": { flex: "1 1 calc(50% - 8px)", minWidth: 140 },
          },
        })}
      >
        <FormControl size="small" fullWidth>
          <InputLabel>Vessel</InputLabel>
          <Select
            name="vessel_id"
            value={filters.vessel_id}
            label="Vessel"
            onChange={handleFilterChange}
          >
            <MenuItem value="">All</MenuItem>
            {vessels.map((v) => (
              <MenuItem key={v.id} value={String(v.id)}>
                {v.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="Search Voyage"
          name="voyage"
          value={filters.voyage}
          onChange={handleFilterChange}
          size="small"
          fullWidth
        />

        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel>Date by</InputLabel>
          <Select
            name="date_field"
            value={filters.date_field}
            label="Date by"
            onChange={handleFilterChange}
          >
            <MenuItem value="created_at">Created</MenuItem>
            <MenuItem value="eta">ETA</MenuItem>
          </Select>
        </FormControl>

        <TextField
          label="From"
          name="date_from"
          type="date"
          value={filters.date_from}
          onChange={handleFilterChange}
          size="small"
          fullWidth
          InputLabelProps={{ shrink: true }}
          inputProps={{ max: filters.date_to || undefined }}
        />

        <TextField
          label="To"
          name="date_to"
          type="date"
          value={filters.date_to}
          onChange={handleFilterChange}
          size="small"
          fullWidth
          InputLabelProps={{ shrink: true }}
          inputProps={{ min: filters.date_from || undefined }}
        />

        <Button
          size="small"
          onClick={clearAdvancedFilters}
          disabled={!hasAdvancedFilters}
          sx={{ whiteSpace: "nowrap" }}
        >
          Clear
        </Button>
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

      {isPhone ? (
        <Box sx={{ mb: 3 }}>
          {canSelect && (
            <Box sx={{ display: "flex", alignItems: "center", mb: 1, pl: 0.5 }}>
              <Checkbox
                size="small"
                checked={allPageSelected}
                indeterminate={!allPageSelected && somePageSelected}
                onChange={togglePage}
              />
              <Typography variant="body2" color="text.secondary">
                {selected.length > 0
                  ? `${selected.length} selected`
                  : "Select all on this page"}
              </Typography>
            </Box>
          )}
          <MobileCardList>
            {isLoading ? (
              <MobileCardEmpty>
                <CircularProgress />
              </MobileCardEmpty>
            ) : consignments.length === 0 ? (
              <MobileCardEmpty>No consignments found</MobileCardEmpty>
            ) : (
              consignments.map((row) => (
                <MobileCard
                  key={row.id}
                  selected={selected.includes(row.id)}
                  onClick={() => handleView(row.id)}
                  leading={
                    canSelect && (
                      <Checkbox
                        size="small"
                        checked={selected.includes(row.id)}
                        onChange={() => toggleRow(row.id)}
                      />
                    )
                  }
                  title={row.consignment_number || "N/A"}
                  subtitle={`Created ${renderDate(row.created_at)}`}
                  status={renderStatus(row.status)}
                  fields={[
                    {
                      label: "Shipper",
                      value:
                        row.shipperName?.substring(0, 20) ||
                        row.shipper?.substring(0, 20) ||
                        "N/A",
                    },
                    {
                      label: "Consignee",
                      value:
                        row.consigneeName?.substring(0, 20) ||
                        row.consignee?.substring(0, 20) ||
                        "N/A",
                    },
                    {
                      label: "Arrival Date",
                      value: <EtaBadge eta={row.eta} render={renderDate} />,
                    },
                    { label: "Gross Wt", value: `${row.gross_weight || 0} kg` },
                    {
                      label: "Orders",
                      value: (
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
                      ),
                    },
                    {
                      label: "Delivered Items",
                      value: (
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
                      ),
                    },
                    (row.containers || []).length > 0 && {
                      label: "Containers",
                      full: true,
                      value: (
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
                      ),
                    },
                  ]}
                  footer={
                    <Stack
                      direction="row"
                      spacing={1}
                      justifyContent="flex-end"
                    >
                      <IconButton
                        size="small"
                        onClick={() => handleView(row.id)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                      {!readOnlyRole && (
                        <>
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
                              <TimerReset size={20} />
                            )}
                          </IconButton>
                        </>
                      )}
                    </Stack>
                  }
                />
              ))
            )}
          </MobileCardList>
        </Box>
      ) : (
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
                {canSelect && (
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
                    {canSelect && (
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
                                color: (t) =>
                                  t.palette.mode === "dark"
                                    ? "#8eebe9"
                                    : "#0d6c6a",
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
      )}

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

      <ManifestPrintDialog
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        consignmentIds={selected}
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
