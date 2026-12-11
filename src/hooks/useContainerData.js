import {
  useReducer,
  useEffect,
  useContext,
  useMemo,
  useCallback,
  useState,
} from "react";
import { AppContext } from "../context/AppContext";
import { api } from "../libs/client";
import { toast } from "react-toastify";
import { buildContainerPayload, validateForm } from "../utils/containerBuilder";
import {
  isLockedStatus,
  containerEtaLockedMessage,
  buildStatusRankMap,
  isBackwardStatus,
  isEtaInWindow,
  etaWindow,
} from "../constants/lockedStatuses";
import { dataActions, dataReducer, formActions, formReducer, historyActions, historyReducer, initialDataState, initialFormState, initialHistoryState, initialUIState, uiActions, uiReducer } from "../utils/containers/useContainerData.helpers";

export const useContainerData = (propContainers = []) => {
  const { places, statuses: masterStatuses = [] } = useContext(AppContext);

  const [dataState, dataDispatch] = useReducer(dataReducer, initialDataState);
  const [formState, formDispatch] = useReducer(formReducer, initialFormState);
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [historyState, historyDispatch] = useReducer(
    historyReducer,
    initialHistoryState,
  );
  const [uiState, uiDispatch] = useReducer(uiReducer, initialUIState);

  const [debouncedContainerNumber, setDebouncedContainerNumber] = useState("");

  const [selectedFiles, setSelectedFiles] = useState([]);

  const jobStatusOptions = useMemo(
    () => [
      ...new Set(masterStatuses.map((s) => s.container_status).filter(Boolean)),
    ],
    [masterStatuses],
  );

  const statusRankMap = useMemo(
    () => buildStatusRankMap(masterStatuses),
    [masterStatuses],
  );
  const isBackwardEtaStatus = useCallback(
    (current, next) => isBackwardStatus(statusRankMap, current, next),
    [statusRankMap],
  );

  const getPlaceName = useCallback(
    (placeId) => {
      if (!placeId) return "N/A";
      const id = placeId.toString();
      const place = dataState.filterPlace.find(
        (p) => p.value === id || p.id === placeId,
      );
      return place ? place.label : `ID: ${placeId}`;
    },
    [dataState.filterPlace],
  );

  const showToast = useCallback((message, severity = "info") => {
    if (severity === "error") toast.error(message);
    else if (severity === "success") toast.success(message);
    else if (severity === "warning") toast.warning(message);
    else toast.info(message);
  }, []);

  const handleError = useCallback(
    (err, defaultMessage = "An unexpected error occurred") => {
      console.error("Error:", err);
      const message =
        err.response?.data?.error || err.message || defaultMessage;
      uiDispatch(uiActions.setError(message));
      toast.error(message);
    },
    [],
  );

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedContainerNumber(dataState.filters.container_number);
    }, 400);
    return () => clearTimeout(timeout);
  }, [dataState.filters.container_number]);

  useEffect(() => {
    const fetchOptions = async () => {
      uiDispatch(uiActions.setLoading("loadingOptions", true));
      try {
        const [sizeRes, typeRes, ownershipRes] = await Promise.all([
          api.get("/api/containers/sizes"),
          api.get("/api/containers/types"),
          api.get("/api/containers/ownership-types"),
        ]);
        dataDispatch(
          dataActions.setOptions(
            sizeRes.data || [],
            typeRes.data || [],
            ownershipRes.data || [],
            places.map((p) => ({
              id: p.id,
              value: p.id.toString(),
              label: p.name,
            })),
          ),
        );
      } catch (err) {
        handleError(err, "Error fetching options");
      } finally {
        uiDispatch(uiActions.setLoading("loadingOptions", false));
      }
    };
    fetchOptions();
  }, [places, handleError]);

  const fetchContainers = useCallback(async () => {
    if (!navigator.onLine) {
      handleError(new Error("You are offline. Please check your connection."));
      return;
    }
    uiDispatch(uiActions.setLoading("loadingContainers", true));
    uiDispatch(uiActions.setError(null));
    try {
      const res = await api.get("/api/containers");
      const data = res.data?.data || [];
      dataDispatch(dataActions.setAllContainers(data));
    } catch (err) {
      handleError(err, "Error fetching containers");
    } finally {
      uiDispatch(uiActions.setLoading("loadingContainers", false));
    }
  }, [handleError]);

  useEffect(() => {
    fetchContainers();
  }, [fetchContainers]);

  useEffect(() => {
    if (dataState.allContainers.length === 0) {
      dataDispatch(dataActions.setFilteredContainers([], 0));
      return;
    }

    let filtered = [...dataState.allContainers];
    const { filters } = dataState;

    if (filters.container_number) {
      filtered = filtered.filter((c) =>
        c.container_number
          ?.toUpperCase()
          .includes(filters.container_number.toUpperCase()),
      );
    }
    if (filters.container_size)
      filtered = filtered.filter(
        (c) => c.container_size === filters.container_size,
      );
    if (filters.container_type)
      filtered = filtered.filter(
        (c) => c.container_type === filters.container_type,
      );
    if (filters.owner_type)
      filtered = filtered.filter((c) => c.owner_type === filters.owner_type);
    if (filters.status)
      filtered = filtered.filter((c) => c.current_status === filters.status);
    if (filters.eta_status === "__none__")
      filtered = filtered.filter((c) => !c.assignment_status);
    else if (filters.eta_status)
      filtered = filtered.filter(
        (c) => c.assignment_status === filters.eta_status,
      );
    if (filters.location)
      filtered = filtered.filter((c) => c.location === filters.location);

    const start = (dataState.currentPage - 1) * dataState.rowsPerPage;
    dataDispatch(
      dataActions.setFilteredContainers(
        filtered.slice(start, start + dataState.rowsPerPage),
        filtered.length,
      ),
    );
  }, [
    dataState.filters,
    dataState.allContainers,
    dataState.currentPage,
    dataState.rowsPerPage,
  ]);

  const sizeFilterOptions = useMemo(
    () =>
      [
        ...new Set(
          dataState.allContainers.map((c) => c.container_size).filter(Boolean),
        ),
      ].sort((a, b) => Number(a) - Number(b) || String(a).localeCompare(b)),
    [dataState.allContainers],
  );

  const fetchContainerById = useCallback(
    async (cid) => {
      uiDispatch(uiActions.setLoading("loadingHistory", true));
      historyDispatch(historyActions.setUsageHistory([]));
      try {
        const res = await api.get(`/api/containers/${cid}/usage-history`);
        const grouped = res.data?.groupedByConsignment || {};
        historyDispatch(
          historyActions.setUsageHistory(Object.values(grouped).reverse()),
        );
      } catch (err) {
        historyDispatch(historyActions.setUsageHistory([]));
        handleError(err, "Error fetching container details");
      } finally {
        uiDispatch(uiActions.setLoading("loadingHistory", false));
      }
    },
    [handleError],
  );

  const fetchUnassignedOrders = useCallback(async (cid) => {
    uiDispatch(uiActions.setLoading("loadingUnassigned", true));
    try {
      const res = await api.get(`/api/containers/${cid}/unassigned-orders`);
      historyDispatch(
        historyActions.setUnassignedOrders(res.data?.orders || []),
      );
    } catch {
      historyDispatch(historyActions.setUnassignedOrders([]));
    } finally {
      uiDispatch(uiActions.setLoading("loadingUnassigned", false));
    }
  }, []);

  const handleFilterChange = useCallback((e) => {
    dataDispatch(dataActions.setFilter(e.target.name, e.target.value));
  }, []);

  const handleClearFilters = useCallback(() => {
    dataDispatch(dataActions.clearFilters());
  }, []);

  const handleFormChange = useCallback((e) => {
    formDispatch(formActions.updateForm(e.target.name, e.target.value));
  }, []);

  const handleFileChange = (e) => {
    const incoming = Array.from(e.target.files);
    const combined = [...selectedFiles, ...incoming].slice(0, 5);

    const oversized = incoming.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      handleError(new Error(`${oversized.name} exceeds the 5MB limit`));
      return;
    }
    if (selectedFiles.length + incoming.length > 5) {
      handleError(new Error("You can upload a maximum of 5 files"));
    }
    setSelectedFiles(combined);
  };

  const removeFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const openHistory = useCallback(
    (cid, containerNumber) => {
      historyDispatch(historyActions.openHistory(cid, containerNumber));
      fetchContainerById(cid);
      fetchUnassignedOrders(cid);
    },
    [fetchContainerById, fetchUnassignedOrders],
  );

  const handleEdit = useCallback(async (containerData) => {
    try {
      const response = await api.get(`/api/containers/${containerData.cid}`);
      const container = response.data;

      const formData = {
        ownership: container.owner_type || "soc",
        containerNo: container.container_number || "",
        size: container.container_size || "",
        type: container.container_type || "",
        derived_status: container.derived_status || "",
        location: container.location || "karachi_port",
        dateAdded: new Date().toISOString().split("T")[0],
        dateOfManufacture: container.manufacture_date
          ? new Date(container.manufacture_date).toISOString().split("T")[0]
          : "",
        purchasePrice: container.purchase_price || "",
        purchaseFrom: container.purchase_from || "",
        ownershipDetails: container.owned_by || "Self-Owned",
        currency: container.currency || "USD",
        hireStartDate: container.hire_start_date?.split("T")[0] ?? "",
        hireEndDate: container.hire_end_date?.split("T")[0] ?? "",
        return_date: container.return_date?.split("T")[0] ?? "",
        purchaseDate: container.purchase_date?.split("T")[0] ?? "",
        availableAtDate: container.available_at?.split("T")[0] ?? "",
        vendor: container.hired_by || "",
        freeDays: container.free_days || "",
        placeOfLoading: container.place_of_loading || "",
        placeOfDelivery: container.place_of_destination || "",
      };

      setExistingAttachments(container.attachments || []);
      formDispatch(formActions.setEditing(containerData, formData));
    } catch (error) {
      console.error("Something went wrong", error);
    }
  }, []);

  const resetForm = useCallback(() => {
    formDispatch(formActions.resetForm());
    setExistingAttachments([]);
    setSelectedFiles([]);
  }, []);

  const removeExistingAttachment = useCallback(
    async (attachmentId) => {
      if (!formState.editingContainer?.cid) return;
      try {
        await api.delete(
          `/api/containers/${formState.editingContainer.cid}/attachments/${attachmentId}`,
        );
        setExistingAttachments((prev) =>
          prev.filter((a) => a.id !== attachmentId),
        );
        showToast("Attachment removed", "success");
      } catch (err) {
        handleError(err, "Failed to remove attachment");
      }
    },
    [formState.editingContainer, showToast, handleError],
  );

  const handleFormSubmit = useCallback(async () => {
    try {
      validateForm(formState.formData, places);
    } catch (err) {
      handleError(err);
      return;
    }
    if (!navigator.onLine) {
      handleError(new Error("You are offline. Please check your connection."));
      return;
    }
    uiDispatch(uiActions.setLoading("loadingForm", true));
    try {
      const payload = buildContainerPayload(formState.formData);
      const fd = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined && value !== null) fd.append(key, value);
      });
      selectedFiles.forEach((file) => fd.append("files", file));

      if (formState.isEditing && formState.editingContainer) {
        await api.put(`/api/containers/${formState.editingContainer.cid}`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        showToast("Container updated successfully", "success");
      } else {
        await api.post("/api/containers", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        showToast("Container added successfully", "success");
      }
      resetForm();
      setSelectedFiles([]);
      await fetchContainers();
    } catch (err) {
      handleError(err, "Failed to save container");
    } finally {
      uiDispatch(uiActions.setLoading("loadingForm", false));
    }
  }, [
    formState,
    places,
    selectedFiles,
    handleError,
    showToast,
    resetForm,
    fetchContainers,
  ]);
  const handleQuickEdit = useCallback((container) => {
    uiDispatch(
      uiActions.startQuickEdit(container.cid, {
        current_status: container.assignment_status || "",
        status: container.current_status || "",
        location: container.location || "",
        jobStatus: container.assignment_status || "",
        eta: container.eta || "",
        etaOriginal: container.eta || "",
      }),
    );
  }, []);

  const [savingQuick, setSavingQuick] = useState(false);

  const handleQuickSave = useCallback(
    async (cid) => {
      if (savingQuick) return;
      const t = uiState.tempData;
      const etaLocked = isLockedStatus(t.current_status);
      const newEtaStatus =
        t.jobStatus && t.jobStatus !== "Available" ? t.jobStatus : null;
      const statusChanged = !!newEtaStatus && newEtaStatus !== t.current_status;

      const etaChanged =
        !etaLocked && !statusChanged && !!t.eta && t.eta !== t.etaOriginal;

      if (etaChanged && !isEtaInWindow(t.etaOriginal, t.eta)) {
        const { min, max } = etaWindow(t.etaOriginal);
        showToast(
          `ETA must be between ${min} and ${max}. It can only move forward, up to 30 days.`,
          "warning",
        );
        return;
      }

      setSavingQuick(true);
      try {
        const res = await api.put(`/api/containers/status/${cid}`, {
          current_status: t.current_status,
          container_status: etaLocked ? null : newEtaStatus,
          eta: etaChanged ? t.eta : undefined,
        });
        showToast(
          res.data?.message || "Container updated successfully",
          "success",
        );
        uiDispatch(uiActions.cancelQuickEdit());
        await fetchContainers();
      } catch (err) {
        const data = err.response?.data;
        if (data?.code && err.response.status < 500) {
          showToast(
            data.message ||
              (data.code === "STATUS_LOCKED"
                ? containerEtaLockedMessage(t.current_status)
                : "Update not allowed"),
            "warning",
          );
          if (data.code !== "ETA_OUT_OF_RANGE" && data.code !== "ETA_INVALID") {
            uiDispatch(uiActions.cancelQuickEdit());
            await fetchContainers();
          }
          return;
        }
        handleError(err, "Failed to update container");
      } finally {
        setSavingQuick(false);
      }
    },
    [uiState.tempData, savingQuick, showToast, fetchContainers, handleError],
  );

  const handleQuickCancel = useCallback(() => {
    uiDispatch(uiActions.cancelQuickEdit());
  }, []);

  const markReturned = useCallback(
    async (cid) => {
      if (!navigator.onLine) {
        handleError(
          new Error("You are offline. Please check your connection."),
        );
        return;
      }
      uiDispatch(uiActions.setLoadingReturned(cid, true));
      try {
        await api.put(`/api/containers/${cid}`, {
          derived_status: "Returned",
          remarks: "Marked as returned via frontend",
        });
        await fetchContainers();
        showToast("Container marked as returned successfully", "success");
      } catch (err) {
        handleError(err, "Failed to mark as returned");
      } finally {
        uiDispatch(uiActions.setLoadingReturned(cid, false));
      }
    },
    [handleError, showToast, fetchContainers],
  );

  return {
    filters: dataState.filters,
    currentPage: dataState.currentPage,
    rowsPerPage: dataState.rowsPerPage,
    totalCount: dataState.totalCount,
    sizes: dataState.sizes,
    types: dataState.types,
    ownershipTypes: dataState.ownershipTypes,
    filterPlace: dataState.filterPlace,
    containers: dataState.containers,
    formData: formState.formData,
    isEditing: formState.isEditing,
    editingContainer: formState.editingContainer,
    openAddModal: formState.openAddModal,
    openHistoryModal: historyState.openHistoryModal,
    selectedContainerNo: historyState.selectedContainerNo,
    historyCid: historyState.historyCid,
    usageHistory: historyState.usageHistory,
    unassignedOrders: historyState.unassignedOrders,
    activeHistoryTab: historyState.activeHistoryTab,
    loadingContainers: uiState.loadingContainers,
    loadingForm: uiState.loadingForm,
    loadingReturned: uiState.loadingReturned,
    loadingOptions: uiState.loadingOptions,
    loadingHistory: uiState.loadingHistory,
    loadingUnassigned: uiState.loadingUnassigned,
    generatingPDF: uiState.generatingPDF,
    error: uiState.error,
    editingId: uiState.editingId,
    tempData: uiState.tempData,
    jobStatusOptions,
    isBackwardEtaStatus,
    debouncedContainerNumber,
    selectedFiles,
    existingAttachments,
    setExistingAttachments,
    getPlaceName,
    showToast,
    setOpenAddModal: (open) =>
      open
        ? formDispatch(formActions.openAddModal())
        : formDispatch(formActions.closeAddModal()),
    setOpenHistoryModal: (open) =>
      open
        ? historyDispatch(historyActions.openHistory("", ""))
        : historyDispatch(historyActions.closeHistory()),
    setActiveHistoryTab: (tab) =>
      historyDispatch(historyActions.setActiveTab(tab)),
    setTempData: (updater) => {
      if (typeof updater === "function") {
        const newData = updater(uiState.tempData);
        Object.entries(newData).forEach(([key, value]) => {
          uiDispatch(uiActions.updateTempData(key, value));
        });
      } else {
        Object.entries(updater).forEach(([key, value]) => {
          uiDispatch(uiActions.updateTempData(key, value));
        });
      }
    },
    setGeneratingPDF: (value) => uiDispatch(uiActions.setGeneratingPDF(value)),
    setCurrentPage: (page) => dataDispatch(dataActions.setPage(page)),
    setRowsPerPage: (rows) => dataDispatch(dataActions.setRowsPerPage(rows)),
    handleFilterChange,
    handleClearFilters,
    handleFormChange,
    handleFormSubmit,
    resetForm,
    handleEdit,
    handleQuickEdit,
    handleQuickSave,
    handleQuickCancel,
    savingQuick,
    sizeFilterOptions,
    markReturned,
    openHistory,
    fetchContainers,
    handleFileChange,
    removeFile,
    setSelectedFiles,
    removeExistingAttachment,
  };
};
