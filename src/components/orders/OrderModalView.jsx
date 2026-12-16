import { useState, useEffect, useRef, useContext } from "react";
import {
  Box,
  Typography,
  Button,
  Stack,
  Chip,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Alert,
  IconButton,
  Card,
  Tabs,
  Tab,
  Collapse,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import InfoIcon from "@mui/icons-material/Info";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import PersonIcon from "@mui/icons-material/Person";
import InventoryIcon from "@mui/icons-material/Inventory";
import DownloadIcon from "@mui/icons-material/Download";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { getOrderStatusColor } from "../../utils/orders/orderUtils";
import { useNavigate } from "react-router-dom";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { HouseBillOfLading } from "../../generators/hblGenerator";
import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import { toast } from "react-toastify";
import HistoryIcon from "@mui/icons-material/History";
import { FieldGrid, SectionHeader, TabPanel } from "./OrderModalView.parts";
import {
  PAYMENT_STATUS,
  T,
  a11yProps,
  resolveFileUrl,
  handleDownloadFile,
  formatDate,
  sentDocKey,
  isImage,
  isPdf,
  sumBy,
} from "../../utils/orders/OrderModalView.helpers";
import {
  summaryChip,
  makeRenderSentDocs,
  makeRenderFiles,
  makeRenderReceivers,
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
} from "./OrderModalView.render";
import {
  makeHandleDownloadHbl,
  makeGenerateOrderPDF,
  makeBuildHistoryGroups,
} from "../../utils/orders/OrderModalView.actions";
import {
  TransportTabPanel,
  SentDocsTabPanel,
  FinanceTabPanel,
  OrderModalActions,
} from "./OrderModalView.sections";

applyPlugin(jsPDF);

const OrderModalView = ({
  openModal,
  handleCloseModal,
  selectedOrder,
  modalLoading,
  modalError,
  places,
}) => {
  const [tabValue, setTabValue] = useState(0);
  const navigate = useNavigate();
  const [, setAssignments] = useState({});
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const { isSuperAdmin, isAdmin, isManager, isAccounts } = useAuth();
  const isReadOnlyRole = isAccounts();
  const canViewJobDetails = isSuperAdmin() || isAdmin() || isAccounts();
  const canViewFinanceTotals = isSuperAdmin() || isAdmin();
  const canApprove = isSuperAdmin() || isAdmin() || isManager();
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

  const { companies } = useContext(AppContext);
  const [hblCompanyId, setHblCompanyId] = useState("");
  const [hblHtml, setHblHtml] = useState("");
  const [hblCustomText, setHblCustomText] = useState("");
  const [hblLoading, setHblLoading] = useState(false);
  const [hblDownloading, setHblDownloading] = useState(false);
  const hblFrameRef = useRef(null);

  const [shipView, setShipView] = useState("container");
  const [financeView, setFinanceView] = useState("invoices");
  const [expanded, setExpanded] = useState({});

  const toggleExpand = (key) => setExpanded((p) => ({ ...p, [key]: !p[key] }));

  const paymentOf = (receiverId) =>
    PAYMENT_STATUS[receiverPayments[receiverId]]?.label;

  const getPlaceName = (id) => {
    if (!id) return "N/A";
    const p = places?.find((p) => p.value === id.toString());
    return p ? p.label : id;
  };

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

  useEffect(() => {
    if (openModal && selectedOrder) {
      const init = {};
      (selectedOrder.receivers || []).forEach((r) => {
        if (r.container_id) init[r.id] = r.container_id;
      });
      setAssignments(init);
      setTabValue(0);
      setExpanded({});
      setHblHtml("");
      setHblCompanyId("");
      setHblCustomText("");
    }
  }, [openModal, selectedOrder]);

  useEffect(() => {
    setReceiverApprovals({});
    if (!openModal || !selectedOrder?.id) return;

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
  }, [openModal, selectedOrder?.id]);

  useEffect(() => {
    setBilling(null);
    setReceiverPayments({});
    if (!openModal || !selectedOrder?.id || !canViewJobDetails) return;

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
  }, [openModal, selectedOrder?.id, canViewJobDetails]);

  useEffect(() => {
    setSentDocs([]);
    if (!openModal || !selectedOrder?.id || isReadOnlyRole) return;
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
  }, [openModal, selectedOrder?.id, isReadOnlyRole]);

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

  getOrderStatusColor(selectedOrder?.status);

  const handleEdit = (id) => {
    handleCloseModal();
    navigate(`/orders/${id}/edit/`, { state: { orderId: id } });
  };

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

  const renderReceivers = makeRenderReceivers({ selectedOrder });

  const renderApprovalBar = makeRenderApprovalBar({
    receiverApprovals,
    canApprove,
    approvingId,
    handleToggleApproval,
  });

  const buildShipmentData = () => {
    const receivers = selectedOrder?.receivers || [];
    const items = receivers.flatMap((rec) =>
      (rec.shippingDetails || rec.shippingdetails || []).map((item) => ({
        rec,
        item,
      })),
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
          color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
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
        sx={{
          color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
          textTransform: "none",
          fontWeight: 600,
        }}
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

  const tabs = makeTabs({ isReadOnlyRole, canViewJobDetails });

  return (
    <>
      <Dialog
        open={openModal}
        onClose={handleCloseModal}
        maxWidth="xl"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            overflow: "hidden",
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            bgcolor: T.teal,
            color: "#fff",
            py: 2,
            px: 3,
            flexShrink: 0,
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              flexWrap: "wrap",
            }}
          >
            <LocalShippingIcon sx={{ fontSize: 22 }} />
            <Typography variant="h6" fontWeight={700} noWrap>
              {selectedOrder?.rgl_booking_number || "Order Details"}
            </Typography>
            {selectedOrder?.created_at && (
              <Chip
                label={`Created Date: ${formatDate(selectedOrder.created_at)}`}
                size="small"
                variant="outlined"
                sx={{
                  borderColor: "rgba(255,255,255,0.5)",
                  color: "#fff",
                  fontSize: 12,
                }}
              />
            )}
          </Box>
          <IconButton
            onClick={handleCloseModal}
            sx={{
              color: "#fff",
              "&:hover": { bgcolor: "rgba(255,255,255,0.12)" },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <Box
          sx={{
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: T.white,
            flexShrink: 0,
          }}
        >
          <Tabs
            value={tabValue}
            onChange={(_, v) => setTabValue(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              px: 1,
              minHeight: 52,
              "& .MuiTab-root": {
                minHeight: 52,
                fontSize: 13,
                fontWeight: 600,
                color: T.grey600,
                gap: 0.5,
              },
              "& .Mui-selected": { color: `${T.teal} !important` },
            }}
            TabIndicatorProps={{
              style: {
                backgroundColor: T.teal,
                height: 3,
                borderRadius: "3px 3px 0 0",
              },
            }}
          >
            {tabs.map((t, i) => (
              <Tab
                key={i}
                label={t.label}
                icon={t.icon}
                iconPosition="start"
                {...a11yProps(i)}
              />
            ))}
          </Tabs>
        </Box>

        <DialogContent
          sx={{ p: 0, bgcolor: "var(--rg-pageBg)", overflowY: "auto" }}
        >
          {modalLoading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                py: 10,
                gap: 2,
              }}
            >
              <CircularProgress
                size={36}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                }}
              />
              <Typography color="text.secondary">
                Loading order details…
              </Typography>
            </Box>
          ) : modalError ? (
            <Alert severity="error" sx={{ m: 3, borderRadius: 2 }}>
              {modalError}
            </Alert>
          ) : selectedOrder ? (
            <Box sx={{ p: { xs: 2, sm: 3 } }}>
              <TabPanel value={tabValue} index={0}>
                <Card
                  variant="outlined"
                  sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
                >
                  <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <SectionHeader
                      icon={
                        <InfoIcon
                          sx={{
                            color: (t) =>
                              t.palette.mode === "dark" ? "#5eead4" : T.teal,
                            fontSize: 20,
                          }}
                        />
                      }
                      title="Order Information"
                    />
                    <FieldGrid
                      cols={4}
                      copyKeys={["Tracking ID", "RGL Booking #"]}
                      data={{
                        "Tracking ID": selectedOrder.tracking_id,
                        "Booking Ref": selectedOrder.booking_ref,
                        "RGL Booking #": selectedOrder.rgl_booking_number,
                        Status: selectedOrder.status,
                        "Point of Origin": getPlaceName(
                          selectedOrder.point_of_origin,
                        ),
                        "Place of Loading": getPlaceName(
                          selectedOrder.place_of_loading,
                        ),
                        "Place of Delivery": getPlaceName(
                          selectedOrder.place_of_delivery,
                        ),
                        "Final Destination": getPlaceName(
                          selectedOrder.final_destination,
                        ),

                        "Shipping Line": selectedOrder.shipping_line,
                        "Transport Type": selectedOrder.transport_type,
                        "Collection Scope": selectedOrder.collection_scope,
                        "Total Assigned Qty": selectedOrder.total_assigned_qty,

                        "Created At": new Date(
                          selectedOrder.created_at,
                        ).toLocaleString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                        "Order Remarks": selectedOrder.order_remarks,
                      }}
                    />
                  </CardContent>
                </Card>
              </TabPanel>

              <TabPanel value={tabValue} index={1}>
                <Stack spacing={3}>
                  <Card
                    variant="outlined"
                    sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
                  >
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                      <SectionHeader
                        icon={
                          <PersonIcon
                            sx={{
                              color: (t) =>
                                t.palette.mode === "dark" ? "#5eead4" : T.teal,
                              fontSize: 20,
                            }}
                          />
                        }
                        title="Sender Details"
                      />
                      <FieldGrid
                        cols={3}
                        data={{
                          Name: selectedOrder.sender_name,
                          Contact: selectedOrder.sender_contact,
                          Email: selectedOrder.sender_email,
                          Address: selectedOrder.sender_address,
                          "Sender Ref": selectedOrder.sender_ref,
                          "Sender Owner": selectedOrder.selected_sender_owner,
                          Remarks: selectedOrder.sender_remarks,
                        }}
                      />
                    </CardContent>
                  </Card>

                  <Card
                    variant="outlined"
                    sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
                  >
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                      <SectionHeader
                        icon={
                          <PersonIcon
                            sx={{
                              color: (t) =>
                                t.palette.mode === "dark" ? "#5eead4" : T.teal,
                              fontSize: 20,
                            }}
                          />
                        }
                        title="Receivers"
                        count={(selectedOrder.receivers || []).length}
                      />
                      {renderReceivers()}
                    </CardContent>
                  </Card>
                </Stack>
              </TabPanel>

              <TabPanel value={tabValue} index={2}>
                <Card
                  variant="outlined"
                  sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
                >
                  <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                    <SectionHeader
                      icon={
                        <InventoryIcon
                          sx={{
                            color: (t) =>
                              t.palette.mode === "dark" ? "#5eead4" : T.teal,
                            fontSize: 20,
                          }}
                        />
                      }
                      title="Shipping Details"
                    />
                    {renderCollectionProgress()}
                    {renderOrderItems()}
                  </CardContent>
                </Card>
              </TabPanel>
              {!isReadOnlyRole && (
                <TabPanel value={tabValue} index={3}>
                  <Card
                    variant="outlined"
                    sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
                  >
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                      <SectionHeader
                        icon={
                          <HistoryIcon
                            sx={{
                              color: (t) =>
                                t.palette.mode === "dark" ? "#5eead4" : T.teal,
                              fontSize: 20,
                            }}
                          />
                        }
                        title="Status History"
                        count={(selectedOrder.tracking || []).length}
                        mb={1.5}
                        action={renderHistoryToggle()}
                      />
                      {renderTracking()}
                    </CardContent>
                  </Card>
                </TabPanel>
              )}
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
          ) : (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                py: 10,
              }}
            >
              <Typography color="text.secondary">No order selected</Typography>
            </Box>
          )}
        </DialogContent>

        <OrderModalActions
          handleCloseModal={handleCloseModal}
          handleEdit={handleEdit}
          handleGeneratePDF={handleGeneratePDF}
          isGeneratingPDF={isGeneratingPDF}
          isReadOnlyRole={isReadOnlyRole}
          selectedOrder={selectedOrder}
        />
      </Dialog>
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
    </>
  );
};

export default OrderModalView;
