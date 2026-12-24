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
  TextField,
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
  Dialog,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  TableContainer,
  Chip,
  Stack,
  CircularProgress,
  AlertTitle,
  Tabs,
  Tab,
  Collapse,
  Autocomplete,
  createFilterOptions,
} from "@mui/material";
import { toast } from "react-toastify";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import InfoIcon from "@mui/icons-material/Info";
import dayjs from "dayjs";
import { useTheme } from "@mui/material/styles";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useParams } from "react-router-dom";
import AddIcon from "@mui/icons-material/Add";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import DeleteIconMui from "@mui/icons-material/Delete";
import DescriptionIcon from "@mui/icons-material/Description";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import DirectionsBoatIcon from "@mui/icons-material/DirectionsBoat";
import LocalPrintshopIcon from "@mui/icons-material/LocalPrintshop";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { api } from "../../libs/client";
import { useNavigate } from "react-router-dom";
import ContainerModule from "../../components/containers/Containers";
import { useLocation } from "react-router-dom";
import jsPDF from "jspdf";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { applyPlugin } from "jspdf-autotable";
import { useAuth } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { getStatusColors } from "../../utils/statusColorsTheme";
import {
  isLockedStatus,
  consignmentLockedMessage,
  buildStatusRankMap,
  isBackwardStatus,
  etaWindow,
  isEtaInWindow,
} from "../../constants/lockedStatuses";
import {
  ALLOWED_MIME,
  FIN,
  MAX_FILES,
  MAX_FILE_SIZE,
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
  editValidationSchema,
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
  useEditPrefillLookup,
  useCalculatedTotals,
  useSyncMissingOptions,
  useFlatShipments,
  useOrderRows,
  useHblOrderOptions,
} from "../../hooks/useConsignmentShared";

applyPlugin(jsPDF);

const vesselFilter = createFilterOptions();

const ConsignmentPage = ({ consignmentId: propConsignmentId }) => {
  const context = useAuth();
  const canViewJobDetails = context.isSuperAdmin() || context.isAdmin();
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
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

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

  const user_id = context.user.id;
  const currentDate = dayjs();
  const {
    places,
    statuses,
    companies,
    thirdParties,
    banks,
    paymentTypes,
    vessels,
    shippingLines,
    currencies,
    ensure,
  } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [canEdit, setCanEdit] = useState(true);
  const { consignmentId: urlConsignmentId } = useParams();
  const location = useLocation();

  const [removedPairs, setRemovedPairs] = useState(new Set());
  const [removedContainerIds, setRemovedContainerIds] = useState(new Set());

  const effectiveConsignmentId =
    urlConsignmentId || location.state?.consignmentId || propConsignmentId;
  const [mode] = useState(effectiveConsignmentId ? "edit" : "add");
  const [savedStatus, setSavedStatus] = useState("");
  const statusLocked = mode === "edit" && isLockedStatus(savedStatus);
  const [savedEta, setSavedEta] = useState("");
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
    vesselName: "",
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

  const [containerModalOpen, setContainerModalOpen] = useState(false);
  const [selectedContainers, setSelectedContainers] = useState([]);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [containers, setContainers] = useState([]);
  const [loadedOrders, setOrders] = useState([]);
  const orders = useMemo(() => {
    if (removedPairs.size === 0) return loadedOrders;
    return loadedOrders
      .map((order) => ({
        ...order,
        receivers: (order.receivers || [])
          .map((receiver) => ({
            ...receiver,
            shippingdetails: (receiver.shippingdetails || [])
              .map((detail) => ({
                ...detail,
                containerDetails: (detail.containerDetails || []).filter(
                  (cd) =>
                    !removedPairs.has(`${detail.id}-${cd.container?.cid}`),
                ),
              }))
              .filter((detail) => detail.containerDetails.length > 0),
          }))
          .filter((receiver) => receiver.shippingdetails.length > 0),
      }))
      .filter((order) => order.receivers.length > 0);
  }, [loadedOrders, removedPairs]);
  const [containersLoading, setContainersLoading] = useState(false);
  const [, setOrdersLoading] = useState(false);
  const [addedContainerIds, setAddedContainerIds] = useState([]);
  const [, setOrderTotal] = useState(0);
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
    ensure(["banks", "paymentTypes", "vessels", "shippingLines", "currencies"]);
  }, [ensure]);

  useEffect(() => {
    if (!places || places.length === 0) return;
    const mapOptions = (items, valueKey = "id", labelKey = "name") =>
      (items || []).map((item) => ({
        value: (item[valueKey] || item.value)?.toString() || "",
        label: item[labelKey] || item.label || item[valueKey] || "",
      }));

    const paymentEnumMap = {
      "AP (Advance Payment)": "Prepaid",
      "DP (Docs against Payment)": "Collect",
      "DA (30 Days Payment)": "Collect",
      "DA (60 Days Payment)": "Collect",
      "DA (90 Days Payment)": "Collect",
      "DA (120 Days Payment)": "Collect",
      "DA (180 Days Payment)": "Collect",
    };
    const byStatus = (key) =>
      (statuses || [])
        .filter((s) => s[key])
        .sort((a, b) => a.sorting_number - b.sorting_number)
        .map((s) => ({ value: s[key], label: s[key] }));
    const partyOptions = (type) =>
      thirdParties
        .filter((tp) => tp.type === type)
        .map((tp) => ({ value: tp.id.toString(), label: tp.company_name }));

    setOptions({
      third_parties: thirdParties,
      banks,
      shipperOptions: partyOptions("shipper"),
      consigneeOptions: partyOptions("consignee"),
      originOptions: mapOptions(
        places.filter((p) => p.is_destination === true || p.is_origin === true),
      ),
      destinationOptions: mapOptions(
        places.filter((p) => p.is_destination === true),
      ),
      bankOptions: mapOptions(banks),
      paymentTypeOptions: paymentTypes.map((pt) => ({
        value: paymentEnumMap[pt.name] || "Collect",
        label: pt.name,
        id: pt.id,
      })),
      vesselOptions: mapOptions(vessels).sort((a, b) =>
        a.label.localeCompare(b.label, undefined, {
          sensitivity: "base",
          numeric: true,
        }),
      ),
      shippingLineOptions: mapOptions(shippingLines),
      currencyOptions: mapOptions(currencies, "code", "name"),
      statusOptions: byStatus("consignment_status"),
      containerStatusOptions: byStatus("container_status"),
    });
    setStatusOffsets(
      (statuses || []).reduce((acc, row) => {
        if (row.order_status) acc[row.order_status] = row.days_offset;
        return acc;
      }, {}),
    );
  }, [
    places,
    statuses,
    thirdParties,
    banks,
    paymentTypes,
    vessels,
    shippingLines,
    currencies,
  ]);

  const defaultsApplied = useRef(false);
  useEffect(() => {
    if (mode !== "add") return;
    setLoading(false);
    if (defaultsApplied.current) return;
    if (!banks.length || !vessels.length || !currencies.length) return;
    if (Object.keys(statusOffsets).length === 0) return;
    defaultsApplied.current = true;
    setValues((prev) => ({
      ...prev,
      status: "Draft",
      paymentType: paymentTypes[0]?.value || "",
      currency_code:
        currencies.find((o) => o.value === "GBP")?.value ||
        currencies[0]?.value ||
        "",
      bank: banks[0]?.id?.toString() || "",
      vessel: vessels[0]?.id?.toString() || "",
    }));
    handleStatusChange("Draft");
  }, [mode, banks, vessels, currencies, paymentTypes, statusOffsets]);

  useEffect(() => {
    if (mode !== "edit" || !effectiveConsignmentId) return;
    setLoading(true);
    loadConsignment(effectiveConsignmentId).finally(() => setLoading(false));
  }, [mode, effectiveConsignmentId]);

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

      setCanEdit(data?.can_edit !== false);
      setSavedStatus(data?.status || "");
      setSavedEta(data?.eta ? dayjs(data.eta).format("YYYY-MM-DD") : "");
      setValues(mappedData);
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
  const isDirty = useMemo(() => {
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
      "vesselName",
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

  const resetForm = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        "Unsaved changes will be lost. Continue?",
      );
      if (!confirmed) return;
    }
    setValues({
      id: "",
      status: "",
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
      vessel: "",
      vesselName: "",
      shippingLine: "",
      delivered: 0,
      pending: 0,
      seal_no: "",
      netWeight: 0,
      gross_weight: 0,
      containers: [
        {
          containerNo: "",
          location: "",
          size: "",
          containerType: "",
          ownership: "",
          status: "Pending",
          id: "",
        },
      ],
      orders: [],
    });
    setErrors({});
    setTouched({});
    setSelectedOrders([]);
    setRemovedPairs(new Set());
    setRemovedContainerIds(new Set());
    setInitialValues(null);
  };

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

  const fetchContainers = useCallback(async () => {
    setContainersLoading(true);
    try {
      const res = await api.get("/api/containers");
      setContainers(res.data?.data || []);
    } catch (err) {
      console.error("Error fetching containers:", err);
    } finally {
      setContainersLoading(false);
    }
  }, []);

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
  const routePol = mode === "add" ? values.origin : "";
  const routePod = mode === "add" ? values.destination : "";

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
  }, [containerIdsKey, routePol, routePod]);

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

  const statusRankMap = useMemo(() => buildStatusRankMap(statuses), [statuses]);
  const etaLimits = etaWindow(savedEta);
  const etaPending = values.status !== savedStatus;
  const currentEtaStr = values.eta
    ? dayjs(values.eta).format("YYYY-MM-DD")
    : "";
  const etaChanged = !!currentEtaStr && currentEtaStr !== savedEta;
  const etaOutOfRange =
    mode === "edit" &&
    !etaPending &&
    etaChanged &&
    !isEtaInWindow(savedEta, currentEtaStr);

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
      if (!canViewJobDetails || mode !== "edit" || !effectiveConsignmentId)
        return;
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
    [canViewJobDetails, mode, effectiveConsignmentId],
  );

  useEffect(() => {
    if (tab === "billing" && canViewJobDetails) fetchBilling();
  }, [tab, canViewJobDetails, fetchBilling]);

  const postFiles = (consignmentId, files) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    return api.post(`/api/consignments/${consignmentId}/attachments`, fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const handleFilesSelected = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    const valid = [];
    picked.forEach((f) => {
      if (!ALLOWED_MIME.includes(f.type)) {
        toast.error(`${f.name}: invalid type (images, PDF, Word, Excel only)`);
      } else if (f.size > MAX_FILE_SIZE) {
        toast.error(`${f.name}: larger than 5 MB`);
      } else {
        valid.push(f);
      }
    });
    setPendingFiles((prev) => {
      const merged = [...prev, ...valid];
      if (merged.length > MAX_FILES) {
        toast.warning(`Maximum ${MAX_FILES} files per upload.`);
        return merged.slice(0, MAX_FILES);
      }
      return merged;
    });
  };

  const removePendingFile = (index) =>
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));

  const uploadPendingFiles = async () => {
    if (!effectiveConsignmentId || pendingFiles.length === 0) return;
    try {
      setUploading(true);
      const res = await postFiles(effectiveConsignmentId, pendingFiles);
      setAttachments((prev) => [...(res.data?.data || []), ...prev]);
      toast.success("Files uploaded successfully!");
      setPendingFiles([]);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to upload files.");
    } finally {
      setUploading(false);
    }
  };

  const deleteAttachment = async (att) => {
    if (!window.confirm(`Delete "${fileDisplayName(att)}"?`)) return;
    try {
      await api.delete(
        `/api/consignments/${effectiveConsignmentId}/attachments/${att.id}`,
      );
      setAttachments((prev) => prev.filter((a) => a.id !== att.id));
      toast.success("Attachment deleted.");
    } catch {
      toast.error("Failed to delete attachment.");
    }
  };

  const handleRemoveShipment = (shipment) => {
    setRemovedPairs((prev) =>
      new Set(prev).add(
        `${shipment.shippingDetailId}-${shipment.containerCid}`,
      ),
    );
  };

  const handleContainerToggle = (containerId) => () => {
    const currentIndex = (selectedContainers || []).indexOf(containerId);
    const newSelected = [...(selectedContainers || [])];
    if (currentIndex === -1) {
      newSelected.push(containerId);
    } else {
      newSelected.splice(currentIndex, 1);
    }
    setSelectedContainers(newSelected);
  };

  const addSelectedContainers = () => {
    const selectedData = (selectedContainers || [])
      .map((id) => (containers || []).find((c) => c.cid === id))
      .filter(Boolean);

    if (selectedData.length === 0) {
      toast.warning("No containers selected.");
      return;
    }
    const newContainers = selectedData.map((container) => ({
      containerNo: container.container_number || "",
      location: container.location || "",
      size: container.container_size || "",
      containerType: container.container_type || "",
      ownership:
        container.owner_type === "soc"
          ? "Own"
          : container.owner_type === "coc"
            ? "Hired"
            : container.owner_type,
      status: container.assignment_status,
      id: container.cid,
    }));

    setValues((prev) => ({
      ...prev,
      containers: [...(prev.containers || []), ...newContainers],
    }));

    setTouched((prev) => ({ ...prev, containers: true }));
    setErrors((prev) => ({ ...prev, containers: undefined }));

    setSelectedContainers([]);
    setContainerModalOpen(false);
    toast.success(`${newContainers.length} container(s) added successfully!`);
  };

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
  const handlePartyChange = (e) => {
    const { name, value } = e.target;
    handleChange(e);
    if (
      (name === "shipper" || name === "consignee") &&
      options.third_parties.length > 0
    ) {
      const selectedTp = options.third_parties.find(
        (tp) => tp.id.toString() === value,
      );
      if (selectedTp) {
        const nameField = name === "shipper" ? "shipperName" : "consigneeName";
        const addressField =
          name === "shipper" ? "shipperAddress" : "consigneeAddress";
        setValues((prev) => ({
          ...prev,
          [nameField]:
            selectedTp.name ||
            selectedTp.company_name ||
            selectedTp.title ||
            "",
          [addressField]: selectedTp.address || "",
        }));
      } else {
        const nameField = name === "shipper" ? "shipperName" : "consigneeName";
        const addressField =
          name === "shipper" ? "shipperAddress" : "consigneeAddress";
        setValues((prev) => ({
          ...prev,
          [nameField]: "",
          [addressField]: "",
        }));
      }
    } else if ((name === "shipper" || name === "consignee") && !value) {
      const nameField = name === "shipper" ? "shipperName" : "consigneeName";
      const addressField =
        name === "shipper" ? "shipperAddress" : "consigneeAddress";
      setValues((prev) => ({
        ...prev,
        [nameField]: "",
        [addressField]: "",
      }));
    }
  };
  const selectedVessel = (options.vesselOptions || []).find(
    (o) => o.value === String(values.vessel ?? ""),
  );

  const setVesselSelection = (vessel, vesselName) => {
    setValues((prev) => ({ ...prev, vessel, vesselName }));
    if (vessel || vesselName) {
      setErrors((prev) => ({ ...prev, vessel: undefined }));
    }
  };

  const handleVesselChange = (_, v) => {
    if (!v) return setVesselSelection("", "");
    if (typeof v === "string") return resolveVesselText(v);
    if (v.isNew) return setVesselSelection("", v.inputValue.trim());
    setVesselSelection(v.value, "");
  };

  const resolveVesselText = (text) => {
    const name = text.trim();
    if (!name) return setVesselSelection("", "");
    const match = (options.vesselOptions || []).find(
      (o) => o.label.trim().toLowerCase() === name.toLowerCase(),
    );
    if (match) setVesselSelection(match.value, "");
    else setVesselSelection("", name);
  };

  const handleVesselBlur = () => {
    setTouched((prev) => ({ ...prev, vessel: true }));
    setErrors((prev) => ({
      ...prev,
      vessel:
        values.vessel || values.vesselName?.trim()
          ? undefined
          : "Vessel is required",
    }));
  };

  const handleBankChange = makeHandleBankChange({
    handleChange,
    options,
    setValues,
  });

  const handleLocationChange = (e) => {
    const { name, value } = e.target;
    handleChange(e);

    let optionsKey = [];
    let nameField = "";

    if (name === "origin") {
      optionsKey = options.originOptions;
      nameField = "originName";
    } else if (name === "destination") {
      optionsKey = options.destinationOptions;
      nameField = "destinationName";
    }
    if (optionsKey.length > 0) {
      const selected = optionsKey.find((opt) => opt.value === value);
      setValues((prev) => ({
        ...prev,
        [nameField]: selected ? selected.label : "",
      }));
    } else {
      setValues((prev) => ({ ...prev, [nameField]: "" }));
    }
  };

  const removeContainer = (index) => {
    const removedId = values.containers[index]?.id;
    if (removedId) {
      setRemovedContainerIds((prev) => new Set(prev).add(removedId));
    }
    setValues((prev) => ({
      ...prev,
      containers: prev.containers.filter((_, i) => i !== index),
    }));
  };

  const advanceStatus = async () => {
    if (statusLocked) {
      toast.warning(consignmentLockedMessage(savedStatus));
      return;
    }
    try {
      const res = await api.put(
        `/api/consignments/${effectiveConsignmentId}/next`,
      );
      const { message } = res.data || {};
      await loadConsignment(effectiveConsignmentId);
      toast.success(message || "Status advanced successfully!");
    } catch (err) {
      console.error("Error advancing status:", err);
      const data = err.response?.data;
      if (data?.code) {
        toast.warning(data.message);
        await loadConsignment(effectiveConsignmentId);
      } else {
        toast.error(data?.message || "Failed to advance status.");
      }
    }
  };

  const updateStatusChange = async (
    consignmentId,
    selectedStatus,
    reason = "",
  ) => {
    if (statusLocked) {
      toast.warning(consignmentLockedMessage(savedStatus));
      return;
    }
    try {
      const statusRow = statuses.find(
        (s) => s.consignment_status === values.status,
      );

      const days_offset = statusRow?.days_offset || 0;

      const res = await api.put(
        `/api/consignments/${effectiveConsignmentId}/status`,
        {
          newStatus: values.status,
          reason,
          days_offset,
        },
      );

      const { message } = res.data || {};

      const newEta = dayjs().add(days_offset, "day");

      setValues((prev) => ({
        ...prev,
        eta: dayjs(newEta),
      }));

      setEta(newEta);
      setEtaSuggestion(newEta.format("YYYY-MM-DD"));
      setSavedStatus(values.status);
      setSavedEta(newEta.format("YYYY-MM-DD"));

      toast.success(message || "Status updated successfully!");
    } catch (err) {
      console.error("Error updating status:", err);

      const data = err.response?.data;
      if (data?.code) {
        toast.warning(data.message);
        await loadConsignment(effectiveConsignmentId);
      } else {
        toast.error(data?.message || "Failed to update status.");
      }
    }
  };

  useEffect(() => {
    if (orders && orders.length > 0) {
      const allOrderIds = orders.map((order) => order.id);
      setSelectedOrders(allOrderIds);
    }
  }, []);

  const updateEtaOnly = async () => {
    if (statusLocked) {
      toast.warning(consignmentLockedMessage(savedStatus));
      return;
    }
    if (!currentEtaStr) {
      toast.warning("Select an ETA first");
      return;
    }
    try {
      const res = await api.put(
        `/api/consignments/${effectiveConsignmentId}/eta`,
        { eta: currentEtaStr },
      );
      toast.success(res.data?.message || "ETA updated successfully!");
      await loadConsignment(effectiveConsignmentId);
    } catch (err) {
      console.error("Error updating ETA:", err);
      const data = err.response?.data;
      if (data?.code) {
        toast.warning(data.message);
        await loadConsignment(effectiveConsignmentId);
      } else {
        toast.error(data?.message || "Failed to update ETA.");
      }
    }
  };

  const validateAndPrepare = async () => {
    try {
      const isEdit = mode === "edit";
      await (isEdit ? editValidationSchema : validationSchema).validate(
        values,
        { abortEarly: false },
      );

      if (!isEdit && !flatShipments?.length) {
        toast.error(
          "No shipments/containers selected. Please select at least one container assignment.",
        );
        return null;
      }

      const uniqueContainers = Array.from(
        new Map(
          (values.containers || []).map((c) => [
            c.containerNo,
            { containerNo: c.containerNo, cid: c.id || c.cid || null },
          ]),
        ).values(),
      );

      if (!isEdit && uniqueContainers.length === 0) {
        toast.error("No valid containers found in selected shipments.");
        return null;
      }

      const selectedCidSet = new Set(
        (values.containers || [])
          .map((c) => c.id || c.cid)
          .filter(Boolean)
          .map((id) => parseInt(id, 10)),
      );

      const activeFlatShipments = flatShipments.filter((s) =>
        selectedCidSet.has(parseInt(s.containerCid, 10)),
      );

      if (!isEdit && !activeFlatShipments.length) {
        toast.error(
          "No shipments/containers selected. Please select at least one container assignment.",
        );
        return null;
      }

      const uniqueOrderIds = [
        ...new Set(activeFlatShipments.map((s) => s.orderId)),
      ];

      if (!isEdit && uniqueOrderIds.length === 0) {
        toast.error("No orders associated with selected shipments.");
        return null;
      }

      const assignments = activeFlatShipments.map((s) => ({
        orderId: s.orderId,
        receiverName: s.receivername || null,
        category: s.category || null,
        containerNo: s.containerNumber,
        containerCid: s.containerCid,
        shippingDetailId: s.shippingDetailId,
        assignedWeight: parseFloat(s.assignWeight || 0),
        assignedBoxes: parseInt(s.assignBoxes || 0) || null,
        remainingItems: parseInt(s.remainingItems || 0) || null,
      }));

      const submitData = {
        consignment_number: values.consignment_number?.trim() || null,
        consignment_value: parseFloat(values.consignment_value) || 0,
        net_weight: parseFloat(values.netWeight) || 0,
        gross_weight: parseFloat(values.gross_weight) || 0,
        payment_type: values.paymentType || null,
        status: values.status || "Draft",
        remarks: values.remarks || null,

        shipper_id: parseInt(values.shipper, 10) || null,
        shipper: values.shipperName?.trim() || "",
        shipper_address: values.shipperAddress || null,

        consignee_id: parseInt(values.consignee, 10) || null,
        consignee: values.consigneeName?.trim() || "",
        consignee_address: values.consigneeAddress || null,

        origin: values.originName || values.origin || null,
        destination: values.destinationName || values.destination || null,
        place_of_loading_id: parseInt(values.place_of_loading, 10) || null,
        place_of_loading: values.place_of_loading_name?.trim() || null,
        place_of_delivery_id: parseInt(values.place_of_delivery, 10) || null,
        place_of_delivery: values.place_of_delivery_name?.trim() || null,

        eform: values.eform?.trim() || null,
        eform_date: values.eform_date
          ? dayjs(values.eform_date).format("YYYY-MM-DD")
          : null,

        bank_id: parseInt(values.bank, 10) || null,
        bank: values.bankName?.trim() || "",

        currency_code: values.currency_code || "GBP",
        vessel: parseInt(values.vessel, 10) || null,
        vessel_name: values.vessel ? null : values.vesselName?.trim() || null,
        voyage: values.voyage?.trim() || null,
        shipping_line: values.shippingLine?.trim() || null,
        seal_no: values.seal_no?.trim() || null,

        eta: values.eta ? dayjs(values.eta).format("YYYY-MM-DD") : null,

        containers: uniqueContainers,
        orders: uniqueOrderIds,
        assignments: assignments,
        removed_containers: [...removedContainerIds],
        removed_assignments: [...removedPairs].map((key) => {
          const [shippingDetailId, containerCid] = key.split("-").map(Number);
          return { shippingDetailId, containerCid };
        }),
        total_assigned_weight: calculatedTotals.totalAssignedWeight || 0,

        user_id,
      };
      return submitData;
    } catch (err) {
      if (err.name === "ValidationError") {
        const fieldErrors = {};
        err.inner.forEach((e) => {
          fieldErrors[e.path] = e.message;
        });
        setErrors(fieldErrors);
        toast.error("Please fix the highlighted fields.");
      } else {
        console.error("Validation/Preparation failed:", err);
        toast.error("Error preparing consignment data. Please check inputs.");
      }

      return null;
    }
  };

  const navigate = useNavigate();

  const handleCreate = async (e) => {
    if (e) e.preventDefault();

    setSaving(true);

    const submitData = await validateAndPrepare();

    if (!submitData) {
      setSaving(false);
      return;
    }

    try {
      const res = await api.post("/api/consignments", submitData);

      const { data: responseData, message } = res.data || {};

      const zoho = res.data?.zoho;
      if (pendingFiles.length > 0 && responseData?.id) {
        try {
          await postFiles(responseData.id, pendingFiles);
        } catch {
          toast.warning(
            "Consignment saved, but file upload failed. Open it and upload again.",
          );
        }
      }
      if (zoho?.created?.length) {
        toast.success(`${zoho.created.length} invoice(s) uploaded to Zoho`);
      }
      if (zoho?.failed?.length) {
        toast.warning(
          `${zoho.failed.length} invoice(s) failed to upload to Zoho`,
        );
      }

      toast.success(message || "Consignment created successfully!");

      navigate("/consignments");
    } catch (err) {
      console.error("[handleCreate] Error:", err);

      if (err.name === "ValidationError") {
        const formattedErrors = {};
        err.inner.forEach((error) => {
          formattedErrors[error.path] = error.message;
        });
        setErrors(formattedErrors);
        toast.error("Please fix the validation errors");
      } else if (err.response) {
        const backendMsg =
          err.response.data?.message ||
          err.response.data?.error ||
          "Failed to create consignment";
        toast.error(backendMsg);
      } else {
        toast.error("An unexpected error occurred");
      }
    } finally {
      setSaving(false);
    }
  };
  const handleEditCon = async (e) => {
    if (e) e.preventDefault();
    if (!values.id) {
      toast.error("No consignment ID found for editing.");
      setSaving(false);
      return;
    }
    setSaving(true);
    const submitData = await validateAndPrepare();
    if (!submitData) {
      setSaving(false);
      return;
    }
    submitData.id = values.id;
    try {
      await api.put(`/api/consignments/${values.id}`, submitData);
      toast.success("Consignment updated successfully!");
      await loadConsignment(values.id);
      navigate(`/consignments`);
    } catch (err) {
      console.error("[handleEdit] Full error:", {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      if (err.response) {
        const { error: apiError, message: backendMessage } =
          err.response.data || {};
        let backendValidationErrors = {};
        setErrors((prev) => ({ ...prev, ...backendValidationErrors }));
        const backendMsg =
          apiError ||
          backendMessage ||
          err.message ||
          "Failed to update consignment";
        toast.error(backendMsg);
      } else {
        toast.error("An unexpected error occurred. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  Object.values(errors).some(Boolean);

  if (!loading && mode === "edit" && !canEdit) {
    return (
      <Box sx={{ p: 3, maxWidth: 560, mx: "auto", textAlign: "center" }}>
        <LockOutlinedIcon sx={{ fontSize: 56, color: "text.secondary" }} />
        <Typography variant="h6" sx={{ mt: 1, fontWeight: "bold" }}>
          Consignment locked
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 2 }}>
          {values.consignment_number ? `#${values.consignment_number} ` : ""}
          is In Transit or later, so it can only be edited by an admin or a user
          an admin has given access to. Ask an admin to grant you edit access
          from the Consignments list.
        </Typography>
        <Stack direction="row" spacing={1} justifyContent="center">
          <Button
            variant="outlined"
            onClick={() =>
              navigate(`/consignments/${effectiveConsignmentId}/view`)
            }
          >
            View consignment
          </Button>
          <Button variant="contained" onClick={() => navigate("/consignments")}>
            Back to list
          </Button>
        </Stack>
      </Box>
    );
  }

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
  const sectionTitle = makeSectionTitle({ tealText });

  const itemHeaders = [
    "Item Ref No",
    "Product",
    "Receiver",
    "Container",
    "Assign Weight & Items",
    "Status",
    "Actions",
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
                      <TableCell>{rfdTxt(g.key)}</TableCell>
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
                <TableRow sx={{ bgcolor: FIN.tealLight }}>
                  <TableCell
                    colSpan={6}
                    align="right"
                    sx={{ fontWeight: 700, color: FIN.tealDark }}
                  >
                    Grand Total (AED)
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

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ bgcolor: "background.default", pb: 4, minHeight: "100%" }}>
        <Slide in timeout={1000}>
          <Box sx={{ mx: "auto", p: 2 }}>
            <form onSubmit={mode === "edit" ? handleEditCon : handleCreate}>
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
                    {mode === "add" ? "Add" : "Edit"} Consignment Details
                  </Typography>
                  <ConsignmentMetaRow
                    statusColors={statusColors}
                    values={values}
                  />
                </Box>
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
                {canViewJobDetails && (
                  <Tab value="billing" label={tabLabel("💰 Finance")} />
                )}
                <Tab
                  value="documents"
                  label={tabLabel("📄 Documents", documents.length)}
                />
                <Tab
                  value="attachments"
                  label={tabLabel(
                    "📎 Attachments",
                    attachments.length + pendingFiles.length,
                  )}
                />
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
                  <>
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
                      <Box sx={span(3)}>
                        <EformDateField
                          errors={errors}
                          handleDateBlur={handleDateBlur}
                          handleDateChange={handleDateChange}
                          touched={touched}
                          values={values}
                        />
                      </Box>
                      {mode === "edit" && (
                        <Box sx={span(3)}>
                          <DatePicker
                            label="ETA"
                            value={values.eta ? dayjs(values.eta) : null}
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
                            slotProps={{
                              textField: {
                                fullWidth: true,
                                error: etaOutOfRange,
                                helperText: etaOutOfRange
                                  ? `Allowed: ${etaLimits.min} to ${etaLimits.max}`
                                  : etaLoading
                                    ? "Calculating ETA..."
                                    : etaSuggestion && eta !== etaSuggestion
                                      ? `Suggested: ${dayjs(etaSuggestion).isValid() ? dayjs(etaSuggestion).format("MMM DD, YYYY") : "Invalid date"} based on status (edited)`
                                      : etaSuggestion
                                        ? `Suggested: ${dayjs(etaSuggestion).isValid() ? dayjs(etaSuggestion).format("MMM DD, YYYY") : "Invalid date"} based on status`
                                        : "Set ETA based on status",
                              },
                            }}
                            disabled={
                              statusLocked ||
                              ["Delivered", "Cancelled"].includes(values.status)
                            }
                            {...(etaPending
                              ? {}
                              : {
                                  minDate: dayjs(etaLimits.min),
                                  maxDate: dayjs(etaLimits.max),
                                })}
                            name="eta"
                          />
                        </Box>
                      )}

                      {statusLocked && (
                        <Box sx={span(12)}>
                          <Alert severity="info" icon={<LockOutlinedIcon />}>
                            {consignmentLockedMessage(savedStatus)}
                          </Alert>
                        </Box>
                      )}
                      <Box sx={{ ...span(6), display: "flex", gap: 1 }}>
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
                          ).map((opt) => {
                            const backward =
                              mode === "edit" &&
                              isBackwardStatus(
                                statusRankMap,
                                savedStatus,
                                opt.value,
                              );
                            return opt.value === "Delivered"
                              ? {
                                  ...opt,
                                  disabled: hasDeliveredShipment || backward,
                                  label: "Delivered",
                                }
                              : { ...opt, disabled: backward };
                          })}
                          disabled={mode === "add" || statusLocked}
                          tooltip={
                            statusLocked
                              ? consignmentLockedMessage(savedStatus)
                              : ""
                          }
                          error={touched.status && Boolean(errors.status)}
                          helperText={
                            touched.status && errors.status ? errors.status : ""
                          }
                          loading={etaLoading}
                        />
                        {mode === "edit" && (
                          <>
                            <LoadingBtn
                              variant="outlined"
                              size="small"
                              loading={busyAction === "status-change"}
                              disabled={!!busyAction || statusLocked}
                              onClick={() =>
                                runAction("status-change", advanceStatus)
                              }
                              sx={{ ...outlineBtn, maxHeight: 56 }}
                            >
                              Change
                            </LoadingBtn>
                            <LoadingBtn
                              variant="outlined"
                              size="small"
                              loading={busyAction === "status-update"}
                              disabled={!!busyAction || statusLocked}
                              onClick={() =>
                                runAction("status-update", () =>
                                  updateStatusChange(),
                                )
                              }
                              sx={{ ...outlineBtn, maxHeight: 56 }}
                            >
                              Update
                            </LoadingBtn>
                            <LoadingBtn
                              variant="outlined"
                              size="small"
                              loading={busyAction === "eta-update"}
                              disabled={
                                !!busyAction ||
                                statusLocked ||
                                etaPending ||
                                !etaChanged ||
                                etaOutOfRange
                              }
                              onClick={() =>
                                runAction("eta-update", updateEtaOnly)
                              }
                              sx={{ ...outlineBtn, maxHeight: 56 }}
                            >
                              Update ETA
                            </LoadingBtn>
                          </>
                        )}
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
                        <CustomSelect
                          name="shipper"
                          value={values.shipper}
                          onChange={handlePartyChange}
                          onBlur={() => handleSelectBlur("shipper")}
                          label="Shipper"
                          options={options.shipperOptions || []}
                          required
                          error={touched.shipper && Boolean(errors.shipper)}
                          helperText={
                            touched.shipper && errors.shipper
                              ? errors.shipper
                              : ""
                          }
                          tooltip="Select shipper"
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomSelect
                          name="consignee"
                          value={values.consignee}
                          onChange={handlePartyChange}
                          onBlur={() => handleSelectBlur("consignee")}
                          label="Consignee"
                          options={options.consigneeOptions || []}
                          required
                          error={touched.consignee && Boolean(errors.consignee)}
                          helperText={
                            touched.consignee && errors.consignee
                              ? errors.consignee
                              : ""
                          }
                          tooltip="Select consignee"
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
                        <CustomSelect
                          name="origin"
                          value={values.origin}
                          onChange={handleLocationChange}
                          onBlur={() => handleSelectBlur("origin")}
                          label="Origin"
                          options={options.originOptions || []}
                          disabled={
                            !options.originOptions ||
                            options.originOptions.length === 0
                          }
                          required
                          error={touched.origin && Boolean(errors.origin)}
                          helperText={
                            touched.origin && errors.origin ? errors.origin : ""
                          }
                          tooltip="Select origin port"
                        />
                      </Box>
                      <Box sx={span(6)}>
                        <CustomSelect
                          name="destination"
                          value={values.destination}
                          onChange={handleLocationChange}
                          onBlur={() => handleSelectBlur("destination")}
                          label="Destination"
                          options={options.destinationOptions || []}
                          disabled={
                            !options.destinationOptions ||
                            options.destinationOptions.length === 0
                          }
                          required
                          error={
                            touched.destination && Boolean(errors.destination)
                          }
                          helperText={
                            touched.destination && errors.destination
                              ? errors.destination
                              : ""
                          }
                          tooltip="Select destination port"
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <Autocomplete
                          freeSolo
                          fullWidth
                          options={(options.shippingLineOptions || []).map(
                            (o) => o.label,
                          )}
                          value={values.shippingLine || ""}
                          onChange={(_, v) =>
                            handleChange({
                              target: { name: "shippingLine", value: v || "" },
                            })
                          }
                          onInputChange={(_, v, reason) => {
                            if (reason === "input") {
                              handleChange({
                                target: { name: "shippingLine", value: v },
                              });
                            }
                          }}
                          renderInput={(params) => (
                            <TextField {...params} label="Shipping Line" />
                          )}
                        />
                      </Box>
                      <Box sx={span(3)}>
                        <Autocomplete
                          freeSolo={mode === "add"}
                          fullWidth
                          selectOnFocus
                          clearOnBlur={false}
                          handleHomeEndKeys
                          options={options.vesselOptions || []}
                          value={
                            selectedVessel ||
                            (values.vesselName ? values.vesselName : null)
                          }
                          onChange={handleVesselChange}
                          onInputChange={(_, v, reason) => {
                            if (reason === "input" && mode === "add") {
                              resolveVesselText(v);
                            }
                          }}
                          onBlur={handleVesselBlur}
                          getOptionLabel={(o) =>
                            typeof o === "string" ? o : o.label
                          }
                          isOptionEqualToValue={(o, v) =>
                            o.value === (v.value ?? v)
                          }
                          filterOptions={(opts, params) => {
                            const filtered = vesselFilter(opts, params);
                            const name = params.inputValue.trim();
                            const exists = opts.some(
                              (o) =>
                                o.label.trim().toLowerCase() ===
                                name.toLowerCase(),
                            );
                            if (mode === "add" && name && !exists) {
                              filtered.push({
                                isNew: true,
                                inputValue: name,
                                label: `Add "${name}"`,
                              });
                            }
                            return filtered;
                          }}
                          renderOption={(props, o) => {
                            const { key, ...rest } = props;
                            return (
                              <li key={key} {...rest}>
                                {o.label}
                              </li>
                            );
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              label="Vessel*"
                              error={touched.vessel && Boolean(errors.vessel)}
                              helperText={
                                touched.vessel && errors.vessel
                                  ? errors.vessel
                                  : values.vesselName
                                    ? "New vessel, will be added on save"
                                    : ""
                              }
                            />
                          )}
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
                        />
                      </Box>

                      {sectionTitle("Payment & Weight")}
                      <Box sx={span(3)}>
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
                          helperText={
                            touched.consignment_value &&
                            errors.consignment_value
                              ? errors.consignment_value
                              : ""
                          }
                        />
                      </Box>
                      <Box sx={span(3)}>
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
                  </>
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
                              "Actions",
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
                                colSpan={7}
                                align="center"
                                sx={{ py: 4 }}
                              >
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  No containers added. Click "Select from List"
                                  to get started.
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
                                    <TableCell>
                                      <Button
                                        color="error"
                                        variant="contained"
                                        size="small"
                                        onClick={() => removeContainer(index)}
                                      >
                                        Remove
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                </Fade>
                              ),
                            )
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    <LoadingBtn
                      fullWidth
                      startIcon={<AddIcon />}
                      onClick={() => {
                        setContainerModalOpen(true);
                        fetchContainers();
                      }}
                      variant="contained"
                      loading={containersLoading}
                      sx={{
                        mt: 1.5,
                        backgroundColor: teal,
                        color: "white",
                        "&:hover": { backgroundColor: "#0a5553" },
                      }}
                    >
                      {containersLoading ? "Loading..." : "Select from List"}
                    </LoadingBtn>
                    {touched.containers && errors.containers && (
                      <Alert severity="error" sx={{ mt: 1 }}>
                        {errors.containers}
                      </Alert>
                    )}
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
                                          <Box
                                            sx={{
                                              width: "100%",
                                              overflowX: "auto",
                                            }}
                                          >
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
                                                {row.shipments.map(
                                                  (shipment) => (
                                                    <TableRow
                                                      key={`${shipment.shippingDetailId}-${shipment.containerCid}`}
                                                    >
                                                      <ShipmentRowCells
                                                        shipment={shipment}
                                                      />
                                                      <TableCell>
                                                        <Button
                                                          color="error"
                                                          variant="contained"
                                                          size="small"
                                                          onClick={() =>
                                                            handleRemoveShipment(
                                                              shipment,
                                                            )
                                                          }
                                                        >
                                                          Remove
                                                        </Button>
                                                      </TableCell>
                                                    </TableRow>
                                                  ),
                                                )}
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
                {tab === "billing" && canViewJobDetails && (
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
                            ) : (
                              financeCards()
                            )}

                            <Divider />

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
                {tab === "documents" && (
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
                  <Stack spacing={2}>
                    <Box
                      sx={{
                        border: 2,
                        borderStyle: "dashed",
                        borderColor: "divider",
                        borderRadius: 2,
                        p: 3,
                        textAlign: "center",
                      }}
                    >
                      <CloudUploadOutlinedIcon
                        sx={{ fontSize: 40, color: orange }}
                      />
                      <Typography sx={{ fontWeight: 600, mt: 0.5 }}>
                        Upload consignment documents
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 1.5 }}
                      >
                        Images, PDF, Word or Excel · max 5 MB each · up to 5
                        files at a time
                      </Typography>
                      <Button
                        component="label"
                        variant="outlined"
                        sx={outlineBtn}
                      >
                        Choose Files
                        <input
                          hidden
                          multiple
                          type="file"
                          accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx"
                          onChange={handleFilesSelected}
                        />
                      </Button>
                    </Box>

                    {pendingFiles.length > 0 && (
                      <Box>
                        <Typography sx={{ fontWeight: 600, mb: 1 }}>
                          Ready to upload ({pendingFiles.length})
                        </Typography>
                        <List dense disablePadding>
                          {pendingFiles.map((f, i) => (
                            <ListItem
                              key={`${f.name}-${i}`}
                              secondaryAction={
                                <IconButton
                                  size="small"
                                  onClick={() => removePendingFile(i)}
                                >
                                  <DeleteIconMui fontSize="small" />
                                </IconButton>
                              }
                            >
                              <ListItemIcon sx={{ minWidth: 36 }}>
                                <InsertDriveFileOutlinedIcon fontSize="small" />
                              </ListItemIcon>
                              <ListItemText
                                primary={f.name}
                                secondary={`${(f.size / 1024).toFixed(0)} KB`}
                              />
                            </ListItem>
                          ))}
                        </List>
                        {mode === "edit" ? (
                          <LoadingBtn
                            variant="contained"
                            loading={uploading}
                            onClick={uploadPendingFiles}
                            sx={{
                              mt: 1,
                              backgroundColor: teal,
                              "&:hover": { backgroundColor: "#0a5553" },
                            }}
                          >
                            Upload {pendingFiles.length} file(s)
                          </LoadingBtn>
                        ) : (
                          <Alert severity="info" sx={{ mt: 1 }}>
                            These files will be uploaded when you click "Add
                            Consignment".
                          </Alert>
                        )}
                      </Box>
                    )}

                    {mode === "edit" && (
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
                                      sx={{ mr: 1 }}
                                    >
                                      View
                                    </Button>
                                    <Button
                                      size="small"
                                      color="error"
                                      variant="contained"
                                      onClick={() => deleteAttachment(a)}
                                    >
                                      Delete
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Stack>
                )}
              </Box>

              <Box
                sx={{
                  position: "sticky",
                  bottom: 0,
                  zIndex: 2,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 1.25,
                  px: 2,
                  py: 1.5,
                  mt: 2,
                  bgcolor: "background.paper",
                  borderTop: 1,
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <Button
                  variant="outlined"
                  onClick={resetForm}
                  sx={{
                    borderColor: "divider",
                    color: "text.secondary",
                    "&:hover": { borderColor: "text.secondary" },
                  }}
                >
                  Reset
                </Button>
                <LoadingBtn
                  type="submit"
                  variant="contained"
                  loading={saving}
                  disabled={!!busyAction}
                  sx={{
                    backgroundColor: orange,
                    color: "white",
                    px: 4,
                    "&:hover": { backgroundColor: "#e65100" },
                  }}
                >
                  {saving
                    ? "Saving..."
                    : mode === "edit"
                      ? "Update Consignment"
                      : "Add Consignment"}
                </LoadingBtn>
              </Box>

              <Dialog
                open={containerModalOpen}
                onClose={() => setContainerModalOpen(false)}
                maxWidth="xl"
                fullWidth
              >
                <DialogContent>
                  {containersLoading ? (
                    <Typography>Loading containers...</Typography>
                  ) : (
                    <ContainerModule
                      isConsignment={true}
                      containers={containers || []}
                      selectedContainers={selectedContainers || []}
                      onToggle={handleContainerToggle}
                    />
                  )}
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => setContainerModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={addSelectedContainers}
                    disabled={(selectedContainers || []).length === 0}
                    variant="contained"
                  >
                    Add Selected ({(selectedContainers || []).length})
                  </Button>
                </DialogActions>
              </Dialog>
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

export default ConsignmentPage;
