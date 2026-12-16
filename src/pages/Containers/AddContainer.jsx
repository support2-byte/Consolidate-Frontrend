import { useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Box,
  Button,
  TextField,
  Typography,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Backdrop,
  TablePagination,
  MenuItem,
} from "@mui/material";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

import { useContainerData } from "../../hooks/useContainerData";
import { usePDFGenerators } from "../../hooks/usePDFGenerators";
import ContainerTableRow, {
  ContainerMobileCard,
} from "../../components/containers/ContainerTableRow";
import {
  MobileCardEmpty,
  MobileCardList,
  useIsPhone,
} from "../../components/common/MobileCards";
import ContainerFormModal from "../../components/containers/ContainerFormModal";
import HistoryModal from "../../components/containers/HistoryModal";
import ContainerEtaReportModal from "../../components/containers/ContainerEtaReportModal";
import ContainerQuickUpdateModal from "../../components/containers/ContainerQuickUpdateModal";
import { CONTAINER_STATUS_OPTIONS } from "../../constants/containers";
import { AppContext } from "../../context/AppContext";

const TABLE_HEADERS = [
  "Container No.",
  "Size",
  "Type",
  "Ownership",
  "Status",
  "ETA Status",
  "ETA",
  "Location",
  "Consignment",
  "Created Date",
  "Actions",
];

const filterFieldSx = {
  minWidth: 160,
  backgroundColor: "background.paper",
  borderRadius: 2,
};

const ContainerModule = ({ propContainers = [] }) => {
  const isPhone = useIsPhone();
  const state = useContainerData(propContainers);
  const { places } = useContext(AppContext);

  const {
    generateFullManifestPDF,
    generateJobDetailManifestPDF,
    generateSingleJobManifestPDF,
    generateStatusHistoryPDF,
    generateUnassignedManifestPDF,
  } = usePDFGenerators({
    historyCid: state.historyCid,
    selectedContainerNo: state.selectedContainerNo,
    usageHistory: state.usageHistory,
    getPlaceName: state.getPlaceName,
    showToast: state.showToast,
    setGeneratingPDF: state.setGeneratingPDF,
  });

  const {
    filters,
    containers,
    totalCount,
    currentPage,
    rowsPerPage,
    sizes,
    types,
    ownershipTypes,
    formData,
    isEditing,
    openAddModal,
    setOpenAddModal,
    editingId,
    tempData,
    setTempData,
    openHistoryModal,
    setOpenHistoryModal,
    selectedContainerNo,
    usageHistory,
    unassignedOrders,
    activeHistoryTab,
    setActiveHistoryTab,
    jobStatusOptions,
    loadingContainers,
    loadingForm,
    loadingOptions,
    loadingHistory,
    loadingUnassigned,
    generatingPDF,
    error,
    selectedFiles,
    existingAttachments,
    handleFilterChange,
    handleClearFilters,
    sizeFilterOptions,
    savingQuick,
    handleFormChange,
    handleFormSubmit,
    resetForm,
    handleEdit,
    handleQuickEdit,
    handleQuickSave,
    handleQuickCancel,
    openHistory,
    setCurrentPage,
    setRowsPerPage,
    getPlaceName,
    handleFileChange,
    removeFile,

    removeExistingAttachment,
    isBackwardEtaStatus,
  } = state;

  const historyContainer = containers.find((c) => c.cid === state.historyCid);

  const [searchParams] = useSearchParams();
  const [reportOpen, setReportOpen] = useState(false);
  const urlContainerNo = searchParams.get("container_number");

  useEffect(() => {
    if (urlContainerNo) {
      handleFilterChange({
        target: { name: "container_number", value: urlContainerNo },
      });
    }
  }, [urlContainerNo]);

  return (
    <Box
      sx={{
        p: { xs: 0.5, sm: 2, md: 3 },
        height: { xs: "auto", md: "100vh" },
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1.5,
            mb: 2,
          }}
        >
          <Typography
            variant="h4"
            sx={{ fontWeight: "bold", color: "#f58220" }}
          >
            Container Master
          </Typography>
          <Box
            sx={{
              display: "flex",
              gap: 1.5,
              flexWrap: "wrap",
              width: { xs: "100%", sm: "auto" },
              "& > .MuiButton-root": {
                flex: { xs: "1 1 0", sm: "0 0 auto" },
              },
            }}
          >
            <Button
              variant="outlined"
              startIcon={<AssessmentOutlinedIcon />}
              onClick={() => setReportOpen(true)}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                px: { xs: 2, sm: 3 },
                py: 1,
                fontSize: "1rem",
                borderColor: "#0d6c6a",
                color: "#0d6c6a",
              }}
            >
              ETA Report
            </Button>
            <Button
              variant="contained"
              startIcon={<AddCircleIcon />}
              onClick={() => {
                resetForm();
                setOpenAddModal(true);
              }}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                px: { xs: 2, sm: 5 },
                py: 1,
                fontSize: "1rem",
                background: "#0d6c6a",
                color: "#fff",
              }}
            >
              Add Containers
            </Button>
          </Box>
        </Box>
        <Divider sx={{ mb: 3 }} />

        <Box
          sx={{
            mb: 2,
            display: "flex",
            flexWrap: "wrap",
            gap: 1.5,
            alignItems: "center",
            "@media (max-width:599.95px)": {
              "& > .MuiFormControl-root": {
                flex: "1 1 calc(50% - 8px)",
                minWidth: "0 !important",
              },
            },
          }}
        >
          <TextField
            label="Container No."
            name="container_number"
            value={filters.container_number || ""}
            onChange={handleFilterChange}
            size="small"
            variant="outlined"
            sx={{ ...filterFieldSx, minWidth: 200 }}
          />
          <TextField
            select
            label="Status"
            name="status"
            value={filters.status || ""}
            onChange={handleFilterChange}
            size="small"
            sx={filterFieldSx}
          >
            <MenuItem value="">All</MenuItem>
            {CONTAINER_STATUS_OPTIONS.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="ETA Status"
            name="eta_status"
            value={filters.eta_status || ""}
            onChange={handleFilterChange}
            size="small"
            sx={{ ...filterFieldSx, minWidth: 190 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="__none__">None</MenuItem>
            {jobStatusOptions.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Ownership"
            name="owner_type"
            value={filters.owner_type || ""}
            onChange={handleFilterChange}
            size="small"
            sx={filterFieldSx}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="soc">Own</MenuItem>
            <MenuItem value="coc">Hired</MenuItem>
          </TextField>
          <TextField
            select
            label="Size"
            name="container_size"
            value={filters.container_size || ""}
            onChange={handleFilterChange}
            size="small"
            sx={{ ...filterFieldSx, minWidth: 110 }}
          >
            <MenuItem value="">All</MenuItem>
            {sizeFilterOptions.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Location"
            name="location"
            value={filters.location || ""}
            onChange={handleFilterChange}
            size="small"
            sx={{ ...filterFieldSx, minWidth: 220 }}
          >
            <MenuItem value="">All</MenuItem>
            {places.map((p) => (
              <MenuItem key={p.id} value={p.name}>
                {p.name}
              </MenuItem>
            ))}
          </TextField>
          {Object.values(filters).some(Boolean) && (
            <Button
              onClick={handleClearFilters}
              sx={{
                textTransform: "none",
                color: (t) =>
                  t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
              }}
            >
              Clear filters
            </Button>
          )}
        </Box>

        <Box
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {isPhone ? (
            <MobileCardList sx={{ pb: 1 }}>
              {loadingContainers ? (
                <MobileCardEmpty>
                  <CircularProgress size={24} />
                </MobileCardEmpty>
              ) : error ? (
                <MobileCardEmpty>
                  <Typography variant="body2" color="error">
                    {error}
                  </Typography>
                </MobileCardEmpty>
              ) : containers.length === 0 ? (
                <MobileCardEmpty>No containers found</MobileCardEmpty>
              ) : (
                containers.map((container, index) => (
                  <ContainerMobileCard
                    key={container.cid || index}
                    container={container}
                    loadingHistory={loadingHistory}
                    onQuickEdit={handleQuickEdit}
                    onEdit={handleEdit}
                    onOpenHistory={openHistory}
                  />
                ))
              )}
            </MobileCardList>
          ) : (
          <TableContainer
            component={Paper}
            sx={{ flex: 1, overflow: "auto", boxShadow: 3, borderRadius: 2 }}
          >
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  {TABLE_HEADERS.map((h) => (
                    <TableCell
                      key={h}
                      sx={{
                        bgcolor: "#0d6c6a",
                        color: "white",
                        fontWeight: "bold",
                      }}
                    >
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingContainers ? (
                  <TableRow>
                    <TableCell
                      colSpan={TABLE_HEADERS.length}
                      align="center"
                      sx={{ py: 4 }}
                    >
                      <CircularProgress size={24} />
                      <Typography variant="body2" sx={{ ml: 1 }}>
                        Loading containers...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell
                      colSpan={TABLE_HEADERS.length}
                      align="center"
                      sx={{ py: 4, color: "error.main" }}
                    >
                      <Typography variant="body2">{error}</Typography>
                    </TableCell>
                  </TableRow>
                ) : containers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={TABLE_HEADERS.length}
                      align="center"
                      sx={{ py: 4 }}
                    >
                      <Typography variant="body2">
                        No containers found
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  containers.map((container, index) => (
                    <ContainerTableRow
                      key={container.cid || index}
                      container={container}
                      index={index}
                      loadingHistory={loadingHistory}
                      onQuickEdit={handleQuickEdit}
                      onEdit={handleEdit}
                      onOpenHistory={openHistory}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          )}

          {!loadingContainers && totalCount > 0 && (
            <TablePagination
              rowsPerPageOptions={[10, 25, 50]}
              component="div"
              count={totalCount}
              rowsPerPage={rowsPerPage}
              page={currentPage - 1}
              onPageChange={(_, newPage) => setCurrentPage(newPage + 1)}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setCurrentPage(1);
              }}
              sx={{ flexShrink: 0, mt: 1 }}
            />
          )}
        </Box>

        <ContainerQuickUpdateModal
          open={editingId != null}
          container={containers.find((c) => c.cid === editingId)}
          tempData={tempData}
          setTempData={setTempData}
          jobStatusOptions={jobStatusOptions}
          isEtaStatusBackward={isBackwardEtaStatus}
          saving={savingQuick}
          onSave={handleQuickSave}
          onClose={handleQuickCancel}
        />

        <ContainerFormModal
          open={openAddModal}
          onClose={resetForm}
          isEditing={isEditing}
          formData={formData}
          onChange={handleFormChange}
          onSubmit={handleFormSubmit}
          loadingForm={loadingForm}
          sizes={sizes}
          types={types}
          ownershipTypes={ownershipTypes}
          places={places}
          onFileChange={handleFileChange}
          selectedFiles={selectedFiles}
          onRemoveFile={removeFile}
          existingAttachments={existingAttachments}
          onRemoveExistingAttachment={removeExistingAttachment}
        />

        <HistoryModal
          open={openHistoryModal}
          onClose={() => setOpenHistoryModal(false)}
          selectedContainerNo={selectedContainerNo}
          containerSize={historyContainer?.container_size}
          usageHistory={usageHistory}
          unassignedOrders={unassignedOrders}
          activeHistoryTab={activeHistoryTab}
          setActiveHistoryTab={setActiveHistoryTab}
          loadingHistory={loadingHistory}
          loadingUnassigned={loadingUnassigned}
          generatingPDF={generatingPDF}
          getPlaceName={getPlaceName}
          onPrintStatusHistory={() =>
            generateStatusHistoryPDF(selectedContainerNo)
          }
          onPrintFullManifest={() => generateFullManifestPDF(unassignedOrders)}
          onSingleJobPDF={generateSingleJobManifestPDF}
          onDetailManifestPDF={generateJobDetailManifestPDF}
          onGenerateUnassignedManifest={() =>
            generateUnassignedManifestPDF(unassignedOrders, selectedContainerNo)
          }
        />

        <Backdrop
          sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}
          open={
            loadingForm || loadingOptions || loadingContainers || generatingPDF
          }
        >
          <CircularProgress color="inherit" />
        </Backdrop>
        <ContainerEtaReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
        />
      </Box>
    </Box>
  );
};

export default ContainerModule;
