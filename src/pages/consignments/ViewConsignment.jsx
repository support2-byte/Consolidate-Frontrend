import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  useContext,
} from "react";
import {
  Box,
  Typography,
  Button,
  FormControl,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  Divider,
  Slide,
  Fade,
  Alert,
  TableContainer,
  Chip,
  Stack,
  CircularProgress,
  AlertTitle,
  Tabs,
  Tab,
  Collapse,
} from "@mui/material";
import { toast } from "react-toastify";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import InfoIcon from "@mui/icons-material/Info";
import dayjs from "dayjs";
import { useTheme } from "@mui/material/styles";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useParams } from "react-router-dom";
import DescriptionIcon from "@mui/icons-material/Description";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import VisibilityIcon from "@mui/icons-material/Visibility";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { api } from "../../libs/client";
import { useLocation } from "react-router-dom";
import jsPDF from "jspdf";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { applyPlugin } from "jspdf-autotable";
import { useAuth } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { getStatusColors } from "../../utils/statusColorsTheme";
import {
  CustomSelect,
  CustomTextField,
  LoadingBtn,
  ConsignmentMetaRow,
  EformDateField,
  PaymentTermsField,
  ShipmentSearchBox,
  OrderRowWithShipments,
  ShipmentRowCells,
  FinanceHeader,
  FinanceViewToggle,
  DocumentCards,
  ConsignmentDialogs,
} from "../../components/consignments/ConsignmentShared.parts";
import {
  overdueNote,
  makeSectionTitle,
  tabLabel,
  makeFinanceCards,
} from "../../components/consignments/ConsignmentShared.render";
import {
  FIN,
  buildDocHtml,
  consOf,
  docBalanceAed,
  docPaidAed,
  docStatusColor,
  docTotalAed,
  fileDisplayName,
  fmtAed,
  fmtMoney,
  groupLabel,
  groupStatus,
  htmlToPdfBlob,
  pickDate,
  saveBlob,
  statusLabel,
  sumBy,
  makeHandleStatusChange,
  makeLookupMissingIds,
  validationSchema,
  handleNumberFocus,
  makeHandleBankChange,
  teal,
  orange,
  span,
  gridSx,
  outlineBtn,
  headCellSx,
  orderHeaders,
  makeDocuments,
  makeBillingTotals,
  makeOpenDocPdf,
  makeBuildHblOrders,
  makeBuildHblDoc,
  makeHblOutput,
  makeMblOutput,
} from "../../utils/consignments/ConsignmentShared.helpers";
import {
  makeGenerateConsignmentNotePDFWithCanvas,
  makeGenerateManifestPDFWithCanvas,
  makeGenerateContainersAndOrdersPDFWithCanvas,
} from "../../generators/consignmentPdfGenerators";
import {
  useEditPrefillLookup,
  useCalculatedTotals,
  useSyncMissingOptions,
  useFlatShipments,
  useOrderRows,
  useHblOrderOptions,
} from "../../hooks/useConsignmentShared";

applyPlugin(jsPDF);

const ViewConsignmentPage = ({ consignmentId: propConsignmentId }) => {
  const context = useAuth();
  const canViewJobDetails = context.isSuperAdmin() || context.isAdmin();
  const canViewFinance = canViewJobDetails || context.isAccounts();
  const canViewFinanceTotals = canViewJobDetails;
  const canPrintDocs = !context.isAccounts();
  const theme = useTheme();
  const [tab, setTab] = useState("details");
  const [shipmentSearch, setShipmentSearch] = useState("");
  const [shipmentStatus, setShipmentStatus] = useState("");
  const [expandedOrders, setExpandedOrders] = useState(new Set());
  const [previewDoc, setPreviewDoc] = useState(null);
  const [billingRows, setBillingRows] = useState([]);
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingSyncing, setBillingSyncing] = useState(false);
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [financeView, setFinanceView] = useState("invoices");
  const [expandedForms, setExpandedForms] = useState({});

  const [attachments, setAttachments] = useState([]);
  const [hblModalOpen, setHblModalOpen] = useState(false);
  const [docPreview, setDocPreview] = useState(null);
  const [docDownloading, setDocDownloading] = useState(false);
  const [hblOrderId, setHblOrderId] = useState("");
  const [hblItemId, setHblItemId] = useState("all");
  const [hblCompanyId, setHblCompanyId] = useState("");
  const [mblModalOpen, setMblModalOpen] = useState(false);
  const [mblCompanyId, setMblCompanyId] = useState("");
  const [mblVariant, setMblVariant] = useState("original");
  const [hblCustomText, setHblCustomText] = useState("");
  const [mblCustomText, setMblCustomText] = useState("");

  const runAction = async (key, fn) => {
    if (busyAction) return;
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  };

  const toggleOrder = (orderId) =>
    setExpandedOrders((prev) => {
      const next = new Set(prev);
      next.has(orderId) ? next.delete(orderId) : next.add(orderId);
      return next;
    });

  const logPrint = (documentType) => {
    if (!effectiveConsignmentId) return;
    api
      .post(`/api/consignments/${effectiveConsignmentId}/manifest-prints`, {
        document_type: documentType,
      })
      .catch(() => {});
  };

  const docModeRef = useRef("preview");

  const downloadDoc = async (doc) => {
    if (!doc || docDownloading) return;
    setDocDownloading(true);
    try {
      const blob = doc.blob || (await htmlToPdfBlob(doc));
      saveBlob(blob, doc.title);
      logPrint(doc.logType);
    } catch (err) {
      console.error("Document download failed:", err);
      toast.error(`Failed to download ${doc.heading || "document"}.`);
    } finally {
      setDocDownloading(false);
    }
  };

  const closeDoc = () =>
    setDocPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });

  const deliverDoc = async (doc, mode) => {
    if (mode === "download") return downloadDoc(doc);
    try {
      const blob = await htmlToPdfBlob(doc);
      setDocPreview({ ...doc, blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      console.error("Document preview failed:", err);
      toast.error(`Failed to preview ${doc.heading || "document"}.`);
    }
  };

  const showDoc = (html, opts = {}) =>
    deliverDoc(
      {
        html: buildDocHtml(html, opts),
        title: opts.title || "Document",
        heading: opts.heading || "Document",
        logType: opts.logType || opts.heading || "Document",
        marginMm: parseFloat(opts.pageMargin ?? "10mm") || 0,
        perChild: !!opts.perChild,
      },
      docModeRef.current,
    );

  const currentDate = dayjs();
  const { places, statuses, companies } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [saving] = useState(false);
  const { consignmentId: urlConsignmentId } = useParams();
  const location = useLocation();

  const effectiveConsignmentId =
    urlConsignmentId || location.state?.consignmentId || propConsignmentId;
  const [mode] = useState("edit");

  const [auditView, setAuditView] = useState("edits");
  const [printLogs, setPrintLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const fetchAudit = useCallback(async () => {
    if (!effectiveConsignmentId) return;
    setAuditLoading(true);
    try {
      const { data } = await api.get(
        `/api/consignments/${effectiveConsignmentId}/manifest-prints`,
      );
      setPrintLogs(data?.data || []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load manifest prints.",
      );
    } finally {
      setAuditLoading(false);
    }
  }, [effectiveConsignmentId]);

  useEffect(() => {
    if (tab === "audit" && canViewJobDetails) fetchAudit();
  }, [tab, canViewJobDetails, fetchAudit]);

  const [initialValues, setInitialValues] = useState(null);
  const [values, setValues] = useState({
    id: "",
    consignment_number: "",
    status: "Draft",
    remarks: "",
    shipper: "",
    shipperName: "",
    shipperAddress: "",
    consignee: "",
    consigneeName: "",
    consigneeAddress: "",
    origin: "",
    originName: "",
    destination: "",
    destinationName: "",
    eform: "",
    eform_date: currentDate,
    bank: "",
    bankName: "",
    paymentType: "",
    voyage: "",
    consignment_value: 0,
    currency_code: "",
    eta: currentDate,
    vessel: "",
    shippingLine: "",
    delivered: 0,
    pending: 0,
    seal_no: "",
    netWeight: 0,
    gross_weight: 0,
    containers: [],
    orders: [],
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [eta, setEta] = useState(null);
  const [etaSuggestion, setEtaSuggestion] = useState(null);
  const [etaLoading, setEtaLoading] = useState(false);
  const [statusOffsets, setStatusOffsets] = useState({});

  const [options, setOptions] = useState({
    third_parties: [],
    banks: [],
    shipperOptions: [],
    consigneeOptions: [],
    originOptions: [],
    destinationOptions: [],
    bankOptions: [],
    paymentTypeOptions: [],
    vesselOptions: [],
    shippingLineOptions: [],
    currencyOptions: [],
    statusOptions: [],
    containerStatusOptions: [],
  });

  const [selectedOrders, setSelectedOrders] = useState([]);
  const [orders, setOrders] = useState([]);
  const [, setOrdersLoading] = useState(false);
  const [addedContainerIds, setAddedContainerIds] = useState([]);
  const [, setOrderTotal] = useState(0);

  const getPlaceName = (placeId) => {
    if (!placeId) return "-";
    const place = options.destinationOptions.find(
      (p) => p.value === placeId.toString(),
    );
    return place ? place.label : placeId.toString();
  };

  const handleStatusChange = makeHandleStatusChange({
    setValues,
    statusOffsets,
    setEtaLoading,
    statuses,
    setEtaSuggestion,
    eta,
    setEta,
  });

  useEffect(() => {
    if (!places || places.length === 0) return;
    const mapOptions = (items) =>
      items.map((item) => ({
        value: item.id?.toString() || "",
        label: item.name || "",
      }));
    const byStatus = (key) =>
      (statuses || [])
        .filter((s) => s[key])
        .sort((a, b) => a.sorting_number - b.sorting_number)
        .map((s) => ({ value: s[key], label: s[key] }));

    setOptions((prev) => ({
      ...prev,
      originOptions: mapOptions(
        places.filter((p) => p.is_destination === true || p.is_origin === true),
      ),
      destinationOptions: mapOptions(
        places.filter((p) => p.is_destination === true),
      ),
      statusOptions: byStatus("consignment_status"),
      containerStatusOptions: byStatus("container_status"),
    }));
    setStatusOffsets(
      (statuses || []).reduce((acc, row) => {
        if (row.order_status) acc[row.order_status] = row.days_offset;
        return acc;
      }, {}),
    );
  }, [places, statuses]);

  useEffect(() => {
    if (!effectiveConsignmentId) return;
    setLoading(true);
    loadConsignment(effectiveConsignmentId).finally(() => setLoading(false));
  }, [effectiveConsignmentId]);

  const loadConsignment = async (id) => {
    try {
      const res = await api.get(`/api/consignments/${id}?autoUpdate=false`);
      const { data } = res.data || {};
      const mappedData = {
        ...data,
        shipper: data?.shipper_id?.toString() || "",
        shipperName: data?.shipper || "",
        shipperAddress: data?.shipper_address || "",
        consignee: data?.consignee_id?.toString() || "",
        consigneeName: data?.consignee || "",
        consigneeAddress: data?.consignee_address || "",
        origin: data?.origin_id?.toString() || "",
        originName: data?.origin || "",
        destination: data?.destination_id?.toString() || "",
        destinationName: data?.destination || "",
        bank: data?.bank_id?.toString() || "",
        bankName: data?.bank || "",
        paymentType: data?.payment_type?.toString() || "",
        status: data?.status || "",
        vessel: data?.vessel ? data.vessel.toString() : "",
        shippingLine: data?.shipping_line_name || "",
        netWeight: data?.net_weight || 0,
        gross_weight: data?.gross_weight || 0,
        consignment_value: data?.consignment_value || 0,
        currency_code: data?.currency_code || "",
        eform_date: data?.eform_date ? dayjs(data.eform_date) : "",
        eta: data?.eta ? dayjs(data.eta) : "",
        containers: (data?.containers || []).map((c) => ({
          location: c?.location || c?.container_location || "",
          containerNo: c?.containerNo || c?.container_number || "",
          size: c?.size || c?.container_size || "",
          ownership:
            c?.ownership === "soc"
              ? "Own"
              : c?.ownership === "coc"
                ? "Hired"
                : c?.ownership || "",
          containerType: c?.containerType || c?.container_type || "",
          status:
            c?.assignment_status || c?.status || c?.current_status || "Pending",
          id: c?.id || c?.cid,
        })),
      };

      setValues(mappedData);
      const one = (value, label) =>
        value ? [{ value: String(value), label: label || String(value) }] : [];
      setOptions((prev) => ({
        ...prev,
        shipperOptions: one(mappedData.shipper, mappedData.shipperName),
        consigneeOptions: one(mappedData.consignee, mappedData.consigneeName),
        bankOptions: one(mappedData.bank, mappedData.bankName),
        vesselOptions: one(mappedData.vessel, data?.vessel_name),
        paymentTypeOptions: one(mappedData.paymentType, mappedData.paymentType),
        currencyOptions: one(
          mappedData.currency_code,
          mappedData.currency_code,
        ),
      }));
      setAttachments(data?.attachments || []);
      if (data?.orders && data.orders.length > 0) {
        setSelectedOrders(data.orders.map((o) => o.id));
      }
    } catch (err) {
      console.error("Error loading consignment:", err);
    }
  };

  const lookupMissingIds = makeLookupMissingIds({ values, options, setValues });

  useEditPrefillLookup({
    mode,
    effectiveConsignmentId,
    options,
    values,
    setValues,
    lookupMissingIds,
    setEta,
  });

  useEffect(() => {
    if (!loading && initialValues === null) {
      setInitialValues({ ...values });
    }
  }, [loading, values]);
  useMemo(() => {
    if (!initialValues) return false;
    const primitives = [
      "id",
      "consignment_number",
      "status",
      "remarks",
      "shipper",
      "shipperName",
      "shipperAddress",
      "consignee",
      "consigneeName",
      "consigneeAddress",
      "origin",
      "originName",
      "destination",
      "destinationName",
      "eform",
      "bank",
      "bankName",
      "paymentType",
      "voyage",
      "consignment_value",
      "currency_code",
      "delivered",
      "pending",
      "seal_no",
      "netWeight",
      "gross_weight",
    ];
    for (let key of primitives) {
      if (values[key] !== initialValues[key]) {
        return true;
      }
    }
    if (
      values.eform_date?.format("YYYY-MM-DD") !==
      initialValues.eform_date?.format("YYYY-MM-DD")
    ) {
      return true;
    }
    if (
      JSON.stringify(values.containers) !==
      JSON.stringify(initialValues.containers)
    ) {
      return true;
    }
    if (
      JSON.stringify(values.orders) !== JSON.stringify(initialValues.orders)
    ) {
      return true;
    }
    return false;
  }, [values, initialValues]);

  const isSelected = (id) => (selectedOrders || []).indexOf(id) !== -1;

  const includedOrders = useMemo(
    () =>
      (selectedOrders || [])
        .map((id) => (orders || []).find((o) => o.id === id))
        .filter(Boolean),
    [selectedOrders, orders],
  );

  useMemo(() => orders.flatMap((order) => order.receivers || []), [orders]);
  useEffect(() => {
    if (orders && orders.length > 0) {
      const allOrderIds = orders.map((order) => order.id);
      setSelectedOrders(allOrderIds);
    }
  }, [orders]);

  const calculatedTotals = useCalculatedTotals({ includedOrders, orders });

  useEffect(() => {
    setValues((prev) => ({
      ...prev,
      netWeight: calculatedTotals.netWeight,
      gross_weight: calculatedTotals.grossWeight,
      totalAssignedWeight: calculatedTotals.totalAssignedWeight,
    }));
  }, [calculatedTotals]);

  useEffect(() => {
    setValues((prev) => ({
      ...prev,
      orders: (selectedOrders || []).map((id) => ({ id })),
    }));
  }, [selectedOrders]);
  const numSelected = (orders || []).filter((o) => isSelected(o.id)).length;

  useSyncMissingOptions({
    options,
    values,
    setOptions,
    mode,
    effectiveConsignmentId,
  });

  const validateField = async (name, value) => {
    try {
      await validationSchema.fields[name]?.validate(value);
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    } catch (error) {
      setErrors((prev) => ({ ...prev, [name]: error.message }));
    }
  };

  useEffect(() => {
    const ids = (values.containers || [])
      .map((c) => c.id || c.cid)
      .filter((id) => id);
    setAddedContainerIds(ids);
  }, [values.containers]);

  useEffect(() => {
    if (values.containers && values.containers.length > 0) {
      setErrors((prev) => ({ ...prev, containers: undefined }));
    }
  }, [values.containers]);

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelecteds = (orders || []).map((n) => n.id);
      setSelectedOrders(newSelecteds);
      return;
    }
    setSelectedOrders([]);
  };

  const containerIdsKey = addedContainerIds.join(",");

  useEffect(() => {
    const itemUsesSelectedContainers = (shippingDetail, selectedCidsSet) => {
      if (!shippingDetail?.containerDetails?.length) return false;

      return shippingDetail.containerDetails.some((detail) => {
        const cid = detail?.container?.cid;
        return cid && selectedCidsSet.has(Number(cid));
      });
    };

    const filterContainerDetails = (containerDetails, selectedCidsSet) => {
      if (!Array.isArray(containerDetails)) return [];

      return containerDetails.filter((detail) => {
        const cid = detail?.container?.cid;
        if (!cid || !selectedCidsSet.has(Number(cid))) return false;
        if (mode === "edit" && effectiveConsignmentId) {
          return (
            detail.consignment_id == null ||
            Number(detail.consignment_id) === Number(effectiveConsignmentId)
          );
        }
        return true;
      });
    };

    const filterOrdersByContainers = (orders, selectedContainerIds) => {
      if (!Array.isArray(orders)) {
        console.warn(
          "filterOrdersByContainers: orders is not an array",
          orders,
        );
        return [];
      }

      if (!selectedContainerIds?.length) {
        return orders.map((order) => ({
          ...order,
          receivers: (order.receivers || []).map((receiver) => ({
            ...receiver,
            order,
          })),
        }));
      }

      const selectedCidsSet = new Set(
        selectedContainerIds
          .map((id) => parseInt(id, 10))
          .filter((id) => !isNaN(id)),
      );

      if (selectedCidsSet.size === 0) {
        return [];
      }
      return orders
        .map((order) => {
          const filteredReceivers = (order.receivers || [])
            .map((receiver) => {
              const filteredShippingDetails = (receiver.shippingdetails || [])
                .filter((detail) =>
                  itemUsesSelectedContainers(detail, selectedCidsSet),
                )
                .map((detail) => ({
                  ...detail,
                  containerDetails: filterContainerDetails(
                    detail.containerDetails,
                    selectedCidsSet,
                  ),
                }));

              if (filteredShippingDetails.length === 0) return null;

              return {
                ...receiver,
                shippingdetails: filteredShippingDetails,
                order,
              };
            })
            .filter(Boolean);
          if (filteredReceivers.length === 0) return null;

          return {
            ...order,
            receivers: filteredReceivers,
          };
        })
        .filter(Boolean);
    };

    const fetchOrders = async () => {
      if (!addedContainerIds?.length) {
        setOrders([]);
        setOrderTotal(0);
        setOrdersLoading(false);
        return;
      }

      setOrdersLoading(true);
      try {
        const response = await api.get("/api/orders/consignmentsOrders", {
          params: {
            page: 1,
            limit: 1000,
            container_id: addedContainerIds.join(","),
            ...(mode === "edit" && effectiveConsignmentId
              ? { consignment_id: effectiveConsignmentId }
              : {
                  ...(values.origin && {
                    pol: values.origin,
                  }),
                  ...(values.destination && {
                    pod: values.destination,
                  }),
                }),
          },
        });

        const fetchedOrders = response.data?.data || [];

        const filteredOrders = filterOrdersByContainers(
          fetchedOrders,
          addedContainerIds,
        );

        setOrders(filteredOrders);
        setOrderTotal(filteredOrders.length);

        if (filteredOrders.length > 0) {
          handleSelectAllClick({ target: { checked: true } });
        }
      } catch (err) {
        console.error("Error fetching orders:", err);
        toast.error("Failed to fetch orders. Please try again.");
        setOrders([]);
        setOrderTotal(0);
      } finally {
        setOrdersLoading(false);
      }
    };

    fetchOrders();
  }, [containerIdsKey]);

  const flatShipments = useFlatShipments({ orders, getPlaceName });

  const shipmentStatusOptions = useMemo(
    () =>
      [
        ...new Set(flatShipments.map((s) => s.receiverStatus).filter(Boolean)),
      ].sort(),
    [flatShipments],
  );

  const filteredShipments = useMemo(() => {
    const q = shipmentSearch.trim().toLowerCase();
    return flatShipments.filter((s) => {
      if (shipmentStatus && s.receiverStatus !== shipmentStatus) return false;
      if (!q) return true;
      return [s.itemRef, s.bookingRef, s.formNo].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      );
    });
  }, [flatShipments, shipmentSearch, shipmentStatus]);

  const orderRows = useOrderRows({ filteredShipments });

  const hasDeliveredShipment = useMemo(() => {
    return orders.some((order) =>
      (order.receivers || []).some((receiver) =>
        (receiver.shippingdetails || []).some(
          (detail) => detail.status === "Shipment Delivered",
        ),
      ),
    );
  }, [orders]);

  const hblOrderOptions = useHblOrderOptions({ orders });

  const hblItemOptions = useMemo(() => {
    const order = orders.find((o) => o.id === hblOrderId);
    if (!order) return [];
    const seen = new Set();
    return (order.receivers || [])
      .flatMap((r) => r.shippingdetails || [])
      .filter((d) => !seen.has(d.id) && seen.add(d.id))
      .map((d) => ({
        value: d.id,
        label: d.subcategory
          ? `${d.category || "Unknown"} - ${d.subcategory}`
          : d.category || "Unknown",
      }));
  }, [orders, hblOrderId]);

  const fetchBilling = useCallback(
    async (sync = false) => {
      if (!canViewFinance || mode !== "edit" || !effectiveConsignmentId) return;
      const base = `/api/zoho-invoice/consignment/${effectiveConsignmentId}/billing`;
      try {
        if (sync) setBillingSyncing(true);
        else setBillingLoading(true);
        const { data } = sync
          ? await api.post(`${base}/sync`)
          : await api.get(base);
        setBillingRows(data?.rows || []);
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Failed to load billing data.",
        );
      } finally {
        setBillingLoading(false);
        setBillingSyncing(false);
      }
    },
    [canViewFinance, mode, effectiveConsignmentId],
  );

  useEffect(() => {
    if (tab === "billing" && canViewFinance) fetchBilling();
  }, [tab, canViewFinance, fetchBilling]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (touched[name]) validateField(name, value);
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: parseFloat(value) || 0 }));
    if (touched[name]) validateField(name, parseFloat(value) || 0);
  };
  const handleDateChange = (e) => {
    const { name, value: newValue } = e.target;
    setValues((prev) => ({ ...prev, [name]: newValue }));
    if (touched[name]) validateField(name, newValue);
  };
  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, value);
  };
  const handleDateBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, values[name]);
  };
  const handleSelectBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    validateField(name, values[name]);
  };
  const handleBankChange = makeHandleBankChange({
    handleChange,
    options,
    setValues,
  });

  useEffect(() => {
    if (orders && orders.length > 0) {
      const allOrderIds = orders.map((order) => order.id);
      setSelectedOrders(allOrderIds);
    }
  }, []);

  Object.values(errors).some(Boolean);
  if (loading || !places || places.length === 0) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100%",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const generateConsignmentNotePDFWithCanvas =
    makeGenerateConsignmentNotePDFWithCanvas({
      includedOrders,
      options,
      showDoc,
    });

  const generateManifestPDFWithCanvas = makeGenerateManifestPDFWithCanvas({
    includedOrders,
    options,
    showDoc,
  });

  const generateContainersAndOrdersPDFWithCanvas =
    makeGenerateContainersAndOrdersPDFWithCanvas({
      includedOrders,
      options,
      showDoc,
    });
  const isDark = theme.palette.mode === "dark";
  const tealText = isDark ? "#4db6ac" : teal;
  const lockRef = (el) => {
    if (el) el.setAttribute("inert", "");
  };

  const sectionTitle = makeSectionTitle({ tealText });
  const itemHeaders = [
    "Item Ref No",
    "Product",
    "Receiver",
    "Container",
    "Assign Weight & Items",
    "Status",
  ];

  const documents = makeDocuments({
    setHblOrderId,
    setHblItemId,
    setHblCompanyId,
    setHblCustomText,
    setHblModalOpen,
    setMblCompanyId,
    setMblVariant,
    setMblCustomText,
    setMblModalOpen,
    docModeRef,
    generateManifestPDFWithCanvas,
    values,
    orders,
    includedOrders,
    generateContainersAndOrdersPDFWithCanvas,
  });

  const billingTotals = makeBillingTotals({ billingRows });
  const netProfit = billingTotals.revenue - billingTotals.cost;
  const netMargin =
    billingTotals.revenue > 0
      ? (netProfit / billingTotals.revenue) * 100
      : null;

  const allInvoices = billingRows.flatMap((r) =>
    (r.invoices || []).map((d) => ({
      ...d,
      formNumber: d.formNumber || r.formNo,
    })),
  );

  const allBills = billingRows.flatMap((r) =>
    (r.vendorBills || []).map((d) => ({
      ...d,
      formNumber: d.formNumber || r.formNo,
    })),
  );

  const lastSync = (() => {
    let best = null;
    [...allInvoices, ...allBills].forEach((d) => {
      if (!d.synced_at) return;
      const t = new Date(d.synced_at).getTime();
      if (Number.isFinite(t) && (!best || t > best.at.getTime())) {
        best = { at: new Date(t), by: d.synced_by };
      }
    });
    return best;
  })();

  const financeTable = (docs, partyLabel, partyKey, kind) => {
    const groups = Object.values(
      docs.reduce((m, d) => {
        const k = d.formNumber || values.consignment_number || "N/A";
        (m[k] ||= { key: k, docs: [] }).docs.push(d);
        return m;
      }, {}),
    );
    const live = docs.filter((d) => d.status !== "void");
    const grandTotal = sumBy(live, docTotalAed);
    const grandBalance = sumBy(live, docBalanceAed);
    const grandPaid = sumBy(live, docPaidAed);
    const headCell = { bgcolor: FIN.teal, color: "#fff", fontWeight: "bold" };

    const rfdByForm = Object.fromEntries(
      orders.map((o) => [String(o.rgl_booking_number), o.rfd_date]),
    );
    const rfdOf = (key) => rfdByForm[String(key)] || null;
    const rfdTxt = (key) =>
      rfdOf(key) ? dayjs(rfdOf(key)).format("MMM DD, YYYY") : "-";

    return (
      <TableContainer
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Table size="small" sx={{ minWidth: 1100 }}>
          <TableHead>
            <TableRow>
              {[
                `Form No / ${kind} No`,
                partyLabel,
                "Date",
                "Due Date",
                "RFD Date",
                "Status",
              ].map((h) => (
                <TableCell key={h} sx={headCell}>
                  {h}
                </TableCell>
              ))}
              <TableCell align="right" sx={headCell}>
                Total (FCA)
              </TableCell>
              <TableCell align="right" sx={headCell}>
                Paid
              </TableCell>
              <TableCell align="right" sx={headCell}>
                Balance
              </TableCell>
              <TableCell align="right" sx={headCell}>
                Total
              </TableCell>
              <TableCell align="center" sx={headCell}>
                Preview
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {groups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No {kind.toLowerCase()}s found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              <>
                {groups.map((g) => {
                  const k = `f-${kind}-${g.key}`;
                  const open = expandedForms[k] ?? false;
                  const gl = g.docs.filter((d) => d.status !== "void");
                  const st = groupStatus(gl);
                  const currencies = [...new Set(gl.map((d) => d.currency))];
                  const fcaTxt =
                    currencies.length === 1 && currencies[0] !== "AED"
                      ? fmtMoney(
                          sumBy(gl, (d) => d.total),
                          currencies[0],
                        )
                      : "-";
                  return [
                    <TableRow
                      key={k}
                      hover
                      onClick={() =>
                        setExpandedForms((p) => ({ ...p, [k]: !open }))
                      }
                      sx={{ cursor: "pointer", bgcolor: FIN.grey100 }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: FIN.tealDark }}>
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <ExpandMoreIcon
                            fontSize="small"
                            sx={{
                              color: "var(--rg-tealText)",
                              transition: "transform 0.2s",
                              transform: open
                                ? "rotate(0deg)"
                                : "rotate(-90deg)",
                            }}
                          />
                          {groupLabel(g, g.key)}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={`${g.docs.length} ${kind.toLowerCase()}${g.docs.length > 1 ? "s" : ""}`}
                          sx={{
                            bgcolor: FIN.tealMid,
                            color: FIN.tealDark,
                            fontWeight: 700,
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!open
                          ? pickDate(
                              gl.map((d) => d.date),
                              "max",
                            )
                          : ""}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!open
                          ? pickDate(
                              gl.map((d) => d.dueDate),
                              "min",
                            )
                          : ""}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!open ? rfdTxt(g.key) : ""}
                      </TableCell>
                      <TableCell>
                        {!open && (
                          <Chip
                            label={st.label}
                            size="small"
                            variant="outlined"
                            color={st.color}
                          />
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {!open ? fcaTxt : ""}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmtMoney(sumBy(gl, docPaidAed), "AED")}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmtMoney(sumBy(gl, docBalanceAed), "AED")}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {fmtMoney(sumBy(gl, docTotalAed), "AED")}
                      </TableCell>
                      <TableCell />
                    </TableRow>,
                    ...(open
                      ? g.docs.map((d) => (
                          <TableRow hover key={d.id}>
                            <TableCell sx={{ pl: 7, fontWeight: 600 }}>
                              {d.number}
                              {d.orderMismatch && consOf(d) && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: "block",
                                    color: "text.secondary",
                                    fontWeight: 400,
                                  }}
                                >
                                  Matched by consignment {consOf(d)}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>{d[partyKey]}</TableCell>
                            <TableCell>
                              {d.date
                                ? dayjs(d.date).format("MMM DD, YYYY")
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {d.dueDate
                                ? dayjs(d.dueDate).format("MMM DD, YYYY")
                                : "-"}
                            </TableCell>
                            <TableCell>
                              {rfdTxt(g.key)}
                              {overdueNote(d, kind, rfdOf(g.key))}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={statusLabel(d, rfdOf(g.key))}
                                size="small"
                                variant="outlined"
                                color={docStatusColor(d.status)}
                              />
                            </TableCell>
                            <TableCell align="right">
                              {d.currency === "AED"
                                ? "-"
                                : fmtMoney(d.total, d.currency)}
                            </TableCell>
                            <TableCell align="right">
                              {d.totalAed == null || d.balanceAed == null
                                ? "-"
                                : fmtAed(d.totalAed - d.balanceAed)}
                            </TableCell>
                            <TableCell align="right">
                              {fmtAed(d.balanceAed)}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {fmtAed(d.totalAed)}
                            </TableCell>
                            <TableCell align="center">
                              <IconButton
                                size="small"
                                disabled={pdfLoadingId === d.id}
                                onClick={() => openDocPdf(kind, d)}
                              >
                                {pdfLoadingId === d.id ? (
                                  <CircularProgress size={18} />
                                ) : (
                                  <VisibilityIcon fontSize="small" />
                                )}
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))
                      : []),
                  ];
                })}
                {canViewFinanceTotals && (
                  <TableRow sx={{ bgcolor: FIN.tealLight }}>
                    <TableCell
                      colSpan={6}
                      align="right"
                      sx={{ fontWeight: 700, color: FIN.tealDark }}
                    >
                      Grand Total
                    </TableCell>
                    <TableCell />
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: FIN.tealDark }}
                    >
                      {fmtMoney(grandPaid, "AED")}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: FIN.tealDark }}
                    >
                      {fmtMoney(grandBalance, "AED")}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: FIN.tealDark }}
                    >
                      {fmtMoney(grandTotal, "AED")}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                )}
              </>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const openDocPdf = makeOpenDocPdf({ setPdfLoadingId, setPreviewDoc });

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const financeCards = makeFinanceCards({
    allInvoices,
    allBills,
    netMargin,
    billingTotals,
    netProfit,
  });

  const getPortNameByName = (name) => {
    if (!name) return "N/A";
    const p = (places || []).find(
      (x) =>
        (x.name || "").trim().toLowerCase() ===
        String(name).trim().toLowerCase(),
    );
    return (p?.port || "").trim() || name;
  };

  const buildHblOrders = makeBuildHblOrders({ options, values, orders });

  const buildHblDoc = makeBuildHblDoc({
    companies,
    hblCompanyId,
    buildHblOrders,
    hblOrderId,
    hblItemId,
    values,
    getPortNameByName,
    hblCustomText,
  });

  const hblOutput = makeHblOutput({
    runAction,
    buildHblDoc,
    deliverDoc,
    setHblModalOpen,
  });

  const mblOutput = makeMblOutput({
    runAction,
    companies,
    mblCompanyId,
    effectiveConsignmentId,
    docModeRef,
    showDoc,
    mblVariant,
    mblCustomText,
    getPortNameByName,
    values,
    setMblModalOpen,
  });

  const statusColors = getStatusColors(values.status);

  const editLogs = [
    values.updated_at && {
      key: "updated",
      label: "Last Updated",
      by: values.updated_by,
      at: values.updated_at,
    },
    values.created_at && {
      key: "created",
      label: "Created",
      by: values.created_by,
      at: values.created_at,
    },
  ].filter(Boolean);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ bgcolor: "background.default", pb: 4, minHeight: "100%" }}>
        <Slide in timeout={1000}>
          <Box sx={{ mx: "auto", p: 2 }}>
            <form onSubmit={(e) => e.preventDefault()}>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 1.5,
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1.5,
                }}
              >
                <Box>
                  <Typography
                    variant="h4"
                    sx={{ color: tealText, fontWeight: "bold", fontSize: 24 }}
                  >
                    View Consignment Details
                  </Typography>
                  <ConsignmentMetaRow
                    statusColors={statusColors}
                    values={values}
                  />
                </Box>
                {canPrintDocs && (
                  <LoadingBtn
                    variant="outlined"
                    startIcon={<DescriptionIcon />}
                    loading={busyAction === "note-pdf"}
                    onClick={() =>
                      runAction("note-pdf", async () => {
                        docModeRef.current = "preview";
                        await generateConsignmentNotePDFWithCanvas(
                          values,
                          includedOrders,
                        );
                      })
                    }
                    disabled={
                      saving || !!busyAction || !values.consignment_number
                    }
                    sx={outlineBtn}
                  >
                    Consignment Note PDF
                  </LoadingBtn>
                )}
              </Box>

              <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                TabIndicatorProps={{ sx: { display: "none" } }}
                sx={{
                  bgcolor: teal,
                  borderRadius: "10px 10px 0 0",
                  px: 0.75,
                  pt: 0.75,
                  minHeight: 0,
                  "& .MuiTabs-scrollButtons": { color: "#cfe6e6" },
                  "& .MuiTab-root": {
                    color: "#cfe6e6",
                    textTransform: "none",
                    fontWeight: 500,
                    fontSize: 14,
                    minHeight: 44,
                    borderRadius: "8px 8px 0 0",
                    "&:hover": { bgcolor: "rgba(255,255,255,.1)" },
                  },
                  "& .MuiTab-root.Mui-selected": {
                    bgcolor: "background.paper",
                    color: tealText,
                    fontWeight: 600,
                  },
                }}
              >
                <Tab value="details" label={tabLabel("📦 Details")} />
                <Tab
                  value="containers"
                  label={tabLabel(
                    "🚛 Containers",
                    (values.containers || []).length,
                  )}
                />
                <Tab
                  value="shipments"
                  label={tabLabel(
                    "🛒 Shipments",
                    new Set(flatShipments.map((s) => s.shippingDetailId)).size,
                  )}
                />
                {canViewFinance && (
                  <Tab value="billing" label={tabLabel("💰 Finance")} />
                )}
                {canPrintDocs && (
                  <Tab
                    value="documents"
                    label={tabLabel("📄 Documents", documents.length)}
                  />
                )}
                <Tab
                  value="attachments"
                  label={tabLabel("📎 Attachments", attachments.length)}
                />
                {canViewJobDetails && (
                  <Tab value="audit" label={tabLabel("🕵️ Audit")} />
                )}
              </Tabs>

              <Box
                sx={{
                  bgcolor: "background.paper",
                  border: 1,
                  borderTop: 0,
                  borderColor: "divider",
                  borderRadius: "0 0 10px 10px",
                  p: { xs: 1.75, sm: 2.5 },
                }}
              >
                {tab === "details" && (
                  <Box>
                    <Box sx={gridSx}>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="consignment_number"
                          value={values.consignment_number}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Consignment #"
                          startAdornment={
                            <DescriptionIcon sx={{ mr: 1, color: orange }} />
                          }
                          readOnly={mode === "edit"}
                          required
                          error={
                            touched.consignment_number &&
                            Boolean(errors.consignment_number)
                          }
                          helperText={
                            touched.consignment_number &&
                            errors.consignment_number
                              ? errors.consignment_number
                              : "Enter unique consignment number"
                          }
                          copyable
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="eform"
                          value={values.eform}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Eform #"
                          inputProps={{
                            pattern: "^[A-Z]{3}-\\d{6}$",
                            placeholder: "ABC-123456",
                          }}
                          required
                          error={touched.eform && Boolean(errors.eform)}
                          helperText={
                            touched.eform && errors.eform ? errors.eform : ""
                          }
                          tooltip="Format: ABC-123456"
                        />
                      </Box>
                      <Box sx={span(3)} ref={lockRef}>
                        <EformDateField
                          errors={errors}
                          handleDateBlur={handleDateBlur}
                          handleDateChange={handleDateChange}
                          touched={touched}
                          values={values}
                        />
                      </Box>
                      {mode === "edit" && (
                        <Box sx={span(3)} ref={lockRef}>
                          <DatePicker
                            label="ETA"
                            value={eta ? dayjs(eta) : dayjs(etaSuggestion)}
                            onChange={(value) => {
                              if (value && value?.isValid()) {
                                const formatted = value.format("YYYY-MM-DD");
                                setEta(formatted);
                                setValues((prev) => ({
                                  ...prev,
                                  eta: formatted,
                                }));
                              } else {
                                setEta(null);
                              }
                            }}
                            inputFormat="YYYY-MM-DD"
                            readOnly={true}
                            slotProps={{
                              textField: {
                                fullWidth: true,
                                helperText: etaLoading
                                  ? "Calculating ETA..."
                                  : etaSuggestion && eta !== etaSuggestion
                                    ? `Suggested: ${dayjs(etaSuggestion).isValid() ? dayjs(etaSuggestion).format("MMM DD, YYYY") : "Invalid date"} based on status (edited)`
                                    : etaSuggestion
                                      ? `Suggested: ${dayjs(etaSuggestion).isValid() ? dayjs(etaSuggestion).format("MMM DD, YYYY") : "Invalid date"} based on status`
                                      : "Set ETA based on status",
                              },
                            }}
                            disabled={["Delivered", "Cancelled"].includes(
                              values.status,
                            )}
                            name="eta"
                          />
                        </Box>
                      )}

                      <Box
                        sx={{ ...span(6), display: "flex", gap: 1 }}
                        ref={lockRef}
                      >
                        <CustomSelect
                          name="status"
                          value={values.status}
                          onChange={handleStatusChange}
                          label="Status"
                          options={(mode === "add"
                            ? [{ value: "Draft", label: "Draft" }]
                            : values.status &&
                                !(options.statusOptions || []).some(
                                  (o) => o.value === values.status,
                                )
                              ? [
                                  {
                                    value: values.status,
                                    label: values.status,
                                  },
                                  ...(options.statusOptions || []),
                                ]
                              : options.statusOptions || []
                          ).map((opt) =>
                            opt.value === "Delivered"
                              ? {
                                  ...opt,
                                  disabled: hasDeliveredShipment,
                                  label: "Delivered",
                                }
                              : opt,
                          )}
                          disabled={mode === "add"}
                          error={touched.status && Boolean(errors.status)}
                          helperText={
                            touched.status && errors.status ? errors.status : ""
                          }
                          loading={etaLoading}
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="remarks"
                          value={values.remarks}
                          onChange={handleChange}
                          label="Remarks"
                          multiline
                          startAdornment={
                            <AttachFileIcon sx={{ mr: 1, color: orange }} />
                          }
                        />
                      </Box>

                      {sectionTitle("Parties")}
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="shipperName"
                          value={values.shipperName || ""}
                          label="Shipper"
                          copyable
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="consigneeName"
                          value={values.consigneeName || ""}
                          label="Consignee"
                          copyable
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="shipperAddress"
                          value={values.shipperAddress}
                          label="Shipper Address"
                          multiline
                          rows={3}
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="consigneeAddress"
                          value={values.consigneeAddress}
                          label="Consignee Address"
                          multiline
                          rows={3}
                        />
                      </Box>

                      {sectionTitle("Route & Vessel")}
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="originName"
                          value={values.originName || ""}
                          label="Origin"
                          copyable
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomTextField
                          name="destinationName"
                          value={values.destinationName || ""}
                          label="Destination"
                          copyable
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="shippingLine"
                          value={values.shippingLine || ""}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Shipping Line"
                          type="text"
                          placeholder="e.g., Maersk, MSC, COSCO"
                          copyable
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="vesselName"
                          value={
                            options.vesselOptions?.find(
                              (v) => v.value === String(values.vessel),
                            )?.label || ""
                          }
                          label="Vessel"
                          copyable
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="voyage"
                          value={values.voyage}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Voyage"
                          startAdornment={
                            <DirectionsBoatIcon sx={{ mr: 1, color: orange }} />
                          }
                          required
                          error={touched.voyage && Boolean(errors.voyage)}
                          helperText={
                            touched.voyage && errors.voyage ? errors.voyage : ""
                          }
                          tooltip="Enter voyage number (min 3 chars)"
                          readOnly
                          copyable
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="seal_no"
                          value={values.seal_no}
                          onChange={handleChange}
                          label="Seal No"
                          startAdornment={
                            <LocalPrintshopIcon sx={{ mr: 1, color: orange }} />
                          }
                          readOnly
                          copyable
                        />
                      </Box>

                      {sectionTitle("Payment & Weight")}
                      <Box sx={span(3)} ref={lockRef}>
                        <PaymentTermsField
                          errors={errors}
                          options={options}
                          setTouched={setTouched}
                          setValues={setValues}
                          touched={touched}
                          validateField={validateField}
                          values={values}
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="consignment_value"
                          value={values.consignment_value}
                          onChange={handleNumberChange}
                          onBlur={handleBlur}
                          onFocus={handleNumberFocus}
                          label="Consignment Value"
                          type="number"
                          required
                          endAdornment={
                            <FormControl size="small" sx={{ minWidth: 60 }}>
                              <Select
                                name="currency_code"
                                value={
                                  (options.currencyOptions || []).length > 0 &&
                                  (options.currencyOptions || []).some(
                                    (opt) => opt.value === values.currency_code,
                                  )
                                    ? values.currency_code
                                    : ""
                                }
                                onChange={handleChange}
                                readOnly
                              >
                                {(options.currencyOptions || [])?.length > 0 ? (
                                  (options.currencyOptions || []).map((opt) => (
                                    <MenuItem key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </MenuItem>
                                  ))
                                ) : (
                                  <MenuItem value="">Select Currency</MenuItem>
                                )}
                              </Select>
                            </FormControl>
                          }
                          error={
                            touched.consignment_value &&
                            Boolean(errors.consignment_value)
                          }
                          readOnly
                          copyable
                          helperText={
                            touched.consignment_value &&
                            errors.consignment_value
                              ? errors.consignment_value
                              : ""
                          }
                        />
                      </Box>
                      <Box sx={span(3)} ref={lockRef}>
                        <CustomSelect
                          name="bank"
                          value={values.bank}
                          onChange={handleBankChange}
                          onBlur={() => handleSelectBlur("bank")}
                          label="Bank"
                          options={options.bankOptions || []}
                          required
                          error={touched.bank && Boolean(errors.bank)}
                          helperText={
                            touched.bank && errors.bank ? errors.bank : ""
                          }
                          tooltip="Select associated bank"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <CustomTextField
                          name="netWeight"
                          value={values.netWeight || 0}
                          label="Net Weight"
                          type="number"
                          required
                          readOnly
                          endAdornment={
                            <Typography variant="body2" color="text.secondary">
                              KGS
                            </Typography>
                          }
                          helperText="Auto-calculated from selected orders"
                        />
                      </Box>
                    </Box>
                    {selectedOrders.length > 0 && (
                      <Alert
                        severity="info"
                        icon={<InfoIcon />}
                        sx={{ mt: 2, borderLeft: `4px solid ${orange}` }}
                      >
                        <AlertTitle>Weight Summary</AlertTitle>
                        Based on <strong>{selectedOrders.length}</strong>{" "}
                        selected order(s):{" "}
                        <strong>{calculatedTotals.netWeight} KGS</strong> net
                      </Alert>
                    )}
                  </Box>
                )}

                {tab === "containers" && (
                  <>
                    <TableContainer
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 2,
                      }}
                    >
                      <Table
                        sx={{ minWidth: 760 }}
                        aria-label="Containers table"
                      >
                        <TableHead>
                          <TableRow>
                            {[
                              "Container No.",
                              "Location",
                              "Size",
                              "Type",
                              "Ownership",
                              "Status",
                            ].map((h) => (
                              <TableCell key={h} sx={headCellSx}>
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {(values.containers || []).length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                align="center"
                                sx={{ py: 4 }}
                              >
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  No containers added.
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ) : (
                            (values.containers || []).map(
                              (container, index) => (
                                <Fade
                                  in
                                  key={`${container.containerNo || "new"}-${index}`}
                                  timeout={300 * index}
                                >
                                  <TableRow hover>
                                    <TableCell>
                                      {container.containerNo}
                                    </TableCell>
                                    <TableCell>{container.location}</TableCell>
                                    <TableCell>{container.size}</TableCell>
                                    <TableCell>
                                      {container.containerType}
                                    </TableCell>
                                    <TableCell>{container.ownership}</TableCell>
                                    <TableCell>
                                      {container.status || "Available"}
                                    </TableCell>
                                  </TableRow>
                                </Fade>
                              ),
                            )
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </>
                )}

                {tab === "shipments" && (
                  <>
                    <Box
                      sx={{
                        display: "flex",
                        gap: 2,
                        mb: 2,
                        flexDirection: { xs: "column", sm: "row" },
                      }}
                    >
                      <ShipmentSearchBox
                        filteredShipments={filteredShipments}
                        orderRows={orderRows}
                        setShipmentSearch={setShipmentSearch}
                        setShipmentStatus={setShipmentStatus}
                        shipmentSearch={shipmentSearch}
                        shipmentStatus={shipmentStatus}
                        shipmentStatusOptions={shipmentStatusOptions}
                      />
                    </Box>
                    <TableContainer
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 2,
                        maxHeight: 580,
                      }}
                    >
                      <Table
                        stickyHeader
                        sx={{ minWidth: 760 }}
                        aria-label="shipments-by-order-table"
                      >
                        <TableHead>
                          <TableRow>
                            {orderHeaders.map((h, i) => (
                              <TableCell key={i} sx={headCellSx}>
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {orderRows.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={orderHeaders.length}
                                align="center"
                                sx={{ py: 6 }}
                              >
                                <Typography
                                  variant="body1"
                                  color="text.secondary"
                                >
                                  {flatShipments.length === 0
                                    ? "No shipments with container assignments found"
                                    : "No orders match your search or filter"}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ) : (
                            orderRows.map((row) => {
                              const open =
                                expandedOrders.has(row.orderId) ||
                                !!shipmentSearch.trim();
                              return (
                                <React.Fragment key={row.orderId}>
                                  <OrderRowWithShipments
                                    open={open}
                                    row={row}
                                    toggleOrder={toggleOrder}
                                  />
                                  <TableRow>
                                    <TableCell
                                      colSpan={orderHeaders.length}
                                      sx={{
                                        p: 0,
                                        borderBottom: open ? undefined : 0,
                                      }}
                                    >
                                      <Collapse
                                        in={open}
                                        timeout="auto"
                                        unmountOnExit
                                      >
                                        <Box
                                          sx={{
                                            p: 1.5,
                                            bgcolor: "action.hover",
                                          }}
                                        >
                                          <Box sx={{ width: "100%", overflowX: "auto" }}>
                                          <Table size="small">
                                            <TableHead>
                                              <TableRow>
                                                {itemHeaders.map((h) => (
                                                  <TableCell
                                                    key={h}
                                                    sx={headCellSx}
                                                  >
                                                    {h}
                                                  </TableCell>
                                                ))}
                                              </TableRow>
                                            </TableHead>
                                            <TableBody>
                                              {row.shipments.map((shipment) => (
                                                <TableRow
                                                  key={`${shipment.shippingDetailId}-${shipment.containerCid}`}
                                                >
                                                  <ShipmentRowCells
                                                    shipment={shipment}
                                                  />
                                                </TableRow>
                                              ))}
                                            </TableBody>
                                          </Table>
                                          </Box>
                                        </Box>
                                      </Collapse>
                                    </TableCell>
                                  </TableRow>
                                </React.Fragment>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </>
                )}
                {tab === "billing" && canViewFinance && (
                  <>
                    {mode !== "edit" ? (
                      <Typography color="text.secondary">
                        Save the consignment first to see its Finance and
                        invoices.
                      </Typography>
                    ) : (
                      <Stack spacing={3}>
                        <FinanceHeader
                          billingLoading={billingLoading}
                          billingSyncing={billingSyncing}
                          fetchBilling={fetchBilling}
                          lastSync={lastSync}
                          tealText={tealText}
                        />

                        {billingRows.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            {billingLoading || billingSyncing
                              ? "Loading billing data..."
                              : "No invoices or bills found for this consignment. Click Sync Zoho to fetch them."}
                          </Typography>
                        ) : (
                          <>
                            {billingTotals.missing > 0 ? (
                              <Alert severity="warning">
                                {billingTotals.missing} order(s) have documents
                                without an exchange rate. Click "Sync Zoho" to
                                load it.
                              </Alert>
                            ) : canViewFinanceTotals ? (
                              financeCards()
                            ) : null}

                            {canViewFinanceTotals && <Divider />}

                            <Box
                              sx={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 1,
                              }}
                            >
                              <FinanceViewToggle
                                allBills={allBills}
                                allInvoices={allInvoices}
                                financeView={financeView}
                                setFinanceView={setFinanceView}
                              />
                            </Box>

                            {financeView === "invoices"
                              ? financeTable(
                                  allInvoices,
                                  "Customer",
                                  "customer",
                                  "Invoice",
                                )
                              : financeTable(
                                  allBills,
                                  "Vendor",
                                  "vendor",
                                  "Bill",
                                )}
                          </>
                        )}
                      </Stack>
                    )}
                  </>
                )}
                {tab === "audit" && canViewJobDetails && (
                  <>
                    <Tabs
                      value={auditView}
                      onChange={(_, v) => setAuditView(v)}
                      sx={{ mb: 2, borderBottom: 1, borderColor: "divider" }}
                    >
                      <Tab
                        value="edits"
                        label={`Who Edited (${editLogs.length})`}
                      />
                      <Tab
                        value="prints"
                        label={`Who Printed Manifest (${printLogs.length})`}
                      />
                    </Tabs>
                    <TableContainer
                      sx={{
                        border: 1,
                        borderColor: "divider",
                        borderRadius: 2,
                        maxHeight: 520,
                      }}
                    >
                      <Table stickyHeader size="small">
                        <TableHead>
                          <TableRow>
                            {(auditView === "edits"
                              ? ["#", "Edited By", "Action", "Date & Time"]
                              : ["#", "Printed By", "Document", "Date & Time"]
                            ).map((h) => (
                              <TableCell key={h} sx={headCellSx}>
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {auditLoading ? (
                            <TableRow>
                              <TableCell
                                colSpan={4}
                                align="center"
                                sx={{ py: 4 }}
                              >
                                <CircularProgress size={24} />
                              </TableCell>
                            </TableRow>
                          ) : (auditView === "edits" ? editLogs : printLogs)
                              .length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={4}
                                align="center"
                                sx={{ py: 4 }}
                              >
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  {auditView === "edits"
                                    ? "No edits recorded"
                                    : "No manifest prints recorded"}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ) : auditView === "edits" ? (
                            editLogs.map((r, i) => (
                              <TableRow hover key={r.key}>
                                <TableCell>{i + 1}</TableCell>
                                <TableCell>{r.by || "-"}</TableCell>
                                <TableCell>{r.label}</TableCell>
                                <TableCell>
                                  {dayjs(r.at).format("DD MMM YYYY, hh:mm A")}
                                </TableCell>
                              </TableRow>
                            ))
                          ) : (
                            printLogs.map((r, i) => (
                              <TableRow hover key={r.id}>
                                <TableCell>{i + 1}</TableCell>
                                <TableCell>{r.user_email}</TableCell>
                                <TableCell>{r.document_type}</TableCell>
                                <TableCell>
                                  {dayjs(r.printed_at).format(
                                    "DD MMM YYYY, hh:mm A",
                                  )}
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </>
                )}
                {tab === "documents" && canPrintDocs && (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fill, minmax(240px, 1fr))",
                      gap: 2,
                    }}
                  >
                    <DocumentCards
                      busyAction={busyAction}
                      documents={documents}
                      runAction={runAction}
                      saving={saving}
                      values={values}
                    />
                  </Box>
                )}
                {tab === "attachments" && (
                  <TableContainer
                    sx={{
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 2,
                    }}
                  >
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          {[
                            "File",
                            "Uploaded By",
                            "Uploaded At",
                            "Actions",
                          ].map((h) => (
                            <TableCell key={h} sx={headCellSx}>
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {attachments.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={4}
                              align="center"
                              sx={{ py: 4 }}
                            >
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                No attachments uploaded yet.
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          attachments.map((a) => (
                            <TableRow hover key={a.id}>
                              <TableCell>
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                  }}
                                >
                                  <InsertDriveFileOutlinedIcon
                                    fontSize="small"
                                    sx={{ color: orange }}
                                  />
                                  {fileDisplayName(a)}
                                </Box>
                              </TableCell>
                              <TableCell>{a.created_by}</TableCell>
                              <TableCell>
                                {dayjs(a.created_at).format(
                                  "MMM DD, YYYY HH:mm",
                                )}
                              </TableCell>
                              <TableCell>
                                <Button
                                  size="small"
                                  startIcon={<OpenInNewIcon />}
                                  onClick={() =>
                                    window.open(a.view_url, "_blank")
                                  }
                                >
                                  View
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>
              <ConsignmentDialogs
                busyAction={busyAction}
                closeDoc={closeDoc}
                closePreview={closePreview}
                companies={companies}
                docDownloading={docDownloading}
                docPreview={docPreview}
                downloadDoc={downloadDoc}
                hblCompanyId={hblCompanyId}
                hblCustomText={hblCustomText}
                hblItemId={hblItemId}
                hblItemOptions={hblItemOptions}
                hblModalOpen={hblModalOpen}
                hblOrderId={hblOrderId}
                hblOrderOptions={hblOrderOptions}
                hblOutput={hblOutput}
                mblCompanyId={mblCompanyId}
                mblCustomText={mblCustomText}
                mblModalOpen={mblModalOpen}
                mblOutput={mblOutput}
                mblVariant={mblVariant}
                previewDoc={previewDoc}
                setHblCompanyId={setHblCompanyId}
                setHblCustomText={setHblCustomText}
                setHblItemId={setHblItemId}
                setHblModalOpen={setHblModalOpen}
                setHblOrderId={setHblOrderId}
                setMblCompanyId={setMblCompanyId}
                setMblCustomText={setMblCustomText}
                setMblModalOpen={setMblModalOpen}
                setMblVariant={setMblVariant}
              />
            </form>
          </Box>
        </Slide>
      </Box>
    </LocalizationProvider>
  );
};

export default ViewConsignmentPage;
