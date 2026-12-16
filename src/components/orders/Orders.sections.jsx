import { useState } from "react";
import {
  Box,
  Typography,
  Chip,
  Collapse,
  Stack,
  Divider,
  IconButton,
  Dialog,
  Tabs,
  Tab,
  DialogContent,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Checkbox,
  Select,
  MenuItem,
  Button,
  CircularProgress,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Badge,
  DialogTitle,
  Switch,
  DialogActions,
  Alert,
  AlertTitle,
  Autocomplete,
  Grid,
} from "@mui/material";
import {
  StatusChip,
  StyledTableHeadCell,
  StyledTableRow,
  StyledTableCell,
  StyledTooltip,
  StatusHover,
  PartialPulse,
} from "./Orders.parts";
import Tooltip from "@mui/material/Tooltip";
import {
  fmtEtaDMY,
  SIGNABLE_DOCS,
  getStatusColors,
  getLeastStatus,
  getCollectionProgress,
  FILTER_OPTIONS,
  isItemDelivered,
} from "../../utils/orders/Orders.helpers";
import CloseIcon from "@mui/icons-material/Close";
import SigningTracker from "../documents/DocumentTracker";
import OrderConfirmationEmailModal from "./OrderConfirmationModal";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DescriptionIcon from "@mui/icons-material/Description";
import AssignmentIcon from "@mui/icons-material/Assignment";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PrintIcon from "@mui/icons-material/Print";
import SendIcon from "@mui/icons-material/Send";
import RichTextEditor from "../common/RichTextEditor";
import SendSigningDialog from "../documents/SendDocumentDialog";
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import Menu from "@mui/material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import FilterListIcon from "@mui/icons-material/FilterList";
import UpdateIcon from "@mui/icons-material/Update";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { isBackwardStatus } from "../../constants/lockedStatuses";
import EditIcon from "@mui/icons-material/Edit";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { MobileCard, MobileCardList, MobileCardEmpty } from "../common/MobileCards";

export const DocumentsDialog = ({
  activeDocHtml,
  activeDocKey,
  activeOrderData,
  companies,
  docTab,
  getPlacePort,
  handleCloseDocumentsModal,
  handlePrintActiveDoc,
  hblCustomText,
  hubTab,
  isBrandable,
  openDocumentsModal,
  printFrameRef,
  selectedCompanyId,
  sendDialogOpen,
  setActiveDocKey,
  setDocTab,
  setHblCustomText,
  setHubTab,
  setSelectedCompanyId,
  setSendDialogOpen,
  setSignPreselect,
  setTrackerKey,
  signPreselect,
  tempOrderId,
  trackerKey,
}) => (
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
                                color: docTab === i ? "#fff" : "text.secondary",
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
                              t.palette.mode === "dark" ? "#243044" : "#f5f5f5",
                          }}
                        >
                          <TableCell sx={{ fontWeight: "bold", width: 40 }}>
                            #
                          </TableCell>
                          <TableCell sx={{ fontWeight: "bold", maxWidth: 350 }}>
                            Document Name
                          </TableCell>
                          <TableCell sx={{ fontWeight: "bold", maxWidth: 260 }}>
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
                                <Typography variant="body2" fontWeight="medium">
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
                                      onClick={() => setActiveDocKey(docName)}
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
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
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
            bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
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
);

export const OrdersToolbar = ({
  exportMenuAnchor,
  exportOrders,
  exporting,
  handleOpenDirectAssign,
  hasActiveFilter,
  isLoading,
  loadingContainers,
  navigate,
  numSelected,
  openBookingHub,
  readOnlyRole,
  selectAllFiltered,
  selectedOrders,
  setExportMenuAnchor,
  setOpenAssignModal,
  total,
}) => (
  <Stack
    direction={{ xs: "column", lg: "row" }}
    justifyContent="space-between"
    alignItems={{ xs: "flex-start", lg: "center" }}
    spacing={{ xs: 1.5, lg: 0 }}
    mb={3}
  >
    <Typography variant="h4" fontWeight="bold" color="#f58220">
      Orders List
    </Typography>
    {!readOnlyRole && (
      <Stack
        direction="row"
        spacing={2}
        flexWrap={{ xs: "wrap", lg: "nowrap" }}
        useFlexGap
        sx={(theme) => ({
          [theme.breakpoints.down("md")]: {
            width: "100%",
            "& > .MuiButton-root": {
              flex: "1 1 calc(50% - 8px)",
              minWidth: 0,
              fontSize: "0.78rem",
              paddingLeft: 8,
              paddingRight: 8,
              lineHeight: 1.25,
            },
          },
        })}
      >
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
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
            "&:hover": {
              borderColor: "#0d6c6a",
              backgroundColor: "#0d6c6a",
              color: "#fff",
            },
          }}
        >
          {exporting ? <CircularProgress size={20} color="inherit" /> : null}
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
);

export const OrdersFilterBar = ({
  activeFilterCount,
  fetchOrders,
  filters,
  handleClearSearch,
  handleFilterChange,
  openFilters,
  readOnlyRole,
  setFilters,
  setOpenSync,
  statuses,
}) => (
  <Stack
    direction="row"
    spacing={2}
    mb={3}
    alignItems="center"
    flexWrap={{ xs: "wrap", lg: "nowrap" }}
    useFlexGap
  >
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        width: { xs: "100%", md: "auto" },
      }}
    >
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
        sx={{ width: { xs: "auto", md: 320 }, flex: { xs: 1, md: "0 1 auto" } }}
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
        sx={{ flexShrink: { xs: 0, lg: 1 } }}
      >
        Clear Search
      </Button>
    </Box>
    <FormControl size="small" sx={{ minWidth: 150, flex: { xs: "1 1 140px", md: "0 1 auto" } }}>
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
            bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#f3faf9"),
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
          width: { xs: "100%", md: "auto" },
          height: 40,
          borderRadius: 2,
          textTransform: "none",
          fontWeight: 700,
          borderColor: "#f58220",
          color: "#f58220",
          "&:hover": {
            borderColor: "#f58220",
            bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff4e8"),
          },
        }}
      >
        Sync Tracking IDs
      </Button>
    )}
  </Stack>
);

export const OrdersTable = ({
  CombinedTooltip,
  getPlaceName,
  handleClick,
  handleCopyContainer,
  handleOpenActionMenu,
  handleSelectAllClick,
  handleView,
  isSelected,
  numSelected,
  orders,
  readOnlyRole,
  rowCount,
  selectAllFiltered,
  statuses,
}) => (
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
    <Table stickyHeader size="small" aria-label="Consignments table" sx={{}}>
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
          const status = order.overall_status || order.status || "Created";
          getStatusColors(status);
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
          [...new Set(productsSummary.map((p) => p.category))].join(", ");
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
          const { label: leastStatusLabel, eta: leastStatusEta } =
            getLeastStatus(productsSummary, statuses);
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
                            t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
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
                            t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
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
                            {order.receivers.map((r) => r.receiverName || "")}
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

              <StyledTableCell sx={{ flexWrap: "wrap", display: "list-item" }}>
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
);


const summarizeOrder = (order, statuses) => {
  const productsSummary = (order.receivers || []).flatMap((receiver) =>
    (receiver.shippingdetails || []).map((detail) => ({
      weight: parseFloat(detail.weight || 0),
      total_number: parseInt(detail.totalNumber || 0),
      shippingDetailStatus: detail.status || "",
      isDelayed: !!detail.isDelayed,
      eta: detail.trackingEta || receiver.eta || null,
      itemRef: detail.itemRef || "",
      category: detail.category || "Unknown",
      subcategory: detail.subcategory || "",
      type: detail.type || "Package",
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
    })),
  );
  const totalItems = productsSummary.reduce((sum, p) => sum + p.total_number, 0);
  const totalWeight = productsSummary.reduce((sum, p) => sum + p.weight, 0);
  const delayedCount = productsSummary.filter((p) => p.isDelayed).length;
  const containerNos = new Set(
    (order.receivers || []).flatMap((r) =>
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
  const { label: leastStatusLabel, eta: leastStatusEta } = getLeastStatus(
    productsSummary,
    statuses,
  );
  const collection = getCollectionProgress(order);
  return {
    productsSummary,
    totalItems,
    totalWeight,
    delayedCount,
    containerCount,
    leastStatusLabel,
    leastStatusEta,
    collection,
  };
};

const OrderCardItem = ({
  CombinedTooltip,
  getPlaceName,
  handleClick,
  handleCopyContainer,
  handleOpenActionMenu,
  handleView,
  isSelected,
  order,
  readOnlyRole,
  statuses,
}) => {
  const [expanded, setExpanded] = useState(false);
  const {
    productsSummary,
    totalItems,
    totalWeight,
    delayedCount,
    containerCount,
    leastStatusLabel,
    leastStatusEta,
    collection,
  } = summarizeOrder(order, statuses);

  const statusChip = (
    <StatusChip
      size="large"
      height={24}
      status={leastStatusLabel}
      eta={fmtEtaDMY(leastStatusEta)}
    />
  );

  const receiverNames = (order.receivers || [])
    .map((r) => r.receiverName || r.receiver_name || "")
    .filter(Boolean);

  return (
    <MobileCard
      selected={isSelected(order.id)}
      onClick={() => handleView(order.id)}
      leading={
        !readOnlyRole && (
          <Checkbox
            checked={isSelected(order.id)}
            onChange={() => handleClick(order.id)}
            inputProps={{ "aria-label": `select order ${order.id}` }}
          />
        )
      }
      title={
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <span>{order.tracking_id || order.rgl_booking_number || `Order #${order.id}`}</span>
          {order.tracking_id && (
            <IconButton
              size="small"
              aria-label="Copy tracking ID"
              onClick={(e) => {
                e.stopPropagation();
                handleCopyContainer(order.tracking_id);
              }}
              sx={{ p: 0.5 }}
            >
              <ContentCopyIcon sx={{ fontSize: 15 }} />
            </IconButton>
          )}
        </Box>
      }
      subtitle={`${order.rgl_booking_number ? `Form ${order.rgl_booking_number} · ` : ""}${new Date(order.created_at).toLocaleDateString()}`}
      actions={
        <IconButton
          size="small"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleOpenActionMenu(e, order);
          }}
          aria-label="Actions"
        >
          <MoreVertIcon />
        </IconButton>
      }
      fields={[
        {
          label: "Status",
          full: true,
          value: (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 0.75,
                "& .MuiChip-root": { ml: 0 },
              }}
            >
              <StatusHover
                items={productsSummary}
                progress={collection.isPartial ? collection : null}
              >
                {collection.isPartial ? (
                  <PartialPulse status={leastStatusLabel}>{statusChip}</PartialPulse>
                ) : (
                  statusChip
                )}
              </StatusHover>
              {containerCount > 1 && (
                <Chip
                  size="small"
                  label={`${containerCount} containers`}
                  sx={{
                    height: 20,
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4",
                    color: (t) =>
                      t.palette.mode === "dark" ? "#8eebe9" : "#0a5250",
                  }}
                />
              )}
              {delayedCount > 0 && (
                <Chip
                  label={`Delayed${delayedCount > 1 ? ` (${delayedCount})` : ""}`}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: "0.65rem",
                    fontWeight: 600,
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#492a38" : "#ffebee",
                    color: (t) =>
                      t.palette.mode === "dark" ? "#e99191" : "#c62828",
                  }}
                />
              )}
            </Box>
          ),
        },
        {
          label: `Receivers${receiverNames.length > 1 ? ` (${receiverNames.length})` : ""}`,
          full: true,
          value: receiverNames.length ? receiverNames.join(", ") : "-",
        },
        { label: "POD", value: getPlaceName(order.place_of_delivery) || "-" },
        { label: "Sender", value: order.sender_name?.substring(0, 20) || "-" },
        {
          label: "Items & weight",
          full: true,
          value: `${totalItems.toFixed()} Packages · ${totalWeight.toFixed()} kg`,
        },
      ]}
      footer={
        <>
          <Button
            size="small"
            onClick={() => setExpanded((v) => !v)}
            endIcon={
              <ExpandMoreIcon
                sx={{
                  transform: expanded ? "rotate(180deg)" : "none",
                  transition: "transform .2s",
                }}
              />
            }
            sx={{ px: 0.5 }}
          >
            Receivers & containers
          </Button>
          <Collapse in={expanded} unmountOnExit>
            <Box sx={{ mt: 1 }}>
              <CombinedTooltip order={order} />
            </Box>
          </Collapse>
        </>
      }
    />
  );
};

export const OrdersCardList = ({
  CombinedTooltip,
  getPlaceName,
  handleClick,
  handleCopyContainer,
  handleOpenActionMenu,
  handleSelectAllClick,
  handleView,
  isSelected,
  numSelected,
  orders,
  readOnlyRole,
  rowCount,
  selectAllFiltered,
  statuses,
}) => (
  <Box sx={{ mb: 3 }}>
    {!readOnlyRole && (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          mb: 1,
          pl: 0.5,
        }}
      >
        <Checkbox
          checked={selectAllFiltered}
          indeterminate={!selectAllFiltered && numSelected > 0}
          onChange={handleSelectAllClick}
          disabled={rowCount === 0}
          inputProps={{ "aria-label": "select all orders" }}
        />
        <Typography variant="body2" color="text.secondary">
          {numSelected > 0
            ? `${numSelected} selected`
            : "Select all orders matching the current filters"}
        </Typography>
      </Box>
    )}
    <MobileCardList>
      {orders.length === 0 && <MobileCardEmpty>No orders found.</MobileCardEmpty>}
      {orders.map((order) => (
        <OrderCardItem
          key={order.id}
          CombinedTooltip={CombinedTooltip}
          getPlaceName={getPlaceName}
          handleClick={handleClick}
          handleCopyContainer={handleCopyContainer}
          handleOpenActionMenu={handleOpenActionMenu}
          handleView={handleView}
          isSelected={isSelected}
          order={order}
          readOnlyRole={readOnlyRole}
          statuses={statuses}
        />
      ))}
    </MobileCardList>
  </Box>
);

export const FilterDialog = ({
  applyFilters,
  filterDraft,
  fullScreen,
  openFilterModal,
  resetFilters,
  setFilterDraft,
  setOpenFilterModal,
}) => (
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
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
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
                  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                    bgcolor: f.color,
                  },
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
);

export const TrackingSyncDialog = ({
  handleCloseSync,
  handleSyncFile,
  openSync,
  runTrackingSync,
  syncFileName,
  syncParseError,
  syncResult,
  syncRows,
  syncRunning,
}) => (
  <Dialog open={openSync} onClose={handleCloseSync} maxWidth="sm" fullWidth>
    <DialogTitle sx={{ bgcolor: "#0d6c6a", color: "#fff" }}>
      Sync Tracking IDs from Tracking Sheet
    </DialogTitle>
    <DialogContent sx={{ pt: "20px !important" }}>
      <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
        Upload the tracking sheet export (.xlsx / .csv). Only the <b>Ref ID</b>{" "}
        and <b>Order #</b> columns of the Orders tab are used. Matching orders
        get their Tracking ID overwritten. Split shipments (e.g. 38829A /
        38829B) are added to the tracking map and the order gets the A ref.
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
            <Chip color="success" label={`Updated: ${syncResult.updated}`} />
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
          syncRunning ? <CircularProgress size={16} color="inherit" /> : null
        }
        sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5250" } }}
      >
        {syncRunning ? "Syncing..." : "Sync Now"}
      </Button>
    </DialogActions>
  </Dialog>
);

export const DirectAssignDialog = ({
  containers,
  directSelectedContainers,
  handleCloseDirectAssign,
  handleDirectAssign,
  loadingContainers,
  numSelected,
  openDirectAssign,
  setDirectSelectedContainers,
}) => (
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
        Choose one or more containers to assign to all shipping details of the
        selected orders (full quantity).
      </Typography>
      {loadingContainers ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <Autocomplete
          value={directSelectedContainers}
          onChange={(event, newValue) => setDirectSelectedContainers(newValue)}
          options={containers}
          getOptionLabel={(option) => option?.container_number || ""}
          isOptionEqualToValue={(option, value) => option.cid === value?.cid}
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
);

export const StatusUpdateDialog = ({
  baseEta,
  canBoth,
  canEta,
  canStatus,
  currentItemStatus,
  etaChanged,
  etaInvalid,
  etaRange,
  etaSaving,
  fullScreen,
  handleCloseStatusDialog,
  handleContainerChange,
  handleNotify,
  handleReceiverChange,
  handleShippingChange,
  handleStatusChange,
  isLoading,
  needsCid,
  openStatusDialog,
  selectedCid,
  selectedEta,
  selectedItemDelivered,
  selectedOrderForUpdate,
  selectedReceiverForUpdate,
  selectedReceiverForUpdateDetails,
  selectedStatus,
  setSelectedEta,
  setUpdateMenuAnchor,
  statusRankMap,
  statuses,
  updateMenuAnchor,
  updateOptions,
}) => (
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
          This item is already delivered. Status is locked; you can still update
          the ETA or send a notification.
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
                  <StatusChip status={rec.status} size="small" height={18} />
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

        {(selectedReceiverForUpdateDetails?.containerDetails?.length || 0) >
          1 && (
          <FormControl fullWidth size="small">
            <InputLabel>Container</InputLabel>
            <Select
              value={selectedCid}
              label="Container"
              onChange={handleContainerChange}
            >
              {selectedReceiverForUpdateDetails.containerDetails.map((cd) => (
                <MenuItem key={cd.container.cid} value={cd.container.cid}>
                  {cd.container.container_number} ({cd.assign_total_box} boxes)
                </MenuItem>
              ))}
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
          color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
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
);

export const OrderActionMenu = ({
  actionMenuOrder,
  handleCloseActionMenu,
  handleEdit,
  handleStatusUpdate,
  handleView,
  menuPosition,
  readOnlyRole,
}) => (
  <Menu
    open={!!menuPosition}
    onClose={handleCloseActionMenu}
    anchorReference="anchorPosition"
    anchorPosition={menuPosition}
  >
    {!readOnlyRole && (
      <MenuItem
        onClick={() => {
          handleStatusUpdate(actionMenuOrder);
          handleCloseActionMenu();
        }}
      >
        <UpdateIcon fontSize="small" sx={{ mr: 1.5 }} />
        Update Status
      </MenuItem>
    )}
    <MenuItem
      onClick={() => {
        handleView(actionMenuOrder.id);
        handleCloseActionMenu();
      }}
    >
      <VisibilityIcon fontSize="small" sx={{ mr: 1.5 }} />
      View Details
    </MenuItem>
    {!readOnlyRole && (
      <MenuItem
        onClick={() => {
          handleEdit(actionMenuOrder.id);
          handleCloseActionMenu();
        }}
      >
        <EditIcon fontSize="small" sx={{ mr: 1.5 }} />
        Edit
      </MenuItem>
    )}
  </Menu>
);
