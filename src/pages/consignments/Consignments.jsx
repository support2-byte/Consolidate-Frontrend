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
  FormHelperText,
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
  Autocomplete,
} from "@mui/material";
import { AppContext } from "../../context/AppContext";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  ReceiptLongOutlined as OrdersIcon,
  Inventory2Outlined as ItemsIcon,
  ViewInArOutlined as ContainerIcon,
  FilterList as FilterIcon,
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
import { useIsPhone } from "../../components/common/MobileCards";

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
  const [filtersOpen, setFiltersOpen] = useState(false);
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
    remarks: "",
    vessel_id: "",
    voyage: "",
    date_field: "created_at",
    date_from: "",
    date_to: "",
  });
  const [vessels, setVessels] = useState([]);
  const [voyages, setVoyages] = useState([]);
  const [remarkOptions, setRemarkOptions] = useState([]);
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
      remarks: filters.remarks.trim() || undefined,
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
      setVoyages(data.voyages || []);
      setRemarkOptions(data.remark_options || []);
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

  const handleVesselChange = (e) => {
    const { value } = e.target;
    setFilters((prev) => ({ ...prev, vessel_id: value, voyage: "" }));
    if (!value) setVoyages([]);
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

  const dateActive = Boolean(filters.date_from || filters.date_to);
  const activeFilterCount = [
    filters.vessel_id,
    filters.voyage,
    filters.remarks.trim(),
    dateActive,
  ].filter(Boolean).length;
  const hasAdvancedFilters = activeFilterCount > 0;
  const clearAdvancedFilters = () => {
    setFilters((prev) => ({
      ...prev,
      vessel_id: "",
      voyage: "",
      remarks: "",
      date_field: "created_at",
      date_from: "",
      date_to: "",
    }));
    setPage(0);
  };

  const clearFilter = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(0);
  };
  const vesselName =
    vessels.find((v) => String(v.id) === filters.vessel_id)?.name ||
    filters.vessel_id;
  const dateLabel = `${filters.date_field === "eta" ? "ETA" : "Created"}: ${
    filters.date_from || "…"
  } → ${filters.date_to || "…"}`;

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
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
        useFlexGap
        sx={{
          flexWrap: { xs: "wrap", sm: "nowrap" },
          gap: { xs: 1.5, sm: 0 },
        }}
      >
        <Typography variant="h4" fontWeight="bold" color="#f58220">
          Consignments
        </Typography>
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{
            flexWrap: { xs: "wrap", sm: "nowrap" },
            width: { xs: "100%", sm: "auto" },
            "& > .MuiButton-root": {
              flex: { xs: "1 1 140px", sm: "0 1 auto" },
            },
          }}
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

        <Button
          variant={hasAdvancedFilters ? "contained" : "outlined"}
          startIcon={<FilterIcon />}
          onClick={() => setFiltersOpen(true)}
          sx={{
            whiteSpace: "nowrap",
            flexShrink: 0,
            ...(hasAdvancedFilters
              ? { bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5a59" } }
              : {
                  borderColor: "#0d6c6a",
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                }),
          }}
        >
          Filters{hasAdvancedFilters ? ` (${activeFilterCount})` : ""}
        </Button>
      </Stack>

      {hasAdvancedFilters && (
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" mb={3}>
          {filters.vessel_id && (
            <Chip
              size="small"
              label={`Vessel: ${vesselName}`}
              onDelete={() => clearFilter({ vessel_id: "", voyage: "" })}
            />
          )}
          {filters.voyage && (
            <Chip
              size="small"
              label={`Voyage: ${filters.voyage}`}
              onDelete={() => clearFilter({ voyage: "" })}
            />
          )}
          {filters.remarks.trim() && (
            <Chip
              size="small"
              label={`Remarks: ${filters.remarks.trim()}`}
              onDelete={() => clearFilter({ remarks: "" })}
              sx={{ maxWidth: 320 }}
            />
          )}
          {dateActive && (
            <Chip
              size="small"
              label={dateLabel}
              onDelete={() =>
                clearFilter({
                  date_field: "created_at",
                  date_from: "",
                  date_to: "",
                })
              }
            />
          )}
          <Button size="small" onClick={clearAdvancedFilters}>
            Clear all
          </Button>
        </Stack>
      )}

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
                    {row.shipperName?.substring(0, isPhone ? undefined : 20) ||
                      row.shipper?.substring(0, isPhone ? undefined : 20) ||
                      "N/A"}
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, wordBreak: "break-word" }}>
                    {row.consigneeName?.substring(
                      0,
                      isPhone ? undefined : 20,
                    ) ||
                      row.consignee?.substring(0, isPhone ? undefined : 20) ||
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

      <Dialog
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            fontWeight: 700,
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
          }}
        >
          <FilterIcon />
          Filters
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <Box>
              <Typography variant="overline" color="text.secondary">
                Vessel & voyage
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                  gap: 2,
                  mt: 1,
                }}
              >
                <FormControl size="small" fullWidth>
                  <InputLabel>Vessel</InputLabel>
                  <Select
                    name="vessel_id"
                    value={filters.vessel_id}
                    label="Vessel"
                    onChange={handleVesselChange}
                  >
                    <MenuItem value="">All</MenuItem>
                    {vessels.map((v) => (
                      <MenuItem key={v.id} value={String(v.id)}>
                        {v.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl
                  size="small"
                  fullWidth
                  disabled={!filters.vessel_id}
                >
                  <InputLabel>Voyage</InputLabel>
                  <Select
                    name="voyage"
                    value={
                      voyages.includes(filters.voyage) ? filters.voyage : ""
                    }
                    label="Voyage"
                    onChange={handleFilterChange}
                  >
                    <MenuItem value="">All</MenuItem>
                    {voyages.map((v) => (
                      <MenuItem key={v} value={v}>
                        {v}
                      </MenuItem>
                    ))}
                  </Select>
                  {!filters.vessel_id && (
                    <FormHelperText>Select a vessel first</FormHelperText>
                  )}
                </FormControl>
              </Box>
            </Box>

            <Box>
              <Typography variant="overline" color="text.secondary">
                Date range
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr 1fr" },
                  gap: 2,
                  mt: 1,
                }}
              >
                <FormControl size="small" fullWidth>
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
              </Box>
            </Box>

            <Box>
              <Typography variant="overline" color="text.secondary">
                Remarks
              </Typography>
              <Autocomplete
                freeSolo
                size="small"
                fullWidth
                sx={{ mt: 1 }}
                options={remarkOptions}
                value={filters.remarks || null}
                inputValue={filters.remarks}
                onInputChange={(_, v) => {
                  setFilters((prev) => ({ ...prev, remarks: v }));
                  setPage(0);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search or select a remark"
                    helperText="Only remarks containing Sno or SR NO."
                  />
                )}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={clearAdvancedFilters} disabled={!hasAdvancedFilters}>
            Clear all
          </Button>
          <Box sx={{ flex: 1 }} />
          <Button
            variant="contained"
            onClick={() => setFiltersOpen(false)}
            sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5a59" } }}
          >
            Done{hasAdvancedFilters ? ` (${rowCount})` : ""}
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
