import { useState, useEffect, useContext, useRef, useMemo } from "react";
import {
  Paper,
  Typography,
  Button,
  Stack,
  TablePagination,
  CircularProgress,
  Snackbar,
  Alert,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import OrderModalView from "../../components/orders/OrderModalView";
import AssignModal from "../../components/orders/AssignContainer";
import { api } from "../../libs/client";
import { AppContext } from "../../context/AppContext";
import { buildStatusRankMap } from "../../constants/lockedStatuses";
import { useLoading } from "../../context/LoadingContext";
import { useAuth } from "../../context/AuthContext";
import CollectionsModal from "../../components/orders/CollectionsModal";
import { WharfageConsignmentNote } from "../../generators/mblGenerator";
import { HouseBillOfLading } from "../../generators/hblGenerator";
import {
  isDelivered,
  isItemDelivered,
  toLocalISO,
  etaBounds,
  FILTER_OPTIONS,
  withParty,
} from "../../utils/orders/Orders.helpers";
import {
  PartyShipperUndertakingForANF,
  PartyShipperIndemnityForEachOrderFormat,
  DubaiLetterOfIndemnityForCustoms,
  KarachiGovtCustomsStampPaperUndertakingFormat,
  KarachiUndertakingForCustomsEachSenderShouldGive,
  ReceiverUndertakingForDubaiCustoms,
  ReceiverUndertakingDubaiANF,
  SenderUndertakingForThirdPartyShipper,
} from "../../documents/orderDocuments";
import {
  DocumentsDialog,
  OrdersToolbar,
  OrdersFilterBar,
  OrdersTable,
  FilterDialog,
  TrackingSyncDialog,
  DirectAssignDialog,
  StatusUpdateDialog,
  OrderActionMenu,
} from "../../components/orders/Orders.sections";
import { makePrettyList } from "../../components/orders/Orders.render";
import {
  makeFetchOrders,
  makeHandleSyncFile,
  makeRunTrackingSync,
  makeHandleDocuments,
  makeHandleAssign,
  makeExportOrders,
  makeHandleDirectAssign,
  makeHandleOpenDirectAssign,
} from "../../utils/orders/Orders.actions";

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
  const [hubTab, setHubTab] = useState(0);
  const [signPreselect, setSignPreselect] = useState([]);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [trackerKey, setTrackerKey] = useState(0);
  const [, setDocuments] = useState([]);
  const [, setDocumentsLoading] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [error, setError] = useState(null);
  const [loadingContainers, setLoadingContainers] = useState(false);
  const [, setAssignmentError] = useState(null);
  const [selectedContainers, setSelectedContainers] = useState([]);
  const [, setAssigning] = useState(false);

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
  const [, setSelectedContainer] = useState("");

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

  const [actionMenuOrder, setActionMenuOrder] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);

  const [docTab, setDocTab] = useState(0);
  const [activeDocKey, setActiveDocKey] = useState(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [activeOrderData, setActiveOrderData] = useState(null);
  const printFrameRef = useRef(null);
  const [mblVariant] = useState("original");
  const [hblCustomText, setHblCustomText] = useState("");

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

  const fetchOrders = makeFetchOrders({
    setIsLoading,
    setError,
    page,
    rowsPerPage,
    filters,
    lastQueryRef,
    setHasActiveFilter,
    selectAllFilteredRef,
    setSelectAllFiltered,
    setSelectedOrders,
    setOrders,
    setTotal,
    setSnackbar,
  });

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

  const handleSyncFile = makeHandleSyncFile({
    setSyncFileName,
    setSyncRows,
    setSyncResult,
    setSyncParseError,
  });

  const runTrackingSync = makeRunTrackingSync({
    syncRows,
    setSyncRunning,
    setSyncResult,
    fetchOrders,
    setSnackbar,
  });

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

  const openBookingHub = () => {
    setTempOrderId(null);
    setDocuments([]);
    setActiveDocKey(null);
    setActiveOrderData(null);
    setSignPreselect([]);
    setHubTab(2);
    setOpenDocumentsModal(true);
  };

  const handleDocuments = makeHandleDocuments({
    setHubTab,
    setSignPreselect,
    setTempOrderId,
    setDocumentsLoading,
    setOpenDocumentsModal,
    setActiveDocKey,
    setSelectedCompanyId,
    setActiveOrderData,
    setHblCustomText,
    setSnackbar,
  });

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
  const handleAssign = makeHandleAssign({
    setSnackbar,
    fetchContainers,
    fetchOrders,
    setSelectedOrders,
    setSelectedContainer,
  });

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

  const exportOrders = makeExportOrders({
    setExportMenuAnchor,
    total,
    setSnackbar,
    setExporting,
    lastQueryRef,
    selectedOrders,
    getPlaceName,
  });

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

  const handleDirectAssign = makeHandleDirectAssign({
    directSelectedContainers,
    selectedOrders,
    setSnackbar,
    setAssigning,
    orders,
    fetchContainers,
    fetchOrders,
    setOpenDirectAssign,
    setDirectSelectedContainers,
  });
  const handleOpenDirectAssign = makeHandleOpenDirectAssign({
    setLoadingContainers,
    setAssignmentError,
    setSnackbar,
    setTempOrderId,
    loadContainers,
    orders,
    selectedOrders,
    places,
    setContainers,
    setOpenDirectAssign,
  });
  const handleCloseDirectAssign = () => {
    setOpenDirectAssign(false);
    setDirectSelectedContainers(null);
  };

  const PrettyList = makePrettyList({ handleCopyContainer });

  const CombinedTooltip = ({ order }) => {
    return (
      <PrettyList receivers={order.receivers} title="Receivers & Containers" />
    );
  };

  const numSelected = selectedOrders.length;
  const rowCount = orders.length;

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
      <DocumentsDialog
        activeDocHtml={activeDocHtml}
        activeDocKey={activeDocKey}
        activeOrderData={activeOrderData}
        companies={companies}
        docTab={docTab}
        getPlacePort={getPlacePort}
        handleCloseDocumentsModal={handleCloseDocumentsModal}
        handlePrintActiveDoc={handlePrintActiveDoc}
        hblCustomText={hblCustomText}
        hubTab={hubTab}
        isBrandable={isBrandable}
        openDocumentsModal={openDocumentsModal}
        printFrameRef={printFrameRef}
        selectedCompanyId={selectedCompanyId}
        sendDialogOpen={sendDialogOpen}
        setActiveDocKey={setActiveDocKey}
        setDocTab={setDocTab}
        setHblCustomText={setHblCustomText}
        setHubTab={setHubTab}
        setSelectedCompanyId={setSelectedCompanyId}
        setSendDialogOpen={setSendDialogOpen}
        setSignPreselect={setSignPreselect}
        setTrackerKey={setTrackerKey}
        signPreselect={signPreselect}
        tempOrderId={tempOrderId}
        trackerKey={trackerKey}
      />

      <Paper
        sx={{
          p: 3,
          borderRadius: 3,
          boxShadow: 3,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
        }}
      >
        <OrdersToolbar
          exportMenuAnchor={exportMenuAnchor}
          exportOrders={exportOrders}
          exporting={exporting}
          handleOpenDirectAssign={handleOpenDirectAssign}
          hasActiveFilter={hasActiveFilter}
          isLoading={isLoading}
          loadingContainers={loadingContainers}
          navigate={navigate}
          numSelected={numSelected}
          openBookingHub={openBookingHub}
          readOnlyRole={readOnlyRole}
          selectAllFiltered={selectAllFiltered}
          selectedOrders={selectedOrders}
          setExportMenuAnchor={setExportMenuAnchor}
          setOpenAssignModal={setOpenAssignModal}
          total={total}
        />
        <OrdersFilterBar
          activeFilterCount={activeFilterCount}
          fetchOrders={fetchOrders}
          filters={filters}
          handleClearSearch={handleClearSearch}
          handleFilterChange={handleFilterChange}
          openFilters={openFilters}
          readOnlyRole={readOnlyRole}
          setFilters={setFilters}
          setOpenSync={setOpenSync}
          statuses={statuses}
        />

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
        <OrdersTable
          CombinedTooltip={CombinedTooltip}
          getPlaceName={getPlaceName}
          handleClick={handleClick}
          handleCopyContainer={handleCopyContainer}
          handleOpenActionMenu={handleOpenActionMenu}
          handleSelectAllClick={handleSelectAllClick}
          handleView={handleView}
          isSelected={isSelected}
          numSelected={numSelected}
          orders={orders}
          readOnlyRole={readOnlyRole}
          rowCount={rowCount}
          selectAllFiltered={selectAllFiltered}
          statuses={statuses}
        />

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
        <FilterDialog
          applyFilters={applyFilters}
          filterDraft={filterDraft}
          fullScreen={fullScreen}
          openFilterModal={openFilterModal}
          resetFilters={resetFilters}
          setFilterDraft={setFilterDraft}
          setOpenFilterModal={setOpenFilterModal}
        />
        <TrackingSyncDialog
          handleCloseSync={handleCloseSync}
          handleSyncFile={handleSyncFile}
          openSync={openSync}
          runTrackingSync={runTrackingSync}
          syncFileName={syncFileName}
          syncParseError={syncParseError}
          syncResult={syncResult}
          syncRows={syncRows}
          syncRunning={syncRunning}
        />
        <DirectAssignDialog
          containers={containers}
          directSelectedContainers={directSelectedContainers}
          handleCloseDirectAssign={handleCloseDirectAssign}
          handleDirectAssign={handleDirectAssign}
          loadingContainers={loadingContainers}
          numSelected={numSelected}
          openDirectAssign={openDirectAssign}
          setDirectSelectedContainers={setDirectSelectedContainers}
        />
        <StatusUpdateDialog
          baseEta={baseEta}
          canBoth={canBoth}
          canEta={canEta}
          canStatus={canStatus}
          currentItemStatus={currentItemStatus}
          etaChanged={etaChanged}
          etaInvalid={etaInvalid}
          etaRange={etaRange}
          etaSaving={etaSaving}
          fullScreen={fullScreen}
          handleCloseStatusDialog={handleCloseStatusDialog}
          handleContainerChange={handleContainerChange}
          handleNotify={handleNotify}
          handleReceiverChange={handleReceiverChange}
          handleShippingChange={handleShippingChange}
          handleStatusChange={handleStatusChange}
          isLoading={isLoading}
          needsCid={needsCid}
          openStatusDialog={openStatusDialog}
          selectedCid={selectedCid}
          selectedEta={selectedEta}
          selectedItemDelivered={selectedItemDelivered}
          selectedOrderForUpdate={selectedOrderForUpdate}
          selectedReceiverForUpdate={selectedReceiverForUpdate}
          selectedReceiverForUpdateDetails={selectedReceiverForUpdateDetails}
          selectedStatus={selectedStatus}
          setSelectedEta={setSelectedEta}
          setUpdateMenuAnchor={setUpdateMenuAnchor}
          statusRankMap={statusRankMap}
          statuses={statuses}
          updateMenuAnchor={updateMenuAnchor}
          updateOptions={updateOptions}
        />
        <OrderActionMenu
          actionMenuOrder={actionMenuOrder}
          handleCloseActionMenu={handleCloseActionMenu}
          handleDocuments={handleDocuments}
          handleEdit={handleEdit}
          handleStatusUpdate={handleStatusUpdate}
          handleView={handleView}
          menuPosition={menuPosition}
          readOnlyRole={readOnlyRole}
          setCollectionsOrder={setCollectionsOrder}
          setOpenCollectionsModal={setOpenCollectionsModal}
          setSnackbar={setSnackbar}
        />
      </Paper>
    </>
  );
};

export default OrdersList;
