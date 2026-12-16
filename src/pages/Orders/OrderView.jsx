import {
  useState,
  useEffect,
  useRef,
  useContext,
  useMemo,
  useCallback,
} from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  CardContent,
  Card,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import InfoIcon from "@mui/icons-material/Info";
import InventoryIcon from "@mui/icons-material/Inventory";
import HistoryIcon from "@mui/icons-material/History";
import PersonIcon from "@mui/icons-material/Person";
import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { HouseBillOfLading } from "../../generators/hblGenerator";
import CollectionsModal from "../../components/orders/CollectionsModal";
import useOrderDocuments from "../../components/orders/useOrderDocuments";
import {
  SectionHeader,
  TabPanel,
} from "../../components/orders/OrderModalView.parts";
import {
  PAYMENT_STATUS,
  T,
  a11yProps,
  resolveFileUrl,
  handleDownloadFile,
  sentDocKey,
  isImage,
  isPdf,
  sumBy,
} from "../../utils/orders/OrderModalView.helpers";
import {
  summaryChip,
  makeRenderSentDocs,
  makeRenderFiles,
  makeRenderApprovalBar,
  makeRenderItemFull,
  makeRenderContainerGroup,
  makeRenderReceiverGroup,
  makeRenderOrderItems,
  makeRenderDropOff,
  makeRenderCollectionProgress,
  makeRenderCollections,
  makeRenderTracking,
  makeJobTable,
  makeRenderJobDetails,
  makeTabs,
} from "../../components/orders/OrderModalView.render";
import {
  makeHandleDownloadHbl,
  makeGenerateOrderPDF,
  makeBuildHistoryGroups,
} from "../../utils/orders/OrderModalView.actions";
import {
  TransportTabPanel,
  SentDocsTabPanel,
  FinanceTabPanel,
} from "../../components/orders/OrderModalView.sections";
import {
  DetailList,
  KpiStrip,
  OrderHeader,
  PartyCard,
  Section,
  StorageLogDialog,
  StorageSection,
  SummaryPanel,
} from "../../components/orders/OrderView.parts";
import {
  getOrderTotals,
  itemsOf,
  partyIdsOf,
  toContainerList,
} from "../../utils/orders/OrderView.helpers";

applyPlugin(jsPDF);

const tealText = (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal);

const OrderView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { places, companies } = useContext(AppContext);
  const { isSuperAdmin, isAdmin, isManager, isAccounts } = useAuth();
  const isReadOnlyRole = isAccounts();
  const canViewJobDetails = isSuperAdmin() || isAdmin() || isAccounts();
  const canViewFinanceTotals = isSuperAdmin() || isAdmin();
  const canApprove = isSuperAdmin() || isAdmin() || isManager();

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [billing, setBilling] = useState(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const [receiverPayments, setReceiverPayments] = useState({});
  const [receiverApprovals, setReceiverApprovals] = useState({});
  const [approvingId, setApprovingId] = useState(null);
  const [syncingZoho, setSyncingZoho] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [sentDocs, setSentDocs] = useState([]);
  const [sentDocsLoading, setSentDocsLoading] = useState(false);
  const [formView, setFormView] = useState(null);
  const [formViewLoadingKey, setFormViewLoadingKey] = useState(null);
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [hblCompanyId, setHblCompanyId] = useState("");
  const [hblHtml, setHblHtml] = useState("");
  const [hblCustomText, setHblCustomText] = useState("");
  const [hblLoading, setHblLoading] = useState(false);
  const [hblDownloading, setHblDownloading] = useState(false);
  const hblFrameRef = useRef(null);
  const [shipView, setShipView] = useState("container");
  const [financeView, setFinanceView] = useState("invoices");
  const [expanded, setExpanded] = useState({});
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [storage, setStorage] = useState(null);
  const [storageLoading, setStorageLoading] = useState(false);
  const [logItem, setLogItem] = useState(null);

  const { openDocuments, documentsDialog } = useOrderDocuments();

  const filterPlaces = useMemo(
    () =>
      (places || []).map((p) => ({ value: p.id.toString(), label: p.name })),
    [places],
  );

  const toggleExpand = (key) => setExpanded((p) => ({ ...p, [key]: !p[key] }));

  const paymentOf = (receiverId) =>
    PAYMENT_STATUS[receiverPayments[receiverId]]?.label;

  const getPlaceName = (placeId) => {
    if (!placeId) return "N/A";
    const p = filterPlaces.find((x) => x.value === placeId.toString());
    return p ? p.label : placeId;
  };

  const getCollectionPlaceName = (placeId) => {
    if (!placeId) return "-";
    const p = filterPlaces.find((x) => x.value === placeId.toString());
    return p ? p.label : placeId;
  };

  const loadOrder = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setLoadError(null);
      try {
        const { data } = await api.get(`/api/orders/${id}`);
        setSelectedOrder(data);
      } catch (err) {
        setLoadError(
          err.response?.data?.error ||
            err.message ||
            "Failed to fetch order details",
        );
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    setSelectedOrder(null);
    setTabValue(0);
    setExpanded({});
    setHblHtml("");
    setHblCompanyId("");
    setHblCustomText("");
    setStorage(null);
    loadOrder();
  }, [id, loadOrder]);

  useEffect(() => {
    if (!selectedOrder?.id || !canViewFinanceTotals) return;
    let active = true;
    setStorageLoading(true);
    api
      .get(
        `/api/notifications/storage-reminder-emails/order/${selectedOrder.id}`,
      )
      .then(({ data }) => {
        if (active) setStorage(data);
      })
      .catch(() => {
        if (active) toast.error("Failed to load storage details.");
      })
      .finally(() => active && setStorageLoading(false));
    return () => {
      active = false;
    };
  }, [selectedOrder, canViewFinanceTotals]);

  useEffect(() => {
    setReceiverApprovals({});
    if (!selectedOrder?.id) return;
    let active = true;
    api
      .get(`/api/zoho-invoice/order/${selectedOrder.id}/payment-status`)
      .then(({ data }) => {
        if (!active) return;
        setReceiverPayments(data.receiverPayments || {});
        setReceiverApprovals(data.receiverApprovals || {});
      })
      .catch(() => {
        if (active) toast.error("Failed to load payment status.");
      });
    return () => {
      active = false;
    };
  }, [selectedOrder?.id]);

  useEffect(() => {
    setBilling(null);
    if (!selectedOrder?.id || !canViewJobDetails) return;
    let active = true;
    setBillingLoading(true);
    api
      .get(`/api/zoho-invoice/order/${selectedOrder.id}/billing`)
      .then(({ data }) => {
        if (!active) return;
        setBilling(data.row);
        setReceiverPayments(data.receiverPayments || {});
      })
      .catch((err) => {
        if (active)
          toast.error(
            err.response?.data?.message || "Failed to load billing data.",
          );
      })
      .finally(() => active && setBillingLoading(false));
    return () => {
      active = false;
    };
  }, [selectedOrder?.id, canViewJobDetails]);

  useEffect(() => {
    setSentDocs([]);
    if (!selectedOrder?.id || isReadOnlyRole) return;
    let active = true;
    setSentDocsLoading(true);
    api
      .get(`/api/signing/orders/${selectedOrder.id}/documents`)
      .then(({ data }) => {
        if (active) setSentDocs(data.documents || []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load sent documents.");
      })
      .finally(() => active && setSentDocsLoading(false));
    return () => {
      active = false;
    };
  }, [selectedOrder?.id, isReadOnlyRole]);

  const handleOpenHbl = async () => {
    const company = (companies || []).find((c) => c.id === hblCompanyId);
    if (!selectedOrder?.id || !company) return;
    setHblLoading(true);
    try {
      const { data } = await api.get(
        `/api/orders/pdf-data/${selectedOrder.id}`,
      );
      const normalized = {
        ...data,
        sender_name: data.sender?.name || data.sender_name || "",
        sender_address: data.sender?.address || data.sender_address || "",
      };
      setHblHtml(
        HouseBillOfLading(normalized, company, getPlaceName, {
          customText: hblCustomText,
        }),
      );
    } catch {
      toast.error("Failed to load HBL data.");
    } finally {
      setHblLoading(false);
    }
  };

  const handleDownloadHbl = makeHandleDownloadHbl({
    hblFrameRef,
    hblDownloading,
    setHblDownloading,
    selectedOrder,
  });

  const getLastSync = () => {
    let best = null;
    [...(billing?.invoices || []), ...(billing?.vendorBills || [])].forEach(
      (d) => {
        if (!d.synced_at) return;
        const t = new Date(d.synced_at).getTime();
        if (Number.isFinite(t) && (!best || t > best.at)) {
          best = { at: t, by: d.synced_by };
        }
      },
    );
    return best;
  };

  const openSentDoc = async (d) => {
    if (d.source === "legacy") {
      if (d.finalUrl) setFormView({ title: d.title, src: d.finalUrl });
      return;
    }
    const key = sentDocKey(d);
    setFormViewLoadingKey(key);
    try {
      const { data } = await api.get(
        `/api/signing/requests/${d.requestId}/documents/${d.documentId}`,
      );
      setFormView({ title: d.title, html: data.document?.html || "" });
    } catch {
      toast.error("Could not open the document.");
    } finally {
      setFormViewLoadingKey(null);
    }
  };

  const renderSentDocs = makeRenderSentDocs({
    sentDocsLoading,
    sentDocs,
    formViewLoadingKey,
    openSentDoc,
  });

  const handleSyncZoho = async () => {
    if (!selectedOrder?.id) return;
    setSyncingZoho(true);
    try {
      const { data } = await api.post(
        `/api/zoho-invoice/order/${selectedOrder.id}/billing/sync`,
      );
      setBilling(data.row);
      setReceiverPayments(data.receiverPayments || {});
      setReceiverApprovals(data.receiverApprovals || {});
      toast.success("Zoho sync complete");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to sync with Zoho.");
    } finally {
      setSyncingZoho(false);
    }
  };

  const openDocPdf = async (kind, doc) => {
    setPdfLoadingId(doc.id);
    try {
      const path =
        kind === "Bill"
          ? `/api/zoho-invoice/bill/${doc.id}/pdf`
          : `/api/zoho-invoice/${doc.id}/pdf`;
      const { data } = await api.get(path, { responseType: "blob" });
      setPreviewDoc({
        kind,
        doc,
        url: URL.createObjectURL(new Blob([data], { type: "application/pdf" })),
      });
    } catch {
      toast.error("Failed to load PDF.");
    } finally {
      setPdfLoadingId(null);
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const handleToggleApproval = async (receiverId, approved) => {
    setApprovingId(receiverId);
    try {
      const { data } = await api.patch(
        `/api/zoho-invoice/order/${selectedOrder.id}/receiver/${receiverId}/payment-approval`,
        { approved },
      );
      setReceiverApprovals((prev) => ({
        ...prev,
        [receiverId]: data.approval,
      }));
      toast.success(approved ? "Release approved" : "Approval removed");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update approval.");
    } finally {
      setApprovingId(null);
    }
  };

  const handleBack = () => {
    if (location.key !== "default") navigate(-1);
    else navigate("/orders");
  };

  const handleEdit = () =>
    navigate(`/orders/${selectedOrder.id}/edit/`, {
      state: { orderId: selectedOrder.id },
    });

  const generateOrderPDF = makeGenerateOrderPDF({
    getPlaceName,
    canViewFinanceTotals,
    billing,
  });

  const handleGeneratePDF = async () => {
    if (!selectedOrder) return;
    setIsGeneratingPDF(true);
    const toastId = toast.loading("Generating PDF…");
    try {
      await generateOrderPDF(selectedOrder);
      toast.update(toastId, {
        render: "PDF downloaded successfully",
        type: "success",
        isLoading: false,
        autoClose: 5000,
      });
    } catch (e) {
      console.error(e);
      toast.update(toastId, {
        render: "Failed to generate PDF",
        type: "error",
        isLoading: false,
        autoClose: 5000,
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const allGatepasses = [
    ...(selectedOrder?.gatepass || []),
    ...(selectedOrder?.receivers || []).flatMap((r) =>
      (r.collections || []).flatMap((c) => c.gatepass || []),
    ),
  ];

  const renderFiles = makeRenderFiles({ setPreviewFile });

  const renderApprovalBar = makeRenderApprovalBar({
    receiverApprovals,
    canApprove,
    approvingId,
    handleToggleApproval,
  });

  const buildShipmentData = () => {
    const receivers = selectedOrder?.receivers || [];
    const items = receivers.flatMap((rec) =>
      itemsOf(rec).map((item) => ({ rec, item })),
    );
    const map = {};
    const unassigned = [];
    items.forEach(({ rec, item }) => {
      const cds = item.containerDetails || [];
      if (!cds.length) {
        unassigned.push({ rec, item });
        return;
      }
      cds.forEach((cd) => {
        const no = cd.container?.container_number || "Unknown";
        if (!map[no]) map[no] = { no, status: cd.status, eta: null, rows: [] };
        if (!map[no].eta && cd.eta) {
          map[no].eta = cd.eta;
          map[no].etaStatus = cd.item_status;
        }
        map[no].rows.push({ rec, item, cd, split: cds.length > 1 });
      });
    });
    return { items, containers: Object.values(map), unassigned };
  };

  const groupHeader = (key, bg, border, children) => (
    <Box
      onClick={() => toggleExpand(key)}
      sx={{
        px: 2.5,
        py: 1.5,
        bgcolor: bg,
        borderBottom: expanded[key] ? `1px solid ${border}` : "none",
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        flexWrap: "wrap",
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <ExpandMoreIcon
        sx={{
          color: tealText,
          transition: "transform 0.2s",
          transform: expanded[key] ? "rotate(180deg)" : "rotate(0deg)",
        }}
      />
      {children}
    </Box>
  );

  const renderItemFull = makeRenderItemFull({
    toggleExpand,
    expanded,
    paymentOf,
  });

  const renderContainerGroup = makeRenderContainerGroup({
    groupHeader,
    expanded,
    renderItemFull,
  });

  const renderUnassignedGroup = (unassigned) => {
    if (!unassigned.length) return null;
    const key = "u";
    return (
      <Card
        variant="outlined"
        sx={{ borderRadius: 2.5, border: `1px solid ${T.orange}88` }}
      >
        {groupHeader(
          key,
          T.orangeLight,
          "var(--rg-orangeMid)",
          <>
            <Typography fontWeight={700} color={T.orangeDark}>
              Not Assigned to a Container
            </Typography>
            <Box sx={{ flex: 1 }} />
            {summaryChip(
              `${unassigned.length} item${unassigned.length > 1 ? "s" : ""}`,
              "var(--rg-white)",
              T.orangeDark,
            )}
            {summaryChip(
              `${sumBy(unassigned, (r) => r.item.totalNumber)} boxes`,
              "var(--rg-white)",
              T.orangeDark,
            )}
          </>,
        )}
        <Collapse in={!!expanded[key]} unmountOnExit>
          <Stack spacing={2} sx={{ p: 2 }}>
            {unassigned.map(({ rec, item }) => (
              <Box key={item.id}>{renderItemFull(rec, item)}</Box>
            ))}
          </Stack>
        </Collapse>
      </Card>
    );
  };

  const renderReceiverGroup = makeRenderReceiverGroup({
    groupHeader,
    paymentOf,
    expanded,
    renderApprovalBar,
    renderItemFull,
  });

  const renderOrderItems = makeRenderOrderItems({
    buildShipmentData,
    selectedOrder,
    shipView,
    expanded,
    setShipView,
    setExpanded,
    renderApprovalBar,
    renderContainerGroup,
    renderUnassignedGroup,
    renderReceiverGroup,
  });

  const renderDropOff = makeRenderDropOff({ selectedOrder });
  const renderCollectionProgress = makeRenderCollectionProgress({
    selectedOrder,
  });
  const renderCollections = makeRenderCollections({
    selectedOrder,
    setPreviewFile,
  });
  const buildHistoryGroups = makeBuildHistoryGroups({
    buildShipmentData,
    selectedOrder,
  });

  const renderHistoryToggle = () => {
    const groups = buildHistoryGroups();
    if (!groups.length) return null;
    const keys = groups.map((g) => `h-${g.key}`);
    const allOpen = keys.every((k) => expanded[k]);
    return (
      <Button
        size="small"
        onClick={() =>
          setExpanded(
            allOpen ? {} : Object.fromEntries(keys.map((k) => [k, true])),
          )
        }
        sx={{ color: tealText, textTransform: "none", fontWeight: 600 }}
      >
        {allOpen ? "Collapse all" : "Expand all"}
      </Button>
    );
  };

  const renderTracking = makeRenderTracking({
    buildHistoryGroups,
    groupHeader,
    expanded,
  });

  const groupByForm = (docs) =>
    Object.values(
      docs.reduce((m, d) => {
        const k = d.formNumber || selectedOrder?.rgl_booking_number || "N/A";
        (m[k] ||= { key: k, docs: [] }).docs.push(d);
        return m;
      }, {}),
    );

  const getOrderRfd = () => {
    const { items } = buildShipmentData();
    const dates = items.map(({ item }) => item.rfdDate);
    if (!dates.length || dates.some((d) => !d)) return null;
    return new Date(Math.max(...dates.map((d) => new Date(d).getTime())));
  };

  const jobTable = makeJobTable({
    groupByForm,
    selectedOrder,
    getOrderRfd,
    expanded,
    setExpanded,
    pdfLoadingId,
    openDocPdf,
    canViewFinanceTotals,
  });

  const renderJobDetails = makeRenderJobDetails({
    billing,
    billingLoading,
    syncingZoho,
    financeView,
    canViewFinanceTotals,
    setFinanceView,
    jobTable,
  });

  const lastSync = getLastSync();
  const financeTabIndex = isReadOnlyRole ? 3 : 6;
  const allTabs = makeTabs({ isReadOnlyRole, canViewJobDetails });
  const underlyingOf = {
    Overview: 0,
    Shipping: 2,
    Transport: 4,
    Files: 5,
    Finance: financeTabIndex,
  };
  const tabs = allTabs.filter((t) => underlyingOf[t.label] !== undefined);
  const displayIndex = Math.max(
    0,
    tabs.findIndex((t) => underlyingOf[t.label] === tabValue),
  );

  const openCollections = () => setCollectionsOpen(true);
  const openOrderDocuments = () => openDocuments(selectedOrder.id);
  const openLog = (target) => setLogItem(target);

  const ownerIsSender = (selectedOrder?.sender_type || "sender") === "sender";
  const ownerLabel = ownerIsSender ? "Sender" : "Receiver";
  const listLabel = ownerIsSender ? "Receivers" : "Senders";
  const listSingular = ownerIsSender ? "Receiver" : "Sender";

  const totals = getOrderTotals(selectedOrder);

  const paymentRows = (selectedOrder?.receivers || [])
    .filter((r) => paymentOf(r.id))
    .map((r) => ({
      id: r.id,
      name: r.receiver_name || `${listSingular} ${r.id}`,
      label: paymentOf(r.id),
    }));

  if (loading && !selectedOrder) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          py: 12,
          gap: 2,
        }}
      >
        <CircularProgress size={36} sx={{ color: tealText }} />
        <Typography color="text.secondary">Loading order details…</Typography>
      </Box>
    );
  }

  if (loadError || !selectedOrder) {
    return (
      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <Alert severity="error" sx={{ borderRadius: 2, mb: 2 }}>
          {loadError || "Order not found"}
        </Alert>
        <Button variant="outlined" onClick={handleBack}>
          Back to orders
        </Button>
      </Box>
    );
  }

  const ownerRows = [
    ["Name", selectedOrder.sender_name],
    ["Contact", selectedOrder.sender_contact, { copy: true }],
    ["Email", selectedOrder.sender_email, { copy: true }],
    ["Ref", selectedOrder.sender_ref, { copy: true }],
    ["Owner type", selectedOrder.selected_sender_owner],
    ["Address", selectedOrder.sender_address],
    ["Remarks", selectedOrder.sender_remarks],
  ];

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2.5 }, pb: { xs: 8, sm: 10 } }}>
      <OrderHeader
        order={selectedOrder}
        tabs={tabs}
        tabValue={displayIndex}
        onTab={(i) => setTabValue(underlyingOf[tabs[i].label])}
        onBack={handleBack}
        onEdit={handleEdit}
        onPdf={handleGeneratePDF}
        onCollections={openCollections}
        onDocuments={openOrderDocuments}
        onRefresh={() => loadOrder({ silent: true })}
        pdfBusy={isGeneratingPDF}
        readOnly={isReadOnlyRole}
        tabProps={a11yProps}
      />

      <Box
        sx={{
          mt: 2,
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1fr) 340px",
          },
          gap: 2.5,
          alignItems: "start",
        }}
      >
        <Box sx={{ minWidth: 0, order: { xs: 2, lg: 1 } }}>
          <TabPanel value={tabValue} index={0}>
            <Stack spacing={2.5}>
              <KpiStrip totals={totals} />
              <Section
                icon={<InfoIcon fontSize="small" />}
                title="Order information"
              >
                <DetailList
                  rows={[
                    [
                      "RGL Booking #",
                      selectedOrder.rgl_booking_number,
                      { copy: true },
                    ],
                    ["Tracking ID", selectedOrder.tracking_id, { copy: true }],
                    ["Booking Ref", selectedOrder.booking_ref],
                    ["Status", selectedOrder.status],
                    [
                      "Point of Origin",
                      getPlaceName(selectedOrder.point_of_origin),
                    ],
                    [
                      "Place of Loading",
                      getPlaceName(selectedOrder.place_of_loading),
                    ],
                    [
                      "Place of Delivery",
                      getPlaceName(selectedOrder.place_of_delivery),
                    ],
                    [
                      "Final Destination",
                      getPlaceName(selectedOrder.final_destination),
                    ],
                    ["Shipping Line", selectedOrder.shipping_line],
                    ["Transport Type", selectedOrder.transport_type],
                    ["Collection Scope", selectedOrder.collection_scope],
                    ["Total Assigned Qty", selectedOrder.total_assigned_qty],
                    [
                      "Created At",
                      new Date(selectedOrder.created_at).toLocaleString(
                        "en-GB",
                        {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      ),
                    ],
                    ["Order Remarks", selectedOrder.order_remarks],
                  ]}
                />
              </Section>
              {canViewFinanceTotals && (
                <StorageSection
                  storage={storage}
                  loading={storageLoading}
                  onOpenLog={openLog}
                />
              )}
              {renderCollectionProgress()}
              <PartyCard
                index={1}
                roleLabel={`${ownerLabel} (order owner)`}
                name={selectedOrder.sender_name}
                rows={ownerRows}
                ids={partyIdsOf(selectedOrder, "sender")}
              />
              <Typography
                variant="subtitle1"
                fontWeight={700}
                sx={{ pt: 1, display: "flex", alignItems: "center", gap: 1 }}
              >
                <PersonIcon fontSize="small" sx={{ color: tealText }} />
                {listLabel} ({(selectedOrder.receivers || []).length})
              </Typography>
              {(selectedOrder.receivers || []).length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No {listLabel.toLowerCase()} found
                </Typography>
              )}
              {(selectedOrder.receivers || []).map((rec, i) => (
                <PartyCard
                  key={rec.id || i}
                  index={i + 1}
                  roleLabel={listSingular}
                  name={rec.receiver_name}
                  status={rec.status || "Order Created"}
                  eta={rec.eta && String(rec.eta).trim()}
                  etd={rec.etd && String(rec.etd).trim()}
                  payment={paymentOf(rec.id)}
                  ids={partyIdsOf(rec)}
                  containers={toContainerList(rec.containers)}
                  rows={[
                    ["Contact", rec.receiver_contact, { copy: true }],
                    ["Email", rec.receiver_email, { copy: true }],
                    ["Ref", rec.receiver_ref, { copy: true }],
                    [
                      "Tracking ID",
                      rec.tracking_id || itemsOf(rec)[0]?.trackingId,
                      { copy: true },
                    ],
                    ["Total packages", rec.total_number],
                    [
                      "Total weight",
                      rec.total_weight ? `${rec.total_weight} kg` : null,
                    ],
                    ["Full / Partial", rec.full_partial],
                    ["Qty delivered", rec.qty_delivered],
                    ["Address", rec.receiver_address],
                    ["Remarks", rec.remarks],
                  ]}
                />
              ))}
            </Stack>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <Stack spacing={2.5}>
              <Section
                icon={<InventoryIcon fontSize="small" />}
                title="Shipping details"
              >
                {renderCollectionProgress()}
                {renderOrderItems()}
              </Section>
              {!isReadOnlyRole && (
                <Card
                  variant="outlined"
                  sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
                >
                  <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <SectionHeader
                      icon={
                        <HistoryIcon sx={{ color: tealText, fontSize: 20 }} />
                      }
                      title="Status History"
                      count={(selectedOrder.tracking || []).length}
                      mb={1.5}
                      action={renderHistoryToggle()}
                    />
                    {renderTracking()}
                  </CardContent>
                </Card>
              )}
            </Stack>
          </TabPanel>

          {!isReadOnlyRole && (
            <TransportTabPanel
              renderCollections={renderCollections}
              renderDropOff={renderDropOff}
              selectedOrder={selectedOrder}
              tabValue={tabValue}
            />
          )}

          {!isReadOnlyRole && (
            <SentDocsTabPanel
              allGatepasses={allGatepasses}
              companies={companies}
              handleOpenHbl={handleOpenHbl}
              hblCompanyId={hblCompanyId}
              hblCustomText={hblCustomText}
              hblLoading={hblLoading}
              isReadOnlyRole={isReadOnlyRole}
              renderFiles={renderFiles}
              renderSentDocs={renderSentDocs}
              selectedOrder={selectedOrder}
              sentDocs={sentDocs}
              setHblCompanyId={setHblCompanyId}
              setHblCustomText={setHblCustomText}
              tabValue={tabValue}
            />
          )}

          {canViewJobDetails && (
            <FinanceTabPanel
              financeTabIndex={financeTabIndex}
              handleSyncZoho={handleSyncZoho}
              lastSync={lastSync}
              renderJobDetails={renderJobDetails}
              syncingZoho={syncingZoho}
              tabValue={tabValue}
            />
          )}
        </Box>

        <Box sx={{ minWidth: 0, order: { xs: 1, lg: 2 }, pt: { lg: 2.5 } }}>
          <SummaryPanel
            order={selectedOrder}
            totals={totals}
            storage={storage}
            storageLoading={storageLoading}
            canSeeStorage={canViewFinanceTotals}
            placeName={getPlaceName}
            payments={paymentRows}
            readOnly={isReadOnlyRole}
            onCollections={openCollections}
            onStorage={() => {
              setTabValue(0);
              openLog("all");
            }}
          />
        </Box>
      </Box>

      {documentsDialog}

      <CollectionsModal
        open={collectionsOpen}
        onClose={() => setCollectionsOpen(false)}
        order={selectedOrder}
        getPlaceName={getCollectionPlaceName}
        onSave={() => loadOrder({ silent: true })}
      />

      <StorageLogDialog
        open={logItem !== null}
        onClose={() => setLogItem(null)}
        storage={storage}
        itemId={logItem}
      />

      <Dialog
        open={!!previewFile}
        onClose={() => setPreviewFile(null)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography fontWeight={700} noWrap>
            {previewFile?.originalname}
          </Typography>
          <Box>
            <IconButton onClick={() => handleDownloadFile(previewFile)}>
              <DownloadIcon />
            </IconButton>
            <IconButton onClick={() => setPreviewFile(null)}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{ p: 0, bgcolor: T.grey100, textAlign: "center" }}
        >
          {previewFile && isImage(previewFile) && (
            <Box
              component="img"
              src={resolveFileUrl(previewFile)}
              alt={previewFile.originalname}
              sx={{ maxWidth: "100%", maxHeight: "75vh", objectFit: "contain" }}
            />
          )}
          {previewFile && isPdf(previewFile) && (
            <iframe
              title={previewFile.originalname}
              src={resolveFileUrl(previewFile)}
              style={{ width: "100%", height: "75vh", border: 0 }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!hblHtml}
        onClose={() => setHblHtml("")}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography fontWeight={700}>House Bill of Lading</Typography>
          <Box>
            <Button
              variant="contained"
              size="small"
              disabled={hblDownloading}
              onClick={handleDownloadHbl}
              startIcon={
                hblDownloading ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <DownloadIcon />
                )
              }
              sx={{
                mr: 1,
                bgcolor: T.orange,
                "&:hover": { bgcolor: T.orangeDark },
              }}
            >
              Download
            </Button>
            <IconButton onClick={() => setHblHtml("")}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, bgcolor: "var(--rg-pageBg)" }}>
          <iframe
            ref={hblFrameRef}
            title="hbl-preview"
            srcDoc={hblHtml}
            style={{ width: "100%", height: "75vh", border: 0 }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!formView}
        onClose={() => setFormView(null)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography fontWeight={700}>{formView?.title}</Typography>
          <IconButton onClick={() => setFormView(null)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, bgcolor: "var(--rg-pageBg)" }}>
          {formView?.html !== undefined && (
            <iframe
              title="sent-form"
              srcDoc={formView.html}
              style={{ width: "100%", height: "78vh", border: 0 }}
            />
          )}
          {formView?.src && (
            <iframe
              title="sent-form"
              src={formView.src}
              style={{ width: "100%", height: "78vh", border: 0 }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(previewDoc)}
        onClose={closePreview}
        maxWidth="lg"
        fullWidth
      >
        {previewDoc && (
          <>
            <DialogTitle>
              {previewDoc.kind} Preview · {previewDoc.doc.number}
            </DialogTitle>
            <DialogContent dividers sx={{ p: 0 }}>
              <iframe
                title="document-preview"
                src={previewDoc.url}
                style={{ width: "100%", height: "75vh", border: 0 }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={closePreview}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default OrderView;
