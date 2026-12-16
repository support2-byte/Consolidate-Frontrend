import { useEffect, useMemo, useState } from "react";
import { api } from "../../libs/client";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Checkbox,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Stack,
  TablePagination,
  TextField,
  InputAdornment,
  ToggleButton,
  ToggleButtonGroup,
  MenuItem,
  useMediaQuery,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import SyncIcon from "@mui/icons-material/Sync";
import SearchIcon from "@mui/icons-material/Search";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CloseIcon from "@mui/icons-material/Close";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  MobileCard,
  MobileCardEmpty,
  MobileCardList,
  useIsPhone,
} from "./MobileCards";

const TEAL = "#1a7a6e";
const ORANGE = "#e07b2a";

const displayValue = (v) =>
  typeof v === "boolean" ? (v ? "Active" : "Inactive") : (v ?? "");

export default function CrudPage({
  title,
  endpoint,
  columns,
  rows: externalRows,
  loading: externalLoading,
  onDelete,
  onReloadZoho,
  canFullSync = false,
  onSyncRow,
  lastSync,
  typeField = "type",
  enableImportFromDoc = false,
  onImportComplete,
  extraFilter,
}) {
  const isControlled = externalRows !== undefined;
  const [internalRows, setInternalRows] = useState([]);
  const [internalLoading, setInternalLoading] = useState(false);
  const [zohoSyncing, setZohoSyncing] = useState(false);
  const [syncConfirmMode, setSyncConfirmMode] = useState(null);
  const [rowSyncingId, setRowSyncingId] = useState(null);

  const fullScreenImportModal = useMediaQuery("(max-width:600px)");
  const isPhone = useIsPhone();

  const rows = isControlled ? externalRows : internalRows;
  const loading = isControlled ? !!externalLoading : internalLoading;

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [extraFilterValue, setExtraFilterValue] = useState("all");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const navigate = useNavigate();

  const [importDocModalOpen, setImportDocModalOpen] = useState(false);
  const [importDocLoading, setImportDocLoading] = useState(false);
  const [importCandidates, setImportCandidates] = useState([]);
  const [selectedCandidateKeys, setSelectedCandidateKeys] = useState(new Set());
  const [importSaving, setImportSaving] = useState(false);
  const newCandidates = importCandidates.filter((c) => !c.isExisting);

  const buildCandidateKey = (formId, kind, id) => `${formId}-${kind}-${id}`;

  const normalize = (v) => (v || "").toString().trim().toLowerCase();

  const openImportDocModal = async () => {
    setImportDocModalOpen(true);
    setSelectedCandidateKeys(new Set());
    setImportDocLoading(true);
    try {
      const { data } = await api.get("/api/orders/booking/list");

      const existingEmails = new Set(
        (rows || []).map((c) => normalize(c.email)).filter(Boolean),
      );
      const existingPhones = new Set(
        (rows || []).map((c) => normalize(c.phone_number)).filter(Boolean),
      );

      const candidates = [];
      (data || []).forEach((form) => {
        (form.senders || []).forEach((s) => {
          const isExisting =
            (s.email && existingEmails.has(normalize(s.email))) ||
            (s.phone && existingPhones.has(normalize(s.phone)));
          candidates.push({
            key: buildCandidateKey(form.id, "sender", s.id),
            formId: form.id,
            formLabel: `${form.form_id} — ${form.company?.company || ""}`,
            kind: "sender",
            name: s.name || "",
            email: s.email || "",
            phone: s.phone || "",
            address: s.address || "",
            isExisting,
          });
        });
        (form.receivers || []).forEach((r) => {
          const isExisting =
            (r.email && existingEmails.has(normalize(r.email))) ||
            (r.phone && existingPhones.has(normalize(r.phone)));
          candidates.push({
            key: buildCandidateKey(form.id, "receiver", r.id),
            formId: form.id,
            formLabel: `${form.form_id} — ${form.company?.company || ""}`,
            kind: "receiver",
            name: r.name || "",
            email: r.email || "",
            phone: r.phone || "",
            address: r.address || "",
            isExisting,
          });
        });
      });
      setImportCandidates(candidates);
    } catch (err) {
      console.error(
        "[openImportDocModal] Error:",
        err.response?.data || err.message,
      );
      showToast(
        err.response?.data?.error || "Failed to fetch booking forms",
        "error",
      );
    } finally {
      setImportDocLoading(false);
    }
  };

  const closeImportDocModal = () => {
    setImportDocModalOpen(false);
    setImportCandidates([]);
    setSelectedCandidateKeys(new Set());
  };

  const toggleCandidate = (key) => {
    const candidate = importCandidates.find((c) => c.key === key);
    if (candidate?.isExisting) return;
    setSelectedCandidateKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAll = () =>
    setSelectedCandidateKeys(
      selectedCandidateKeys.size === newCandidates.length
        ? new Set()
        : new Set(newCandidates.map((c) => c.key)),
    );

  const handleImportSelected = async () => {
    const selected = importCandidates.filter((c) =>
      selectedCandidateKeys.has(c.key),
    );
    if (!selected.length) return;

    setImportSaving(true);
    try {
      const payload = {
        customers: selected.map((c) => ({
          name: c.name,
          email: c.email,
          phone: c.phone,
          address: c.address,
          contact_type: "customer",
          type: c.kind,
        })),
      };
      const { data } = await api.post(
        "/api/customers/import-from-doc",
        payload,
      );
      showToast(
        `Imported ${data.imported} customer(s) successfully!`,
        "success",
      );
      closeImportDocModal();
      if (onImportComplete) {
        onImportComplete();
      } else if (!isControlled) {
        await load();
      }
    } catch (err) {
      console.error(
        "[handleImportSelected] Error:",
        err.response?.data || err.message,
      );
      showToast(
        err.response?.data?.error || "Failed to import customers",
        "error",
      );
    } finally {
      setImportSaving(false);
    }
  };

  const showToast = (message, severity = "success") => {
    toast[severity] ? toast[severity](message) : toast(message);
  };

  const load = async () => {
    if (isControlled) return;
    try {
      setInternalLoading(true);
      const response = await api.get(endpoint);
      setInternalRows(response.data);
    } catch (err) {
      console.error("Failed to load data", err);
      showToast("Failed to load data", "error");
    } finally {
      setInternalLoading(false);
    }
  };

  useEffect(() => {
    if (!isControlled) load();
  }, []);

  const startAdd = () => navigate(`/${title.toLowerCase()}/add`);
  const startEdit = (row) =>
    navigate(`/${title.toLowerCase()}/${row.zoho_id}/edit`);

  const loadZoho = async () => {
    const mode = syncConfirmMode;
    setSyncConfirmMode(null);
    setZohoSyncing(true);
    try {
      await onReloadZoho(mode);
      showToast(
        mode === "full"
          ? "Full Zoho sync completed!"
          : "Recent Zoho customers synced!",
        "success",
      );
    } catch (err) {
      console.error("Failed to sync Zoho data:", err);
      showToast(
        `Failed to sync: ${err.response?.data?.error || err.message}`,
        "error",
      );
    } finally {
      setZohoSyncing(false);
    }
  };

  const handleSyncRow = async (row) => {
    setRowSyncingId(row.zoho_id);
    try {
      await onSyncRow(row.zoho_id);
      showToast("Customer synced from Zoho!", "success");
    } catch (err) {
      showToast(
        `Failed to sync: ${err.response?.data?.error || err.message}`,
        "error",
      );
    } finally {
      setRowSyncingId(null);
    }
  };

  const handleDeleteClick = (id) => {
    setDeleteId(id);
    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      if (onDelete) {
        await onDelete(deleteId);
      } else {
        await api.delete(`${endpoint}/${deleteId}`);
        await load();
      }
      showToast("Record deleted successfully!", "success");
    } catch {
      showToast("Failed to delete record", "error");
    }
    setConfirmOpen(false);
    setDeleteId(null);
  };

  const handleChangePage = (_e, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const handleTypeFilterChange = (_e, newValue) => {
    if (newValue !== null) {
      setTypeFilter(newValue);
      setPage(0);
    }
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(0);
  };

  const filteredRows = useMemo(() => {
    let result = rows;

    if (typeFilter !== "all") {
      result = result.filter(
        (row) => String(row[typeField] ?? "").toLowerCase() === typeFilter,
      );
    }

    if (extraFilter && extraFilterValue !== "all") {
      result = result.filter(
        (row) => String(row[extraFilter.key] ?? "") === extraFilterValue,
      );
    }

    const term = searchTerm.trim().toLowerCase();
    if (term) {
      result = result.filter((row) =>
        columns.some((c) =>
          String(row[c.key] ?? "")
            .toLowerCase()
            .includes(term),
        ),
      );
    }

    return result;
  }, [
    rows,
    typeFilter,
    extraFilter,
    extraFilterValue,
    searchTerm,
    columns,
    typeField,
  ]);

  const paginatedRows = filteredRows.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <Box sx={{ p: { xs: 0.5, sm: 2, md: 3 } }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
          flexWrap: "wrap",
          gap: 1.5,
        }}
      >
        <Typography variant="h4" fontWeight="bold" color="#f58220">
          {title}
        </Typography>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          {enableImportFromDoc && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<UploadFileIcon />}
              onClick={openImportDocModal}
              sx={{
                borderColor: ORANGE,
                color: ORANGE,
                fontWeight: 600,
                "&:hover": { borderColor: ORANGE, bgcolor: (t) => t.palette.mode === "dark" ? "#523e35" : "#fdf1e7" },
              }}
            >
              Import from Doc
            </Button>
          )}
          {onReloadZoho && (
            <Button
              variant="outlined"
              size="small"
              startIcon={
                zohoSyncing ? (
                  <CircularProgress size={16} sx={{ color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL }} />
                ) : (
                  <SyncIcon />
                )
              }
              onClick={() => setSyncConfirmMode("recent")}
              disabled={zohoSyncing}
              sx={{
                borderColor: TEAL,
                color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                fontWeight: 600,
                "&:hover": { borderColor: TEAL, bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#e6f4f1" },
              }}
            >
              Sync Zoho
            </Button>
          )}
          {onReloadZoho && canFullSync && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<SyncIcon />}
              onClick={() => setSyncConfirmMode("full")}
              disabled={zohoSyncing}
              sx={{
                borderColor: "#c62828",
                color: (t) => t.palette.mode === "dark" ? "#e99191" : "#c62828",
                fontWeight: 600,
                "&:hover": { borderColor: "#c62828", bgcolor: (t) => t.palette.mode === "dark" ? "#492a38" : "#fdecea" },
              }}
            >
              Full Sync
            </Button>
          )}

          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={startAdd}
            sx={{
              bgcolor: TEAL,
              fontWeight: 600,
              "&:hover": { bgcolor: "#155f55" },
            }}
          >
            Add {title}
          </Button>
        </Stack>
      </Box>

      {onReloadZoho && (
        <Typography
          variant="body2"
          sx={{ display: "block", mb: 2, color: "text.secondary", fontWeight: 500 }}
        >
          {lastSync ? (
            <>
              Last synced:{" "}
              <Box component="span" sx={{ fontWeight: 700, color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL }}>
                {new Date(lastSync.synced_at).toLocaleString()}
              </Box>{" "}
              by{" "}
              <Box component="span" sx={{ fontWeight: 700, color: ORANGE }}>
                {lastSync.synced_by || "Unknown"}
              </Box>
            </>
          ) : (
            "Not synced yet"
          )}
        </Typography>
      )}

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 2,
          flexWrap: "wrap",
          gap: 1.5,
        }}
      >
        <TextField
          size="small"
          placeholder="Search..."
          value={searchTerm}
          onChange={handleSearchChange}
          sx={{
            minWidth: { xs: 0, sm: 260 },
            width: { xs: "100%", sm: "auto" },
            bgcolor: "background.paper",
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: "text.disabled" }} />
              </InputAdornment>
            ),
          }}
        />

        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
        >
          {extraFilter && (
            <TextField
              select
              size="small"
              label={extraFilter.label}
              value={extraFilterValue}
              onChange={(e) => {
                setExtraFilterValue(e.target.value);
                setPage(0);
              }}
              sx={{
                minWidth: { xs: 0, sm: 180 },
                flex: { xs: "1 1 100%", sm: "0 0 auto" },
                bgcolor: "background.paper",
              }}
            >
              <MenuItem value="all">All</MenuItem>
              {extraFilter.options.map((o) => (
                <MenuItem key={o} value={o}>
                  {o}
                </MenuItem>
              ))}
            </TextField>
          )}
          <ToggleButtonGroup
            value={typeFilter}
            exclusive
            onChange={handleTypeFilterChange}
            size="small"
          >
            <ToggleButton
              value="all"
              sx={{
                textTransform: "none",
                fontWeight: 600,
                "&.Mui-selected": {
                  bgcolor: TEAL,
                  color: "white",
                  "&:hover": { bgcolor: "#155f55" },
                },
                px: 2,
              }}
            >
              All
            </ToggleButton>
            <ToggleButton
              value="sender"
              sx={{
                textTransform: "none",
                fontWeight: 600,
                "&.Mui-selected": {
                  bgcolor: TEAL,
                  color: "white",
                  "&:hover": { bgcolor: "#155f55" },
                },
                px: 2,
              }}
            >
              Sender
            </ToggleButton>
            <ToggleButton
              value="receiver"
              sx={{
                textTransform: "none",
                fontWeight: 600,
                "&.Mui-selected": {
                  bgcolor: TEAL,
                  color: "white",
                  "&:hover": { bgcolor: "#155f55" },
                },
                px: 2,
              }}
            >
              Receiver
            </ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </Box>

      {isPhone ? (
        <MobileCardList>
          {loading ? (
            <MobileCardEmpty>
              <CircularProgress
                size={28}
                sx={{ color: (t) => (t.palette.mode === "dark" ? "#92e8dd" : TEAL) }}
              />
            </MobileCardEmpty>
          ) : paginatedRows.length === 0 ? (
            <MobileCardEmpty>No records found.</MobileCardEmpty>
          ) : (
            paginatedRows.map((row) => {
              const firstColumn =
                columns.find((c) => /name|company|title/i.test(c.key)) ||
                columns[0];
              const otherColumns = columns.filter((c) => c !== firstColumn);
              const cellValue = (c) =>
                c.render ? c.render(row) : displayValue(row[c.key]);
              return (
                <MobileCard
                  key={row.zoho_id}
                  title={firstColumn ? cellValue(firstColumn) : null}
                  fields={otherColumns.map((c) => ({
                    label: c.label,
                    value: cellValue(c),
                  }))}
                  footer={
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      {onSyncRow && (
                        <IconButton
                          size="small"
                          onClick={() => handleSyncRow(row)}
                          disabled={
                            rowSyncingId === row.zoho_id ||
                            String(row.zoho_id).startsWith("LOCAL-")
                          }
                          sx={{
                            color: (t) =>
                              t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                          }}
                        >
                          {rowSyncingId === row.zoho_id ? (
                            <CircularProgress
                              size={16}
                              sx={{
                                color: (t) =>
                                  t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                              }}
                            />
                          ) : (
                            <SyncIcon fontSize="small" />
                          )}
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={() => startEdit(row)}
                        sx={{
                          color: (t) =>
                            t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteClick(row.zoho_id)}
                        sx={{
                          color: (t) =>
                            t.palette.mode === "dark" ? "#e99191" : "#c62828",
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  }
                />
              );
            })
          )}
        </MobileCardList>
      ) : (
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
                {columns.map((c) => (
                  <TableCell
                    key={c.key}
                    sx={{ color: "white", fontWeight: 600 }}
                  >
                    {c.label}
                  </TableCell>
                ))}
                <TableCell
                  sx={{ color: "white", fontWeight: 600 }}
                  align="right"
                >
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length + 1}
                    align="center"
                    sx={{ py: 6 }}
                  >
                    <CircularProgress size={28} sx={{ color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL }} />
                  </TableCell>
                </TableRow>
              ) : paginatedRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length + 1}
                    align="center"
                    sx={{ py: 6, color: "text.disabled" }}
                  >
                    No records found.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedRows.map((row) => (
                  <TableRow
                    key={row.zoho_id}
                    sx={{
                      "&:hover": { bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#e6f4f1" },
                      "&:nth-of-type(even)": { bgcolor: (t) => t.palette.mode === "dark" ? "#243044" : "#fafafa" },
                    }}
                  >
                    {columns.map((c) => (
                      <TableCell key={c.key}>
                        {c.render ? (
                          c.render(row)
                        ) : (
                          <Tooltip title={displayValue(row[c.key])}>
                            <span
                              style={{
                                display: "block",
                                maxWidth: 220,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {displayValue(row[c.key])}
                            </span>
                          </Tooltip>
                        )}
                      </TableCell>
                    ))}
                    <TableCell align="right">
                      <Stack
                        direction="row"
                        spacing={0.5}
                        justifyContent="flex-end"
                      >
                        {onSyncRow && (
                          <Tooltip title="Sync from Zoho">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => handleSyncRow(row)}
                                disabled={
                                  rowSyncingId === row.zoho_id ||
                                  String(row.zoho_id).startsWith("LOCAL-")
                                }
                                sx={{
                                  color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                                  "&:hover": { bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#e6f4f1" },
                                }}
                              >
                                {rowSyncingId === row.zoho_id ? (
                                  <CircularProgress
                                    size={16}
                                    sx={{ color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL }}
                                  />
                                ) : (
                                  <SyncIcon fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                        <Tooltip title="Edit">
                          <IconButton
                            size="small"
                            onClick={() => startEdit(row)}
                            sx={{
                              color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL,
                              "&:hover": { bgcolor: (t) => t.palette.mode === "dark" ? "#1a3b47" : "#e6f4f1" },
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            onClick={() => handleDeleteClick(row.zoho_id)}
                            sx={{
                              color: (t) => t.palette.mode === "dark" ? "#e99191" : "#c62828",
                              "&:hover": { bgcolor: (t) => t.palette.mode === "dark" ? "#492a38" : "#fdecea" },
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      )}

      <TablePagination
        component="div"
        count={filteredRows.length}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[10, 20, 50, 100]}
        sx={{
          "& .MuiTablePagination-toolbar": {
            flexWrap: { xs: "wrap", sm: "nowrap" },
            justifyContent: { xs: "center", sm: "flex-end" },
          },
          "& .MuiTablePagination-spacer": { display: { xs: "none", sm: "block" } },
        }}
      />

      {enableImportFromDoc && (
        <Dialog
          open={importDocModalOpen}
          onClose={closeImportDocModal}
          maxWidth="sm"
          fullWidth
          fullScreen={fullScreenImportModal}
          PaperProps={{
            sx: {
              borderRadius: fullScreenImportModal ? 0 : 3,
              overflow: "hidden",
            },
          }}
        >
          <Box
            sx={{
              position: "sticky",
              top: 0,
              zIndex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 3,
              py: 2,
              borderBottom: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} noWrap>
                Import from Booking Forms
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Sender &amp; receiver contacts found on submitted forms
              </Typography>
            </Box>
            <IconButton onClick={closeImportDocModal} size="small" edge="end">
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          <DialogContent sx={{ p: 0 }}>
            {importDocLoading && (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  py: 8,
                }}
              >
                <CircularProgress size={26} sx={{ color: (t) => t.palette.mode === "dark" ? "#92e8dd" : TEAL, mb: 2 }} />
                <Typography variant="body2" color="text.secondary">
                  Loading booking forms…
                </Typography>
              </Box>
            )}

            {!importDocLoading && importCandidates.length === 0 && (
              <Box sx={{ py: 8, textAlign: "center", px: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  No sender/receiver data found on any booking form.
                </Typography>
              </Box>
            )}

            {!importDocLoading && importCandidates.length > 0 && (
              <>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    px: 2,
                    py: 1,
                    bgcolor: (t) => t.palette.mode === "dark" ? "#243044" : t.palette.grey[50],
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Checkbox
                      size="small"
                      checked={
                        selectedCandidateKeys.size > 0 &&
                        selectedCandidateKeys.size === newCandidates.length
                      }
                      indeterminate={
                        selectedCandidateKeys.size > 0 &&
                        selectedCandidateKeys.size < newCandidates.length
                      }
                      disabled={newCandidates.length === 0}
                      onChange={toggleSelectAll}
                    />
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      sx={{ cursor: "pointer" }}
                      onClick={toggleSelectAll}
                    >
                      Select all ({newCandidates.length}
                      new)
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {selectedCandidateKeys.size} selected
                  </Typography>
                </Box>

                <Box
                  sx={{ maxHeight: { xs: "60vh", sm: 420 }, overflowY: "auto" }}
                >
                  {importCandidates.map((c) => {
                    const checked = selectedCandidateKeys.has(c.key);
                    const disabled = !!c.isExisting;
                    const initial = (c.name || "?")
                      .trim()
                      .charAt(0)
                      .toUpperCase();
                    return (
                      <Box
                        key={c.key}
                        onClick={() => toggleCandidate(c.key)}
                        sx={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 1.5,
                          px: 2,
                          py: 1.5,
                          borderBottom: "1px solid",
                          borderColor: "divider",
                          cursor: disabled ? "not-allowed" : "pointer",
                          opacity: disabled ? 0.55 : 1,
                          bgcolor: checked
                            ? "rgba(26,122,110,0.06)"
                            : "transparent",
                          "&:hover": {
                            bgcolor: disabled
                              ? "transparent"
                              : checked
                                ? "rgba(26,122,110,0.1)"
                                : "grey.50",
                          },
                        }}
                      >
                        <Checkbox
                          size="small"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleCandidate(c.key)}
                          onClick={(e) => e.stopPropagation()}
                          sx={{ mt: 0.5 }}
                        />

                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            flexShrink: 0,
                            borderRadius: "50%",
                            bgcolor: c.kind === "sender" ? "#e07b2a" : TEAL,
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: 14,
                            mt: 0.5,
                            filter: disabled ? "grayscale(1)" : "none",
                          }}
                        >
                          {initial}
                        </Box>

                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            flexWrap="wrap"
                            sx={{ mb: 0.25 }}
                          >
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {c.name || "—"}
                            </Typography>
                            <Box
                              sx={{
                                px: 0.9,
                                py: 0.1,
                                borderRadius: 1,
                                fontSize: 11,
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: 0.3,
                                color: c.kind === "sender" ? "#e07b2a" : TEAL,
                                bgcolor:
                                  c.kind === "sender"
                                    ? "rgba(224,123,42,0.1)"
                                    : "rgba(26,122,110,0.1)",
                              }}
                            >
                              {c.kind}
                            </Box>
                            {disabled && (
                              <Box
                                sx={{
                                  px: 0.9,
                                  py: 0.1,
                                  borderRadius: 1,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: "text.secondary",
                                  bgcolor: (t) => t.palette.mode === "dark" ? "#2f3b52" : t.palette.grey[200],
                                }}
                              >
                                Already a customer
                              </Box>
                            )}
                          </Stack>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                            component="div"
                            noWrap
                          >
                            {[c.email, c.phone].filter(Boolean).join("  ·  ") ||
                              "No contact info"}
                          </Typography>
                          {c.address && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              component="div"
                              noWrap
                            >
                              {c.address}
                            </Typography>
                          )}
                          <Typography
                            variant="caption"
                            color="text.disabled"
                            component="div"
                            noWrap
                            sx={{ mt: 0.25 }}
                          >
                            {c.formLabel}
                          </Typography>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              </>
            )}
          </DialogContent>

          <DialogActions
            sx={{
              p: 2,
              borderTop: "1px solid",
              borderColor: "divider",
              position: "sticky",
              bottom: 0,
              bgcolor: "background.paper",
            }}
          >
            <Button onClick={closeImportDocModal} sx={{ color: "text.secondary" }}>
              Cancel
            </Button>
            <Button
              variant="contained"
              disabled={selectedCandidateKeys.size === 0 || importSaving}
              onClick={handleImportSelected}
              startIcon={
                importSaving ? (
                  <CircularProgress size={16} sx={{ color: "#fff" }} />
                ) : null
              }
              sx={{
                bgcolor: TEAL,
                fontWeight: 600,
                borderRadius: 2,
                textTransform: "none",
                "&:hover": { bgcolor: "#155f55" },
              }}
            >
              Import{" "}
              {selectedCandidateKeys.size > 0
                ? `(${selectedCandidateKeys.size})`
                : ""}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 360 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Delete</DialogTitle>
        <DialogContent>
          Are you sure you want to delete this record? This action cannot be
          undone.
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setConfirmOpen(false)} sx={{ color: "text.secondary" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmDelete}
            sx={{ bgcolor: "#c62828", "&:hover": { bgcolor: "#a31f1f" } }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={syncConfirmMode !== null}
        onClose={() => setSyncConfirmMode(null)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: 360 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          {syncConfirmMode === "full" ? "Confirm Full Sync" : "Confirm Sync"}
        </DialogTitle>
        <DialogContent>
          {syncConfirmMode === "full"
            ? "This will fetch all customers from Zoho Books and may take several minutes. Continue?"
            : "This will fetch recently added or updated customers from Zoho Books. Continue?"}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setSyncConfirmMode(null)}
            sx={{ color: "text.secondary" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={loadZoho}
            sx={{ bgcolor: TEAL, "&:hover": { bgcolor: "#155f55" } }}
          >
            Sync
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
