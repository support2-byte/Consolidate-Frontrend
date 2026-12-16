import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useContext,
  useRef,
} from "react";
import {
  CustomTextField,
  CustomSelect,
} from "../../components/orders/AddOrder.parts";
import {
  Box,
  Paper,
  Typography,
  Button,
  Stack,
  MenuItem,
  Divider,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Alert,
  FormControlLabel,
  CircularProgress,
  Checkbox,
} from "@mui/material";
import { toast } from "react-toastify";
import ZohoNotesView from "../../components/orders/ZohoNotesView";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DownloadIcon from "@mui/icons-material/Download";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "../../libs/client";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { AppContext } from "../../context/AppContext";
import { useLoading } from "../../context/LoadingContext";
import {
  editableInEdit,
  snakeToCamel,
} from "../../utils/orders/AddOrder.helpers";
import {
  partyIdKeys,
  emptyPartyIdState,
  loadZohoPartyIds,
  cancelZohoPartyIds,
  buildIdPatch,
  validatePartyIdsForm,
} from "../../utils/orders/partyIds";
import {
  makeFetchOrder,
  makeHandleChange,
  makeCreateReceiptHTML,
  makeHandleSave,
  makeHandleImportDetails,
} from "../../utils/orders/AddOrder.actions";
import {
  OrderIdentitySection,
  StatusEmailPanel,
  SenderPanel,
  ReceiverPickupSection,
  ItemCategoryFields,
  ContainerDetailsSection,
  PartyDetailsFields,
  DropOffPanel,
  SummaryPanel,
  AttachmentsPanel,
  PreviewDialog,
  ImportDialog,
} from "../../components/orders/AddOrder.sections";

const OrderForm = () => {
  const {
    places,
    customers,
    statuses: rawStatuses,
    activeThirdParties,
    thirdParties,
    categories: rawCategories,
    subCategories: rawSubCategories,
    ensure,
    getSystemRate,
  } = useContext(AppContext);
  const { isLoading, setIsLoading } = useLoading();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState("");
  const [previewName, setPreviewName] = useState("");
  const [previewMime, setPreviewMime] = useState("");
  const [previewIsBlob, setPreviewIsBlob] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(new Set(["panel1"]));
  const [containers, setContainers] = useState([]);
  const [, setLoadingContainers] = useState(false);
  const [selectedOrder] = useState(null);
  const orderId = location.state?.orderId;
  const [isEditMode] = useState(!!orderId);

  const filterPlaces = useMemo(
    () => places.map((p) => ({ value: p.id.toString(), label: p.name })),
    [places],
  );

  const { categories, categorySubMap } = useMemo(() => {
    const active = rawCategories.filter((c) => c.status !== false);
    const map = {};
    active.forEach((cat) => {
      map[cat.name] = rawSubCategories
        .filter((s) => s.category_id === cat.id && s.status === true)
        .map((s) => s.name);
    });
    return { categories: active.map((c) => c.name), categorySubMap: map };
  }, [rawCategories, rawSubCategories]);

  const statuses = useMemo(
    () => [...rawStatuses].sort((a, b) => a.sorting_number - b.sorting_number),
    [rawStatuses],
  );

  const firstStatus = [...statuses].sort(
    (a, b) => a.sorting_number - b.sorting_number,
  )[0];

  const [statusEmailOverrides, setStatusEmailOverrides] = useState({});

  const emailStatuses = useMemo(
    () => statuses.filter((s) => s.order_status && s.status !== false),
    [statuses],
  );

  const isStatusEmailOn = (s) =>
    statusEmailOverrides[s.order_status] ?? s.send_email === true;

  const toggleStatusEmail = (s) =>
    setStatusEmailOverrides((prev) => {
      const next = !isStatusEmailOn(s);
      const copy = { ...prev };
      if (next === (s.send_email === true)) delete copy[s.order_status];
      else copy[s.order_status] = next;
      return copy;
    });

  const setAllStatusEmails = (enabled) =>
    setStatusEmailOverrides(
      Object.fromEntries(
        emailStatuses
          .filter((s) => (s.send_email === true) !== enabled)
          .map((s) => [s.order_status, enabled]),
      ),
    );

  const enabledEmailCount = emailStatuses.filter(isStatusEmailOn).length;
  const changedEmailCount = Object.keys(statusEmailOverrides).length;

  useEffect(() => {
    if (!isEditMode && firstStatus?.days_offset != null) {
      const eta = new Date();
      eta.setDate(eta.getDate() + firstStatus.days_offset);
      const etaStr = eta.toISOString().split("T")[0];

      setFormData((prev) => ({
        ...prev,
        receivers: prev.receivers.map((rec) => ({ ...rec, eta: etaStr })),
        senders: prev.senders.map((s) => ({ ...s, eta: etaStr })),
      }));
    }
  }, [firstStatus?.id]);

  const [errors, setErrors] = useState({});
  const initialShippingDetail = {
    pickupLocation: "",
    category: "",
    subcategory: "",
    type: "",
    deliveryAddress: "",
    totalNumber: "",
    weight: "",
    remainingItems: "",
    status: firstStatus?.order_status,
  };
  const initialSenderObject = {
    senderRef: "",
    senderName: "",
    senderContact: "",
    senderAddress: "",
    senderEmail: "",
    eta: "",
    etd: "",
    shippingLine: "",
    shippingDetails: [{ ...initialShippingDetail }],
    fullPartial: "",
    qtyDelivered: "",
    status: "",
    remarks: "",
    sendEmailNotification: true,
    ...emptyPartyIdState("sender"),
  };
  const initialReceiver = {
    receiverRef: "",
    receiverName: "",
    receiverContact: "",
    receiverAddress: "",
    receiverEmail: "",
    eta: "",
    etd: "",
    shippingLine: "",
    shippingDetails: [{ ...initialShippingDetail }],
    fullPartial: "",
    qtyDelivered: "",
    status: "Created",
    remarks: "",
    isNew: false,
    sendEmailNotification: true,
    ...emptyPartyIdState("receiver"),
  };

  const [formData, setFormData] = useState({
    bookingRef: "",
    rglBookingNumber: "",
    placeOfLoading: "",
    pointOfOrigin: "",
    finalDestination: "",
    placeOfDelivery: "",
    orderRemarks: "",
    storageRate: "",
    storageFreeDays: "",
    attachments: [],
    senderName: "",
    senderContact: "",
    senderAddress: "",
    senderEmail: "",
    senderRef: "",
    senderRemarks: "",
    receiverName: "",
    receiverContact: "",
    receiverAddress: "",
    receiverEmail: "",
    receiverRef: "",
    receiverRemarks: "",
    ...emptyPartyIdState("sender"),
    ...emptyPartyIdState("receiver"),
    senders: [],
    receivers: [
      {
        ...emptyPartyIdState("receiver"),
        receiverName: "",
        receiverContact: "",
        receiverAddress: "",
        receiverEmail: "",
        eta: "",
        etd: "",
        shippingLine: "",
        shippingDetails: [{ ...initialShippingDetail }],
        fullPartial: "",
        qtyDelivered: "",
        status: "Created",
        remarks: "",
        isNew: false,
      },
    ],
    globalTotalItems: 0,
    globalRemainingItems: 0,
    transportType: "",
    thirdPartyTransport: "",
    driverName: "",
    driverContact: "",
    driverNic: "",
    driverPickupLocation: "",
    truckNumber: "",
    dropMethod: "",
    dropoffName: "",
    dropOffCnic: "",
    dropOffMobile: "",
    plateNo: "",
    dropDate: "",
    collectionMethod: "",
    collection_scope: "Partial",
    fullPartial: "",
    qtyDelivered: "",
    clientReceiverName: "",
    clientReceiverId: "",
    clientReceiverMobile: "",
    deliveryDate: "",
    gatepass: [],
    senderType: "sender",
    selectedSenderOwner: "",
    selectedReceiver: "",
    dropOffDetails: {},
    sendEmailNotification: true,
  });

  const companies = useMemo(() => {
    const list = activeThirdParties.map((c) => ({
      value: c.id.toString(),
      label: c.company_name,
    }));
    const selected = formData.thirdPartyTransport;
    if (selected && !list.some((c) => c.value === String(selected))) {
      const current = thirdParties.find(
        (t) => String(t.id) === String(selected),
      );
      if (current) {
        list.push({
          value: current.id.toString(),
          label: `${current.company_name} (Inactive)`,
        });
      }
    }
    return list;
  }, [activeThirdParties, thirdParties, formData.thirdPartyTransport]);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importForms, setImportForms] = useState([]);
  const [importLoading, setImportLoading] = useState(false);
  const [selectedImportId, setSelectedImportId] = useState("");

  const fieldPrefix = formData.senderType === "sender" ? "sender" : "receiver";

  const handleSelectOwner = (event, value) => {
    const lookupId = value?.zoho_id || value?.id;
    const c = lookupId
      ? customers.find(
          (cust) => cust.zoho_id === lookupId || cust.id === lookupId,
        )
      : null;

    if (c) {
      setFormData((prev) => ({
        ...prev,
        [`${fieldPrefix}Name`]: c.contact_name || "",
        [`${fieldPrefix}Contact`]: c.contact || "",
        [`${fieldPrefix}Address`]: c.address || c.zoho_notes || "",
        [`${fieldPrefix}Email`]: c.email || "",
        [`${fieldPrefix}Ref`]: c.zoho_id || "",
        [`${fieldPrefix}Remarks`]: c.system_notes || "",
        selectedSenderOwner: c.zoho_id || c.id,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [`${fieldPrefix}Name`]: "",
        [`${fieldPrefix}Contact`]: "",
        [`${fieldPrefix}Address`]: "",
        [`${fieldPrefix}Email`]: "",
        [`${fieldPrefix}Ref`]: "",
        [`${fieldPrefix}Remarks`]: "",
        selectedSenderOwner: "",
      }));
    }
  };

  const updateDropOffField = (entryIndex, field, value) => {
    const receiverIndex = formData.selectedReceiverForDropOff;
    setFormData((prev) => {
      const current = prev.dropOffDetails?.[receiverIndex] || [];
      const updated = [...current];
      updated[entryIndex] = { ...updated[entryIndex], [field]: value };
      return {
        ...prev,
        dropOffDetails: {
          ...prev.dropOffDetails,
          [receiverIndex]: updated,
        },
      };
    });
  };

  const addNewDropOffEntry = () => {
    const receiverIndex = formData.selectedReceiverForDropOff;
    setFormData((prev) => ({
      ...prev,
      dropOffDetails: {
        ...prev.dropOffDetails,
        [receiverIndex]: [
          ...(prev.dropOffDetails?.[receiverIndex] || []),
          {
            dropMethod: "",
            dropoffName: "",
            dropOffCnic: "",
            dropOffMobile: "",
            plateNo: "",
            dropDate: "",
          },
        ],
      },
    }));
  };

  const removeDropOffEntry = (entryIndex) => {
    const receiverIndex = formData.selectedReceiverForDropOff;
    setFormData((prev) => ({
      ...prev,
      dropOffDetails: {
        ...prev.dropOffDetails,
        [receiverIndex]: prev.dropOffDetails[receiverIndex].filter(
          (_, i) => i !== entryIndex,
        ),
      },
    }));
  };

  useEffect(() => {
    if (!isEditMode && !formData.bookingRef) {
      const timestamp = Date.now();
      const randomLast3 = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0");
      const timestampWithRandom = timestamp.toString().slice(0, 5);

      new Date().toISOString().split("T")[0].replace(/-/g, "");
      Math.random().toString(36).substr(2, 3).toUpperCase();

      const bookingRef = `RGSL-${timestampWithRandom}-${randomLast3}`;

      setFormData((prev) => ({
        ...prev,
        bookingRef,
      }));
    }
  }, [isEditMode]);
  useEffect(() => {
    const items =
      formData.senderType === "sender" ? formData.receivers : formData.senders;
    let total = 0;
    let remaining = 0;
    items.forEach((rec) => {
      const recTotal = (rec.shippingDetails || []).reduce(
        (sum, sd) => sum + (parseInt(sd.totalNumber || 0) || 0),
        0,
      );
      const recDelivered = parseInt(rec.qtyDelivered || 0) || 0;
      const recRemaining = Math.max(0, recTotal - recDelivered);
      total += recTotal;
      remaining += recRemaining;
    });
    setFormData((prev) => ({
      ...prev,
      globalTotalItems: total,
      globalRemainingItems: remaining,
    }));
  }, [formData.senderType, formData.receivers, formData.senders]);
  const remainingDep = useMemo(() => {
    const items =
      formData.senderType === "sender" ? formData.receivers : formData.senders;
    return items
      .flatMap((rec) =>
        (rec.shippingDetails || []).map(
          (sd) =>
            `${sd.totalNumber || ""}-${rec.qtyDelivered || ""}-${rec.fullPartial || ""}`,
        ),
      )
      .join(",");
  }, [formData.senderType, formData.receivers, formData.senders]);
  useEffect(() => {
    const listKey = formData.senderType === "sender" ? "receivers" : "senders";
    setFormData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((rec) => {
        const shippingDetails = rec.shippingDetails || [];
        const recTotal = shippingDetails.reduce(
          (sum, sd) => sum + (parseInt(sd.totalNumber || 0) || 0),
          0,
        );
        const delivered = parseInt(rec.qtyDelivered || 0) || 0;
        const recRemaining = Math.max(0, recTotal - delivered);
        if (rec.fullPartial === "Partial" && recTotal > 0) {
          const updatedDetails = shippingDetails.map((sd) => {
            const sdTotal = parseInt(sd.totalNumber || 0) || 0;
            const sdRemaining = Math.round((sdTotal / recTotal) * recRemaining);
            return { ...sd, remainingItems: sdRemaining.toString() };
          });
          return { ...rec, shippingDetails: updatedDetails };
        } else {
          const updatedDetails = shippingDetails.map((sd) => ({
            ...sd,
            remainingItems: (parseInt(sd.totalNumber || 0) || 0).toString(),
          }));
          return { ...rec, shippingDetails: updatedDetails };
        }
      }),
    }));
  }, [remainingDep, formData.senderType]);

  const ownerNameKey =
    formData.senderType === "sender" ? "senderName" : "receiverName";
  useEffect(() => {
    if (isEditMode && formData.selectedSenderOwner) {
      if (!formData[ownerNameKey]?.trim()) {
        handleSelectOwner(null, { zoho_id: formData.selectedSenderOwner });
      }
    }
  }, [isEditMode, formData.selectedSenderOwner, formData.senderType]);

  useEffect(() => {
    ensure(["categories", "subCategories"]);
  }, [ensure]);

  useEffect(() => {
    fetchContainers();
  }, []);

  useEffect(() => {
    if (orderId) fetchOrder(orderId);
  }, [orderId]);

  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      const panelsToExpand = new Set();
      Object.keys(errors).forEach((key) => {
        if (
          [
            "senderName",
            "senderContact",
            "senderAddress",
            "senderEmail",
            "senderRef",
            "senderRemarks",
            "receiverName",
            "receiverContact",
            "receiverAddress",
            "receiverEmail",
            "receiverRef",
            "receiverRemarks",
            "senderCnic",
            "senderEmiratesId",
            "senderPassport",
            "senderIds",
            "receiverCnic",
            "receiverEmiratesId",
            "receiverPassport",
            "receiverIds",
          ].includes(key)
        )
          panelsToExpand.add("panel1");
        if (key.startsWith("receivers[") || key.startsWith("senders["))
          panelsToExpand.add("panel2");
        if (
          [
            "transportType",
            "dropMethod",
            "dropoffName",
            "dropOffCnic",
            "dropOffMobile",
            "plateNo",
            "dropDate",
            "collectionMethod",
            "fullPartial",
            "qtyDelivered",
            "clientReceiverName",
            "clientReceiverId",
            "clientReceiverMobile",
            "deliveryDate",
            "driverName",
            "driverContact",
            "driverNic",
            "driverPickupLocation",
            "truckNumber",
            "thirdPartyTransport",
          ].includes(key)
        )
          panelsToExpand.add("panel3");
      });
      setExpanded((prev) => new Set([...prev, ...panelsToExpand]));
    }
  }, [errors]);

  const fetchContainers = async () => {
    setLoadingContainers(true);
    try {
      const params = {
        page: 1,
        limit: 50,
      };
      const response = await api.get("/api/containers", { params });
      setContainers(response.data.data || []);
    } catch (error) {
      console.error("❌ Error fetching containers:", error);
      toast.error(
        error.response?.data?.error ||
          error.message ||
          "Failed to fetch containers",
      );
    } finally {
      setLoadingContainers(false);
    }
  };
  const fetchOrder = makeFetchOrder({
    setIsLoading,
    initialReceiver,
    initialShippingDetail,
    setFormData,
    navigate,
  });
  const handleChange = makeHandleChange({ setFormData, errors, setErrors });

  const handleOwnerPicked = (prefix, zohoId) => {
    const k = partyIdKeys(prefix);
    const slot = `owner-${prefix}`;
    setFormData((prev) => ({
      ...prev,
      ...emptyPartyIdState(prefix),
      [k.loading]: true,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      ["Cnic", "EmiratesId", "Passport", "Ids"].forEach((s) => {
        delete next[`${prefix}${s}`];
      });
      return next;
    });
    loadZohoPartyIds(slot, zohoId, (ids, failed, notes) => {
      setFormData((prev) => {
        if ((prev[`${prefix}Ref`] || "") !== String(zohoId ?? "")) return prev;
        return { ...prev, ...buildIdPatch(prefix, ids, notes) };
      });
      if (failed) toast.warn("Could not fetch ID details from Zoho");
    });
  };

  const notesLoadedFor = useRef(null);

  useEffect(() => {
    if (!isEditMode || !formData.id || notesLoadedFor.current === formData.id)
      return;
    notesLoadedFor.current = formData.id;
    const ownerPrefix =
      formData.senderType === "sender" ? "sender" : "receiver";
    const listPrefix = ownerPrefix === "sender" ? "receiver" : "sender";
    const listKey = ownerPrefix === "sender" ? "receivers" : "senders";
    const ownerRef = formData[`${ownerPrefix}Ref`];

    loadZohoPartyIds("notes-owner", ownerRef, (_ids, _failed, notes) => {
      setFormData((prev) =>
        (prev[`${ownerPrefix}Ref`] || "") === String(ownerRef ?? "")
          ? { ...prev, [`${ownerPrefix}ZohoNotes`]: notes || "" }
          : prev,
      );
    });

    (formData[listKey] || []).forEach((rec, index) => {
      const ref = rec[`${listPrefix}Ref`];
      loadZohoPartyIds(
        `notes-${listKey}-${index}`,
        ref,
        (_ids, _failed, notes) => {
          setFormData((prev) => ({
            ...prev,
            [listKey]: (prev[listKey] || []).map((r, i) =>
              i === index && (r[`${listPrefix}Ref`] || "") === String(ref ?? "")
                ? { ...r, [`${listPrefix}ZohoNotes`]: notes || "" }
                : r,
            ),
          }));
        },
      );
    });
  }, [isEditMode, formData.id]);

  const handleOwnerCleared = (prefix) => {
    cancelZohoPartyIds(`owner-${prefix}`);
    setFormData((prev) => ({ ...prev, ...emptyPartyIdState(prefix) }));
  };

  const handlePartyPicked = (prefix, listKey, index, zohoId) => {
    const k = partyIdKeys(prefix);
    const slot = `list-${listKey}-${index}`;
    setFormData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((rec, i) =>
        i === index
          ? { ...rec, ...emptyPartyIdState(prefix), [k.loading]: true }
          : rec,
      ),
    }));
    loadZohoPartyIds(slot, zohoId, (ids, failed, notes) => {
      setFormData((prev) => ({
        ...prev,
        [listKey]: prev[listKey].map((rec, i) =>
          i === index && (rec[`${prefix}Ref`] || "") === String(zohoId ?? "")
            ? { ...rec, ...buildIdPatch(prefix, ids, notes) }
            : rec,
        ),
      }));
      if (failed) toast.warn("Could not fetch ID details from Zoho");
    });
  };

  const handlePartyCleared = (prefix, listKey, index) => {
    cancelZohoPartyIds(`list-${listKey}-${index}`);
    setFormData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((rec, i) =>
        i === index ? { ...rec, ...emptyPartyIdState(prefix) } : rec,
      ),
    }));
  };

  const addReceiver = () => {
    setFormData((prev) => ({
      ...prev,
      receivers: [
        ...prev.receivers,
        {
          ...initialReceiver,
          shippingDetails: [{ ...initialShippingDetail }],
          isNew: true,
        },
      ],
    }));
  };
  const removeReceiver = async (rec) => {
    if (!rec.id || !orderId) {
      setFormData((prev) => ({
        ...prev,
        receivers: prev.receivers.filter((r) => r !== rec),
      }));
      return;
    }
    try {
      await api.delete(`/api/orders/${orderId}/receivers/${rec.id}`);
      await fetchOrder(orderId);
      toast.success("Receiver removed successfully");
    } catch (err) {
      console.error(
        "[removeReceiver] Error:",
        err.response?.data || err.message,
      );
      toast.error(err.response?.data?.error || "Failed to remove receiver");
    }
  };

  const getPlaceName = (placeId) => {
    if (!placeId) return "N/A";
    const idStr = placeId.toString();
    const place = filterPlaces.find(
      (p) => p.value === idStr || p.id === placeId,
    );
    return place ? place.label : `ID: ${placeId}`;
  };
  const generateReceiptPDF = async (order) => {
    if (!order) return;

    try {
      if (typeof jsPDF === "undefined" || typeof html2canvas === "undefined") {
        console.error("Required libraries not loaded");
        return;
      }

      const htmlContent = await createReceiptHTML(order);

      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = htmlContent;
      tempDiv.style.position = "fixed";
      tempDiv.style.left = "-10000px";
      tempDiv.style.top = "0";
      tempDiv.style.width = "210mm";
      tempDiv.style.backgroundColor = "#ffffff";
      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      document.body.removeChild(tempDiv);

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(
        canvas.toDataURL("image/png"),
        "PNG",
        0,
        0,
        imgWidth,
        imgHeight,
      );

      const fileName = `Receipt_${order.booking_ref || order.id || "order"}_${new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error("Error generating PDF:", error);
      throw error;
    }
  };
  const createReceiptHTML = makeCreateReceiptHTML({ getPlaceName });

  const duplicateReceiver = (index) => {
    setFormData((prev) => ({
      ...prev.receivers[index],
      id: undefined,
      trackingId: undefined,
      shippingDetails: prev.receivers[index].shippingDetails.map((sd) => ({
        ...sd,
        id: undefined,
        itemRef: undefined,
        item_ref: undefined,
        trackingId: undefined,
        containerDetails: [],
      })),
      isNew: true,
    }));
  };
  const handleReceiverChange = (index, field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      receivers: prev.receivers.map((rec, i) =>
        i === index ? { ...rec, [field]: value } : rec,
      ),
    }));
    const errorKey = `receivers[${index}].${field}`;
    if (errors[errorKey]) {
      setErrors((prev) => {
        const newErr = { ...prev };
        delete newErr[errorKey];
        return newErr;
      });
    }
  };
  const handleReceiverShippingChange = (index, j, field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => {
      const rec = prev.receivers[index];
      const oldSd = rec.shippingDetails[j] || {};
      const updatedSd = { ...oldSd, [field]: value };
      if (field === "category" && value !== oldSd.category) {
        updatedSd.subcategory = "";
      }
      let updatedReceivers = prev.receivers;
      if (field === "status") {
        const matched = rawStatuses.find((s) => s.order_status === value);
        if (matched?.days_offset != null) {
          const eta = new Date();
          eta.setDate(eta.getDate() + matched.days_offset);
          const etaStr = eta.toISOString().split("T")[0];
          updatedReceivers = prev.receivers.map((r, i) =>
            i === index ? { ...r, eta: etaStr } : r,
          );
        }
      }
      return {
        ...prev,
        receivers: updatedReceivers.map((r, i) =>
          i === index
            ? {
                ...r,
                shippingDetails: r.shippingDetails.map((sd, k) =>
                  k === j ? updatedSd : sd,
                ),
              }
            : r,
        ),
      };
    });
    const errorKey = `receivers[${index}].shippingDetails[${j}].${field}`;
    if (errors[errorKey]) {
      setErrors((prev) => {
        const newErr = { ...prev };
        delete newErr[errorKey];
        return newErr;
      });
    }
  };

  const addReceiverShipping = (index) => {
    setFormData((prev) => ({
      ...prev,
      receivers: prev.receivers.map((r, i) =>
        i === index
          ? {
              ...r,
              shippingDetails: [
                ...(r.shippingDetails || []),
                { ...initialShippingDetail },
              ],
            }
          : r,
      ),
    }));
  };
  const duplicateReceiverShipping = (index, j) => {
    const toDuplicate = formData.receivers[index].shippingDetails[j];
    setFormData((prev) => ({
      ...prev,
      receivers: prev.receivers.map((r, i) =>
        i === index
          ? {
              ...r,
              shippingDetails: [
                ...r.shippingDetails.slice(0, j + 1),
                {
                  ...toDuplicate,
                  id: undefined,
                  itemRef: undefined,
                  item_ref: undefined,
                  trackingId: undefined,
                  containerDetails: [],
                },
                ,
                ...r.shippingDetails.slice(j + 1),
              ],
            }
          : r,
      ),
    }));
  };

  const removeReceiverShipping = async (index, j) => {
    const receiver = formData.receivers[index];
    const shippingDetail = receiver?.shippingDetails?.[j];

    if (shippingDetail?.id) {
      try {
        await api.delete(
          `/api/orders/${orderId}/order-items/${shippingDetail.id}`,
        );
      } catch (err) {
        console.error(
          "[removeReceiverShipping] Failed to delete from DB:",
          err.response?.data || err.message,
        );
        toast.error(
          err.response?.data?.error || "Failed to remove shipping detail",
        );
        return;
      }
    }

    setFormData((prev) => ({
      ...prev,
      receivers: prev.receivers.map((r, i) =>
        i === index
          ? {
              ...r,
              shippingDetails: r.shippingDetails.filter((_, k) => k !== j),
            }
          : r,
      ),
    }));
  };

  useEffect(() => {
    if (!isEditMode && !formData.transportType) {
      setFormData((prev) => ({
        ...prev,
        transportType: "Drop Off",
      }));
    }
  }, [isEditMode]);

  const addSender = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      senders: [
        ...prev.senders,
        {
          ...initialSenderObject,
          shippingDetails: [{ ...initialShippingDetail }],
        },
      ],
    }));
  }, []);
  const removeSender = useCallback((index) => {
    setFormData((prev) => ({
      ...prev,
      senders: prev.senders.filter((_, i) => i !== index),
    }));
  }, []);
  const duplicateSender = useCallback(
    (index) => {
      const toDuplicate = formData.senders[index];
      setFormData((prev) => ({
        ...prev,
        senders: [
          ...prev.senders.slice(0, index + 1),
          {
            ...toDuplicate,
            shippingDetails: toDuplicate.shippingDetails.map((sd) => ({
              ...sd,
            })),
            id: Date.now(),
          },
          ...prev.senders.slice(index + 1),
        ],
      }));
    },
    [formData.senders],
  );
  const handleSenderChange = useCallback(
    (index, field) => (event) => {
      const value = event.target.value;
      setFormData((prev) => ({
        ...prev,
        senders: prev.senders.map((item, i) =>
          i === index ? { ...item, [field]: value } : item,
        ),
      }));
      const errorKey = `senders[${index}].${field}`;
      if (errors[errorKey]) {
        setErrors((prev) => ({ ...prev, [errorKey]: "" }));
      }
    },
    [errors],
  );

  const handleSenderShippingChange = useCallback(
    (index, j, field) => (event) => {
      const value = event.target.value;
      setFormData((prev) => {
        let updatedSenders = prev.senders.map((item, i) =>
          i === index
            ? {
                ...item,
                shippingDetails: item.shippingDetails.map((sd, k) =>
                  k === j ? { ...sd, [field]: value } : sd,
                ),
              }
            : item,
        );
        if (field === "status") {
          const matched = rawStatuses.find((s) => s.order_status === value);
          if (matched?.days_offset != null) {
            const eta = new Date();
            eta.setDate(eta.getDate() + matched.days_offset);
            const etaStr = eta.toISOString().split("T")[0];
            updatedSenders = updatedSenders.map((r, i) =>
              i === index ? { ...r, eta: etaStr } : r,
            );
          }
        }
        return { ...prev, senders: updatedSenders };
      });
      const errorKey = `senders[${index}].shippingDetails[${j}].${field}`;
      if (errors[errorKey]) {
        setErrors((prev) => ({ ...prev, [errorKey]: "" }));
      }
    },
    [errors, rawStatuses],
  );
  const addSenderShipping = (index) => {
    setFormData((prev) => ({
      ...prev,
      senders: prev.senders.map((r, i) =>
        i === index
          ? {
              ...r,
              shippingDetails: [
                ...(r.shippingDetails || []),
                { ...initialShippingDetail },
              ],
            }
          : r,
      ),
    }));
  };
  const duplicateSenderShipping = (index, j) => {
    const toDuplicate = formData.senders[index].shippingDetails[j];
    setFormData((prev) => ({
      ...prev,
      senders: prev.senders.map((r, i) =>
        i === index
          ? {
              ...r,
              shippingDetails: [
                ...r.shippingDetails.slice(0, j + 1),
                { ...toDuplicate },
                ...r.shippingDetails.slice(j + 1),
              ],
            }
          : r,
      ),
    }));
  };
  const removeSenderShipping = (index, j) => {
    setFormData((prev) => ({
      ...prev,
      senders: prev.senders.map((r, i) =>
        i === index
          ? {
              ...r,
              shippingDetails: r.shippingDetails.filter((_, k) => k !== j),
            }
          : r,
      ),
    }));
  };

  const handleAccordionChange = (panel) => (event, isExpanded) => {
    setExpanded((prev) => {
      const newSet = new Set(prev);
      if (isExpanded) {
        newSet.add(panel);
      } else {
        newSet.delete(panel);
      }
      return newSet;
    });
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    setFormData((prev) => ({
      ...prev,
      attachments: [
        ...(Array.isArray(prev.attachments) ? prev.attachments : []),
        ...files,
      ],
    }));
  };

  const openPreview = (src, name = "", mime = "", isBlob = false) => {
    setPreviewSrc(src);
    setPreviewName(name || src.split("?")[0].split("/").pop() || "Attachment");
    setPreviewMime(mime || "");
    setPreviewIsBlob(isBlob);
    setPreviewOpen(true);
  };

  const closePreview = () => {
    if (previewIsBlob && previewSrc) URL.revokeObjectURL(previewSrc);
    setPreviewOpen(false);
    setPreviewSrc("");
    setPreviewName("");
    setPreviewMime("");
    setPreviewIsBlob(false);
  };

  const handleSave = makeHandleSave({
    setIsLoading,
    formData,
    firstStatus,
    isEditMode,
    emailStatuses,
    isStatusEmailOn,
    orderId,
    fetchOrder,
    navigate,
  });
  const handleCancel = () => {
    navigate(-1);
  };
  const onSave = () => {
    const idErrors = validatePartyIdsForm(formData, isEditMode);
    if (Object.keys(idErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...idErrors }));
      toast.error(
        "Please enter valid CNIC, Emirates ID or Passport (at least one) for every sender and receiver",
      );
      return;
    }
    handleSave();
  };
  const isFieldDisabled = (name) => {
    if (!isEditMode) {
      if (name === "bookingRef") return true;
      return false;
    }
    if (/(Cnic|EmiratesId|Passport)$/.test(name)) {
      const idMatch = name.match(/^(receivers|senders)\[(\d+)\]\./);
      if (!idMatch) return true;
      const idList =
        idMatch[1] === "receivers" ? formData.receivers : formData.senders;
      return !idList[parseInt(idMatch[2])]?.isNew;
    }
    if (name.startsWith("receivers[") || name.startsWith("senders[")) {
      const match = name.match(/(receivers|senders)\[(\d+)\]\.(.+)/);
      if (match) {
        const list =
          match[1] === "receivers" ? formData.receivers : formData.senders;
        const idx = parseInt(match[2]);
        const item = list[idx];
        if (item?.isNew) return false;
      }
      return !editableInEdit.some((e) =>
        name.includes(
          e
            .replace("receivers[].", "")
            .replace("receivers[", "")
            .replace("senders[].", "")
            .replace("senders[", ""),
        ),
      );
    }
    return !editableInEdit.includes(name);
  };

  const openImportModal = async () => {
    setImportModalOpen(true);
    setSelectedImportId("");
    setImportLoading(true);
    try {
      const { data } = await api.get("/api/orders/booking/list");
      setImportForms(data || []);
    } catch (err) {
      console.error(
        "[openImportModal] Error:",
        err.response?.data || err.message,
      );
      toast.error(err.response?.data?.error || "Failed to fetch booking forms");
    } finally {
      setImportLoading(false);
    }
  };

  const closeImportModal = () => {
    setImportModalOpen(false);
    setSelectedImportId("");
    setImportForms([]);
  };

  const findPlaceIdByName = (name) => {
    if (!name) return "";
    const match = filterPlaces.find(
      (p) => p.label.trim().toLowerCase() === name.trim().toLowerCase(),
    );
    return match ? match.value : "";
  };

  const findPlaceForItem = (placeId, label) => {
    if (placeId) {
      const byId = filterPlaces.find((p) => p.value === String(placeId));
      if (byId) return byId.value;
    }
    const byName = findPlaceIdByName(label);
    if (byName) return byName;
    const key = String(label || "")
      .trim()
      .toLowerCase();
    if (!key) return "";
    const byPort = (places || []).filter(
      (p) =>
        String(p.port || "")
          .trim()
          .toLowerCase() === key,
    );
    return byPort.length === 1 ? String(byPort[0].id) : "";
  };

  const handleImportDetails = makeHandleImportDetails({
    selectedImportId,
    importForms,
    setImportLoading,
    initialShippingDetail,
    findPlaceForItem,
    initialReceiver,
    setFormData,
    closeImportModal,
  });

  if (isLoading) {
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

  const firstPanel2Item =
    (formData.senderType === "sender"
      ? formData.receivers
      : formData.senders)[0] || {};
  const ownerName =
    formData.senderType === "sender"
      ? formData.senderName
      : formData.receiverName;
  return (
    <>
      <Paper
        sx={{
          p: { xs: 1.5, sm: 3 },
          borderRadius: 3,
          boxShadow: 3,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
        }}
      >
        <Box sx={{ p: { xs: 0.5, sm: 3 } }}>
          <Stack
            direction={{ xs: "column", lg: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", lg: "center" }}
            spacing={{ xs: 1.5, lg: 0 }}
            mb={3}
            className="MuiStack-root css-twoet5"
          >
            <Typography variant="h4" fontWeight="bold" color="#f58220">
              {isEditMode ? "Edit" : "New"} Order Details
            </Typography>
            <Stack
              direction="row"
              sx={(theme) => ({
                position: "sticky",
                top: 63,
                background: "background.paper",
                [theme.breakpoints.down("lg")]: {
                  flexWrap: "wrap",
                  width: "100%",
                  "& > .MuiButton-root": {
                    flex: "1 1 0",
                    minWidth: 0,
                    px: 1,
                    whiteSpace: "normal",
                    lineHeight: 1.25,
                  },
                },
              })}
              gap={1}
            >
              <Button
                variant="outlined"
                onClick={openImportModal}
                sx={{
                  borderRadius: 2,
                  borderColor: "#0d6c6a",
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                  px: 3,
                }}
                disabled={isLoading}
              >
                IMPORT FROM FORM
              </Button>
              <Button
                variant="outlined"
                onClick={handleCancel}
                sx={{
                  borderRadius: 2,
                  borderColor: "#f58220",
                  color: "#f58220",
                  px: 3,
                }}
                disabled={isLoading}
              >
                CANCEL
              </Button>
              <Button
                variant="contained"
                onClick={onSave}
                sx={{
                  borderRadius: 2,
                  backgroundColor: "#0d6c6a",
                  color: "#fff",
                  px: 3,
                  "&:hover": { backgroundColor: "#0d6c6a" },
                }}
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "SAVE"}
              </Button>
            </Stack>
          </Stack>
          <OrderIdentitySection
            errors={errors}
            filterPlaces={filterPlaces}
            formData={formData}
            handleChange={handleChange}
            isFieldDisabled={isFieldDisabled}
          />
          <Divider sx={{ my: 3, borderColor: "divider" }} />
          <Stack spacing={2}>
            {!isEditMode && emailStatuses.length > 0 && (
              <StatusEmailPanel
                changedEmailCount={changedEmailCount}
                emailStatuses={emailStatuses}
                enabledEmailCount={enabledEmailCount}
                expanded={expanded}
                handleAccordionChange={handleAccordionChange}
                isStatusEmailOn={isStatusEmailOn}
                setAllStatusEmails={setAllStatusEmails}
                setStatusEmailOverrides={setStatusEmailOverrides}
                statusEmailOverrides={statusEmailOverrides}
                toggleStatusEmail={toggleStatusEmail}
              />
            )}
            <Accordion
              expanded={expanded.has("storageConfig")}
              onChange={handleAccordionChange("storageConfig")}
              sx={{
                borderRadius: 2,
                boxShadow: "none",
                "&:before": { display: "none" },
                "&.Mui-expanded": { boxShadow: "0 2px 8px rgba(0,0,0,0.1)" },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                sx={{
                  bgcolor: expanded.has("storageConfig")
                    ? "#0d6c6a"
                    : (t) =>
                        t.palette.mode === "dark" ? "#523e35" : "#fff3e0",
                  borderRadius: 2,
                  "& .MuiAccordionSummary-content": {
                    fontWeight: "bold",
                    color: expanded.has("storageConfig") ? "#fff" : "#f58220",
                    alignItems: "center",
                    gap: 1.5,
                    flexWrap: "wrap",
                  },
                }}
              >
                Storage Charges
                {(formData.storageRate !== "" ||
                  formData.storageFreeDays !== "") && (
                  <Chip
                    size="small"
                    label="customised"
                    sx={{
                      height: 22,
                      fontWeight: 600,
                      bgcolor: "#f58220",
                      color: "#fff",
                    }}
                  />
                )}
              </AccordionSummary>
              <AccordionDetails sx={{ p: 3, bgcolor: "background.paper" }}>
                <Stack spacing={2}>
                  <Typography variant="body2" color="text.secondary">
                    Used for the storage reminder emails of <b>this order</b>,
                    for both the sender and the receiver. Leave empty to use the
                    system defaults.
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: { xs: "column", sm: "row" },
                      gap: 2,
                    }}
                  >
                    <CustomTextField
                      label="Storage Rate (AED / unit / day)"
                      name="storageRate"
                      type="number"
                      value={formData.storageRate ?? ""}
                      onChange={handleChange}
                      disabled={isLoading}
                      placeholder={`Default: AED ${getSystemRate("storage_rate", 1)}`}
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: 0, step: "0.01" }}
                      helperText={`Default is AED ${getSystemRate("storage_rate", 1)} per unit per day. Type a value to override for this order`}
                    />
                    <CustomTextField
                      label="Free Storage Days"
                      name="storageFreeDays"
                      type="number"
                      value={formData.storageFreeDays ?? ""}
                      onChange={handleChange}
                      disabled={isLoading}
                      placeholder={`Default: ${getSystemRate("storage_free_days", 15)} days`}
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: 0, step: 1 }}
                      helperText={`Default is ${getSystemRate("storage_free_days", 15)} days. Type a value to override for this order`}
                    />
                  </Box>
                </Stack>
              </AccordionDetails>
            </Accordion>
            <SenderPanel
              errors={errors}
              expanded={expanded}
              formData={formData}
              handleAccordionChange={handleAccordionChange}
              handleChange={handleChange}
              isFieldDisabled={isFieldDisabled}
              isLoading={isLoading}
              customers={customers}
              onOwnerPicked={handleOwnerPicked}
              onOwnerCleared={handleOwnerCleared}
            />
            <Accordion
              expanded={expanded.has("panel2")}
              onChange={handleAccordionChange("panel2")}
              sx={{
                borderRadius: 2,
                boxShadow: "none",
                "&:before": { display: "none" },
                "&.Mui-expanded": { boxShadow: "0 2px 8px rgba(0,0,0,0.1)" },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                sx={{
                  bgcolor: expanded.has("panel2")
                    ? "#0d6c6a"
                    : (t) =>
                        t.palette.mode === "dark" ? "#523e35" : "#fff3e0",
                  borderRadius: 2,
                  "& .MuiAccordionSummary-content": {
                    fontWeight: "bold",
                    color: expanded.has("panel2") ? "#fff" : "#f58220",
                  },
                }}
              >
                2.{" "}
                {formData.senderType === "receiver"
                  ? "Sender Details (with Shipping)"
                  : "Receiver Details (with Shipping)"}
              </AccordionSummary>
              <AccordionDetails sx={{ p: 3, bgcolor: "background.paper" }}>
                <Stack spacing={2}>
                  {(formData.senderType === "sender"
                    ? formData.receivers
                    : formData.senders
                  ).length > 1 && (
                    <Stack spacing={1}>
                      <Typography variant="subtitle2" color="primary">
                        {formData.senderType === "sender"
                          ? "Receivers"
                          : "Senders"}{" "}
                        Overview
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={2}
                        sx={{ overflowX: "auto" }}
                      >
                        {(formData.senderType === "sender"
                          ? formData.receivers
                          : formData.senders
                        ).map((rec, i) => {
                          const totalItems = (rec.shippingDetails || []).reduce(
                            (sum, sd) => {
                              return (
                                sum +
                                (sd.containerDetails || []).reduce(
                                  (s, cd) =>
                                    s + (parseInt(cd.assignTotalBox || 0) || 0),
                                  0,
                                )
                              );
                            },
                            0,
                          );
                          const remainingItems = (
                            rec.shippingDetails || []
                          ).reduce((sum, sd) => {
                            return (
                              sum +
                              (sd.containerDetails || []).reduce(
                                (s, cd) =>
                                  s + (parseInt(cd.remainingItems || 0) || 0),
                                0,
                              )
                            );
                          }, 0);
                          return (
                            <Chip
                              key={i}
                              label={`${
                                (formData.senderType === "sender"
                                  ? rec.receiverName
                                  : rec.senderName) ||
                                (formData.senderType === "sender"
                                  ? `Receiver ${i + 1}`
                                  : `Sender ${i + 1}`)
                              } (Items: ${totalItems.toLocaleString()} / Remaining: ${remainingItems.toLocaleString()})`}
                              variant={
                                rec.fullPartial === "Partial"
                                  ? "filled"
                                  : "outlined"
                              }
                              color={
                                rec.fullPartial === "Partial"
                                  ? "warning"
                                  : "primary"
                              }
                            />
                          );
                        })}
                      </Stack>
                    </Stack>
                  )}
                  {(() => {
                    const currentList =
                      formData.senderType === "sender"
                        ? formData.receivers
                        : formData.senders;
                    const isSenderMode = formData.senderType === "receiver";
                    const typePrefix = isSenderMode ? "Sender" : "Receiver";
                    const handleChangeFn = isSenderMode
                      ? handleSenderChange
                      : handleReceiverChange;
                    const handleShippingChangeFn = isSenderMode
                      ? handleSenderShippingChange
                      : handleReceiverShippingChange;
                    const addShippingFn = isSenderMode
                      ? addSenderShipping
                      : addReceiverShipping;
                    const duplicateShippingFn = isSenderMode
                      ? duplicateSenderShipping
                      : duplicateReceiverShipping;
                    const removeShippingFn = isSenderMode
                      ? removeSenderShipping
                      : removeReceiverShipping;
                    const listKey = isSenderMode ? "senders" : "receivers";
                    const duplicateRecFn = isSenderMode
                      ? duplicateSender
                      : duplicateReceiver;
                    const removeRecFn = isSenderMode
                      ? removeSender
                      : removeReceiver;
                    const updateNestedArray = (
                      indices,
                      field,
                      value,
                      isSender = true,
                    ) => {
                      const key = isSender ? "senders" : "receivers";
                      setFormData((prev) => ({
                        ...prev,
                        [key]: prev[key].map((item, ii) => {
                          if (ii !== indices[0]) return item;
                          return {
                            ...item,
                            shippingDetails: (item.shippingDetails || []).map(
                              (sd, jj) => {
                                if (jj !== indices[1]) return sd;
                                return {
                                  ...sd,
                                  containerDetails: (
                                    sd.containerDetails || []
                                  ).map((cd, kk) => {
                                    if (kk !== indices[2]) return cd;
                                    return { ...cd, [field]: value };
                                  }),
                                };
                              },
                            ),
                          };
                        }),
                      }));
                    };
                    const handleSenderContainerDetailChange =
                      (index, shippingIndex, containerIndex, field) =>
                      (eventOrValue) => {
                        const value = eventOrValue.target
                          ? eventOrValue.target.value
                          : eventOrValue;
                        updateNestedArray(
                          [index, shippingIndex, containerIndex],
                          field,
                          value,
                          true,
                        );
                      };
                    const handleReceiverContainerDetailChange =
                      (index, shippingIndex, containerIndex, field) =>
                      (eventOrValue) => {
                        const value = eventOrValue.target
                          ? eventOrValue.target.value
                          : eventOrValue;
                        updateNestedArray(
                          [index, shippingIndex, containerIndex],
                          field,
                          value,
                          false,
                        );
                      };

                    const renderRecForm = (rec, i) => {
                      const recDisabledPrefix = isSenderMode
                        ? `senders[${i}]`
                        : `receivers[${i}]`;
                      const emptySd = {
                        pickupLocation: "",
                        category: "",
                        subcategory: "",
                        type: "",
                        weight: "",
                        totalNumber: "",
                        deliveryAddress: "",
                        status: "",
                        containerDetails: [],
                        itemRef: `ORDER-ITEM-REF-${i + 1}-${Date.now()}`,
                      };
                      const addShippingWithValues = (
                        recIndex,
                        sdFields,
                        containerFields = null,
                      ) => {
                        const key = listKey;
                        setFormData((prev) => ({
                          ...prev,
                          [key]: prev[key].map((item, ii) => {
                            if (ii !== recIndex) return item;
                            const newSd = { ...emptySd, ...sdFields };
                            if (containerFields) {
                              newSd.containerDetails = [
                                {
                                  ...emptySd.containerDetails[0],
                                  ...containerFields,
                                },
                              ];
                            } else {
                              newSd.containerDetails = [
                                ...emptySd.containerDetails,
                              ];
                            }
                            return {
                              ...item,
                              shippingDetails: [
                                ...(item.shippingDetails || []),
                                newSd,
                              ],
                            };
                          }),
                        }));
                      };

                      const handleEmptySdChange = (field, value) => {
                        const sdFields = { [field]: value };
                        let containerFields = null;
                        addShippingWithValues(i, sdFields, containerFields);
                      };
                      const handleShippingChangeWithAutoFill =
                        (recIndex, shipIndex, field) => (e) => {
                          if (field !== "totalNumber" && field !== "weight") {
                            handleShippingChangeFn(
                              recIndex,
                              shipIndex,
                              field,
                            )(e);
                            return;
                          }
                          const value = e.target.value;
                          const key = listKey;
                          setFormData((prev) => ({
                            ...prev,
                            [key]: prev[key].map((item, ii) => {
                              if (ii !== recIndex) return item;
                              return {
                                ...item,
                                shippingDetails: item.shippingDetails.map(
                                  (sd, jj) => {
                                    if (jj !== shipIndex) return sd;
                                    return {
                                      ...sd,
                                      [field]: value,
                                    };
                                  },
                                ),
                              };
                            }),
                          }));
                        };

                      const handleContainerDetailChange =
                        (shippingIndex, containerIndex, field) => (value) => {
                          const changeFn = isSenderMode
                            ? handleSenderContainerDetailChange
                            : handleReceiverContainerDetailChange;
                          changeFn(
                            i,
                            shippingIndex,
                            containerIndex,
                            field,
                          )(value);
                        };
                      const nameField = isSenderMode
                        ? "senderName"
                        : "receiverName";
                      const getCid = (cont) =>
                        cont
                          ? typeof cont === "object"
                            ? cont.cid
                            : cont
                          : null;
                      const globalSelectedCids = currentList.flatMap((r) =>
                        (r.shippingDetails || []).flatMap((sd) =>
                          (sd.containerDetails || [])
                            .map((cd) => getCid(cd.container))
                            .filter(Boolean),
                        ),
                      );
                      containers.filter(
                        (c) => !globalSelectedCids.includes(c.cid),
                      );
                      const autocompleteEquality = (option, value) => {
                        const valueCid = value
                          ? typeof value === "object"
                            ? value.cid
                            : value
                          : null;
                        return option.cid === valueCid;
                      };
                      const handleNameChange = (event, newValue) => {
                        if (typeof newValue === "string") {
                          handleChangeFn(
                            i,
                            nameField,
                          )({ target: { value: newValue } });
                        } else if (newValue) {
                          handleSelect(event, newValue);
                        } else {
                          handlePartyCleared(
                            isSenderMode ? "sender" : "receiver",
                            listKey,
                            i,
                          );
                          const fieldMap = isSenderMode
                            ? {
                                senderName: "",
                                senderContact: "",
                                senderAddress: "",
                                senderEmail: "",
                                senderRef: "",
                                senderRemarks: "",
                                senderMarksNumber: "",
                              }
                            : {
                                receiverName: "",
                                receiverContact: "",
                                receiverAddress: "",
                                receiverEmail: "",
                                receiverRef: "",
                                receiverRemarks: "",
                                receiverMarksNumber: "",
                              };
                          Object.entries(fieldMap).forEach(
                            ([formKey, value]) => {
                              handleChangeFn(i, formKey)({ target: { value } });
                            },
                          );
                          handleChangeFn(
                            i,
                            "selectedSenderOwner",
                          )({ target: { value: "" } });
                        }
                      };
                      const handleSelect = (event, value) => {
                        if (value && typeof value !== "string") {
                          const fieldMap = isSenderMode
                            ? {
                                senderName: value.contact_name || "",
                                senderContact:
                                  value.primary_phone ||
                                  value.phone_number ||
                                  value.contact ||
                                  "",
                                senderAddress:
                                  value.address || value.zoho_notes || "",
                                senderEmail: value.email || "",
                                senderRef: value.zoho_id || value.ref || "",
                                senderRemarks: value.system_notes || "",
                              }
                            : {
                                receiverName: value.contact_name || "",
                                receiverContact:
                                  value.primary_phone ||
                                  value.phone_number ||
                                  value.contact ||
                                  "",
                                receiverAddress:
                                  value.address || value.zoho_notes || "",
                                receiverEmail: value.email || "",
                                receiverRef: value.zoho_id || value.ref || "",
                                receiverRemarks: value.system_notes || "",
                              };
                          Object.entries(fieldMap).forEach(
                            ([formKey, dbValue]) => {
                              handleChangeFn(
                                i,
                                formKey,
                              )({ target: { value: dbValue } });
                            },
                          );
                          const ownerId = value.zoho_id || value.id;
                          handleChangeFn(
                            i,
                            "selectedSenderOwner",
                          )({
                            target: { value: ownerId },
                          });
                          handlePartyPicked(
                            isSenderMode ? "sender" : "receiver",
                            listKey,
                            i,
                            value.zoho_id || value.ref || "",
                          );
                        }
                      };
                      const calculateSumAssignTotalBox = (sd) => {
                        return (sd.containerDetails || []).reduce(
                          (sum, cd) =>
                            sum +
                            Number(
                              cd.assign_total_box ??
                                cd.assignTotalBox ??
                                cd.total_number ??
                                cd.totalNumber ??
                                0,
                            ),
                          0,
                        );
                      };

                      const calculateSumAssignWeight = (sd) => {
                        return (sd.containerDetails || []).reduce(
                          (sum, cd) =>
                            sum +
                            Number(cd.assign_weight ?? cd.assignWeight ?? 0),
                          0,
                        );
                      };
                      const renderShippingSection = () => (
                        <Stack spacing={2}>
                          <Typography
                            variant="subtitle1"
                            color="primary"
                            fontWeight={"bold"}
                            mb={1}
                          >
                            Shipping Details
                          </Typography>
                          <Box
                            sx={{
                              display: "flex",
                              flexDirection: { xs: "column", sm: "row" },
                              gap: 2,
                              alignItems: "stretch",
                            }}
                          >
                            <CustomTextField
                              label="ETA"
                              type="date"
                              value={rec.eta || ""}
                              onChange={(e) => handleChangeFn(i, "eta")(e)}
                              InputLabelProps={{ shrink: true }}
                              error={!!errors[`${listKey}[${i}].eta`]}
                              helperText={errors[`${listKey}[${i}].eta`]}
                            />
                            <CustomTextField
                              label="ETD"
                              type="date"
                              value={rec.etd || ""}
                              onChange={(e) => handleChangeFn(i, "etd")(e)}
                              InputLabelProps={{ shrink: true }}
                              error={!!errors[`${listKey}[${i}].etd`]}
                              helperText={errors[`${listKey}[${i}].etd`]}
                            />
                          </Box>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={rec.sendEmailNotification !== false}
                                onChange={(e) =>
                                  handleChangeFn(
                                    i,
                                    "sendEmailNotification",
                                  )({ target: { value: e.target.checked } })
                                }
                                disabled={isFieldDisabled(
                                  `${recDisabledPrefix}.sendEmailNotification`,
                                )}
                              />
                            }
                            label={`Send email notification to this ${typePrefix} for this order`}
                          />
                          {(rec.shippingDetails || []).length === 0 ? (
                            <ReceiverPickupSection
                              categories={categories}
                              categorySubMap={categorySubMap}
                              duplicateShippingFn={duplicateShippingFn}
                              emptySd={emptySd}
                              errors={errors}
                              handleEmptySdChange={handleEmptySdChange}
                              i={i}
                              isFieldDisabled={isFieldDisabled}
                              listKey={listKey}
                              recDisabledPrefix={recDisabledPrefix}
                              removeShippingFn={removeShippingFn}
                              statuses={statuses}
                            />
                          ) : (
                            (rec.shippingDetails || []).map((sd, j) => {
                              const hasContainers =
                                (sd.containerDetails || []).length > 0;
                              return (
                                <Box
                                  key={j}
                                  sx={{
                                    p: 1.5,
                                    border: 1,
                                    borderColor: "divider",
                                    borderRadius: 1,
                                  }}
                                >
                                  <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="center"
                                    mb={1}
                                  >
                                    <Typography
                                      variant="body2"
                                      color="primary"
                                      fontWeight="bold"
                                    >
                                      Shipping Detail {j + 1}
                                    </Typography>
                                    <Stack direction="row" spacing={1}>
                                      <IconButton
                                        onClick={() =>
                                          duplicateShippingFn(i, j)
                                        }
                                        size="small"
                                        title="Duplicate"
                                        color="primary"
                                      >
                                        <ContentCopyIcon />
                                      </IconButton>
                                      {(rec.shippingDetails || []).length >
                                        1 && (
                                        <IconButton
                                          onClick={() => removeShippingFn(i, j)}
                                          size="small"
                                          title="Delete"
                                          color="error"
                                        >
                                          <DeleteIcon />
                                        </IconButton>
                                      )}
                                    </Stack>
                                  </Stack>
                                  <Stack spacing={1.5}>
                                    <Box
                                      sx={{
                                        display: "flex",
                                        flexDirection: {
                                          xs: "column",
                                          sm: "row",
                                        },
                                        gap: 2,
                                        alignItems: "stretch",
                                      }}
                                    >
                                      <CustomTextField
                                        label="Pickup Location"
                                        value={sd.pickupLocation || ""}
                                        onChange={(e) =>
                                          handleShippingChangeFn(
                                            i,
                                            j,
                                            "pickupLocation",
                                          )(e)
                                        }
                                        error={
                                          !!errors[
                                            `${listKey}[${i}].shippingDetails[${j}].pickupLocation`
                                          ]
                                        }
                                        helperText={
                                          errors[
                                            `${listKey}[${i}].shippingDetails[${j}].pickupLocation`
                                          ]
                                        }
                                      />
                                      <CustomTextField
                                        label="Delivery Address"
                                        value={sd.deliveryAddress || ""}
                                        onChange={(e) =>
                                          handleShippingChangeFn(
                                            i,
                                            j,
                                            "deliveryAddress",
                                          )(e)
                                        }
                                        error={
                                          !!errors[
                                            `${listKey}[${i}].shippingDetails[${j}].deliveryAddress`
                                          ]
                                        }
                                        helperText={
                                          errors[
                                            `${listKey}[${i}].shippingDetails[${j}].deliveryAddress`
                                          ]
                                        }
                                        fullWidth
                                      />
                                    </Box>
                                    <ItemCategoryFields
                                      categories={categories}
                                      categorySubMap={categorySubMap}
                                      errors={errors}
                                      handleShippingChangeFn={
                                        handleShippingChangeFn
                                      }
                                      handleShippingChangeWithAutoFill={
                                        handleShippingChangeWithAutoFill
                                      }
                                      i={i}
                                      j={j}
                                      listKey={listKey}
                                      sd={sd}
                                    />
                                    <Box
                                      sx={{
                                        display: "flex",
                                        flexDirection: {
                                          xs: "column",
                                          sm: "row",
                                        },
                                        gap: 2,
                                        alignItems: "stretch",
                                      }}
                                    >
                                      <CustomSelect
                                        label="Shippment Status"
                                        value={sd.status || rec.status || ""}
                                        onChange={(e) =>
                                          handleShippingChangeFn(
                                            i,
                                            j,
                                            "status",
                                          )(e)
                                        }
                                        error={
                                          !!errors[
                                            `${listKey}[${i}].shippingDetails[${j}].status`
                                          ]
                                        }
                                        helperText={
                                          errors[
                                            `${listKey}[${i}].shippingDetails[${j}].status`
                                          ]
                                        }
                                        renderValue={(selected) =>
                                          selected || "Select Status"
                                        }
                                        disabled={isEditMode}
                                      >
                                        <MenuItem value="">
                                          Select Status
                                        </MenuItem>
                                        {statuses.map((s) => (
                                          <MenuItem
                                            key={s.id}
                                            value={s.order_status}
                                          >
                                            {s.order_status}
                                          </MenuItem>
                                        ))}
                                      </CustomSelect>
                                    </Box>
                                    {!hasContainers ? (
                                      <Typography
                                        variant="body2"
                                        color="primary"
                                        fontWeight="bold"
                                        my={4}
                                        textAlign="center"
                                      >
                                        No Contianer Assigned
                                      </Typography>
                                    ) : (
                                      <>
                                        <ContainerDetailsSection
                                          autocompleteEquality={
                                            autocompleteEquality
                                          }
                                          calculateSumAssignTotalBox={
                                            calculateSumAssignTotalBox
                                          }
                                          calculateSumAssignWeight={
                                            calculateSumAssignWeight
                                          }
                                          containers={containers}
                                          errors={errors}
                                          globalSelectedCids={
                                            globalSelectedCids
                                          }
                                          handleContainerDetailChange={
                                            handleContainerDetailChange
                                          }
                                          i={i}
                                          j={j}
                                          listKey={listKey}
                                          sd={sd}
                                          statuses={statuses}
                                        />
                                      </>
                                    )}
                                  </Stack>
                                </Box>
                              );
                            })
                          )}
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ justifyContent: "space-between" }}
                          >
                            <Button
                              variant="outlined"
                              startIcon={<AddIcon />}
                              onClick={() => addShippingFn(i)}
                            >
                              Add Shipping Detail
                            </Button>
                          </Stack>
                        </Stack>
                      );
                      return (
                        <Box
                          key={i}
                          sx={{
                            p: 2,
                            border: 1,
                            borderColor: "divider",
                            borderRadius: 2,
                          }}
                        >
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            mb={1}
                          >
                            <Typography
                              variant="subtitle1"
                              color="primary"
                              fontWeight={"bold"}
                            >
                              {typePrefix} {i + 1}
                            </Typography>
                            <Stack direction="row" spacing={1}>
                              <IconButton
                                onClick={() => duplicateRecFn(i)}
                                size="small"
                                title="Duplicate"
                                color="primary"
                              >
                                <ContentCopyIcon />
                              </IconButton>
                              {currentList.length > 1 && (
                                <IconButton
                                  onClick={() => removeRecFn(rec)}
                                  size="small"
                                  title="Delete"
                                  color="error"
                                >
                                  <DeleteIcon />
                                </IconButton>
                              )}
                            </Stack>
                          </Stack>
                          {rec.validationWarnings && (
                            <Alert severity="warning" sx={{ mb: 2 }}>
                              {Object.entries(rec.validationWarnings)
                                .map(
                                  ([key, msg]) =>
                                    `${snakeToCamel(key)
                                      .replace(/([A-Z])/g, " $1")
                                      .trim()}: ${msg}`,
                                )
                                .join("; ")}
                            </Alert>
                          )}
                          <PartyDetailsFields
                            errors={errors}
                            handleChangeFn={handleChangeFn}
                            handleNameChange={handleNameChange}
                            i={i}
                            isFieldDisabled={isFieldDisabled}
                            isLoading={isLoading}
                            isSenderMode={isSenderMode}
                            listKey={listKey}
                            nameField={nameField}
                            customers={customers}
                            rec={rec}
                            recDisabledPrefix={recDisabledPrefix}
                            typePrefix={typePrefix}
                          />
                          <Box
                            sx={{
                              display: "flex",
                              py: 2,
                              flexDirection: { xs: "column", sm: "row" },
                              gap: 2,
                              alignItems: "stretch",
                            }}
                          >
                            <CustomTextField
                              label={`${typePrefix} Address`}
                              value={
                                isSenderMode
                                  ? rec.senderAddress
                                  : rec.receiverAddress
                              }
                              onChange={handleChangeFn(
                                i,
                                isSenderMode
                                  ? "senderAddress"
                                  : "receiverAddress",
                              )}
                              error={
                                !!errors[
                                  `${listKey}[${i}].${isSenderMode ? "senderAddress" : "receiverAddress"}`
                                ]
                              }
                              helperText={
                                errors[
                                  `${listKey}[${i}].${isSenderMode ? "senderAddress" : "receiverAddress"}`
                                ]
                              }
                              disabled={isFieldDisabled(
                                `${recDisabledPrefix}.${isSenderMode ? "senderAddress" : "receiverAddress"}`,
                              )}
                            />
                            <CustomTextField
                              label={`${typePrefix} Email`}
                              value={
                                isSenderMode
                                  ? rec.senderEmail
                                  : rec.receiverEmail
                              }
                              onChange={handleChangeFn(
                                i,
                                isSenderMode ? "senderEmail" : "receiverEmail",
                              )}
                              error={
                                !!errors[
                                  `${listKey}[${i}].${isSenderMode ? "senderEmail" : "receiverEmail"}`
                                ]
                              }
                              helperText={
                                errors[
                                  `${listKey}[${i}].${isSenderMode ? "senderEmail" : "receiverEmail"}`
                                ]
                              }
                              disabled={isFieldDisabled(
                                `${recDisabledPrefix}.${isSenderMode ? "senderEmail" : "receiverEmail"}`,
                              )}
                            />
                          </Box>
                          <Box
                            sx={{
                              display: "flex",
                              py: 2,
                              flexDirection: { xs: "column", sm: "row" },
                              gap: 2,
                              alignItems: "stretch",
                            }}
                          >
                            <CustomTextField
                              label={`${typePrefix} Marks & Number`}
                              value={
                                isSenderMode
                                  ? rec.senderMarksNumber
                                  : rec.receiverMarksNumber
                              }
                              onChange={handleChangeFn(
                                i,
                                isSenderMode
                                  ? "senderMarksNumber"
                                  : "receiverMarksNumber",
                              )}
                              error={
                                !!errors[
                                  `${listKey}[${i}].${isSenderMode ? "senderMarksNumber" : "receiverMarksNumber"}`
                                ]
                              }
                              helperText={
                                errors[
                                  `${listKey}[${i}].${isSenderMode ? "senderMarksNumber" : "receiverMarksNumber"}`
                                ]
                              }
                              disabled={isFieldDisabled(
                                `${recDisabledPrefix}.${isSenderMode ? "senderMarksNumber" : "receiverMarksNumber"}`,
                              )}
                              fullWidth
                            />
                            <Box
                              sx={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 1.5,
                                flex: 1,
                                minWidth: 0,
                              }}
                            >
                              <CustomTextField
                                label="Remarks"
                                value={rec.remarks || ""}
                                onChange={handleChangeFn(i, "remarks")}
                                multiline
                                rows={3}
                                fullWidth
                                disabled={isFieldDisabled(
                                  `${recDisabledPrefix}.remarks`,
                                )}
                              />
                              <ZohoNotesView
                                notes={
                                  rec[
                                    `${isSenderMode ? "sender" : "receiver"}ZohoNotes`
                                  ]
                                }
                                loading={
                                  !!rec[
                                    `${isSenderMode ? "sender" : "receiver"}IdsLoading`
                                  ]
                                }
                              />
                            </Box>
                          </Box>
                          {renderShippingSection()}
                        </Box>
                      );
                    };
                    const emptyRec = {
                      [isSenderMode ? "senderName" : "receiverName"]: "",
                      [isSenderMode ? "senderContact" : "receiverContact"]: "",
                      [isSenderMode ? "senderAddress" : "receiverAddress"]: "",
                      [isSenderMode ? "senderEmail" : "receiverEmail"]: "",
                      [isSenderMode
                        ? "senderMarksNumber"
                        : "receiverMarksNumber"]: "",
                      eta: "",
                      etd: "",
                      shippingLine: "",
                      shippingDetails: [],
                    };
                    if (currentList.length === 0) {
                      const emptyI = 0;
                      return renderRecForm(emptyRec, emptyI);
                    } else {
                      return currentList.map((rec, i) => renderRecForm(rec, i));
                    }
                  })()}
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={
                      formData.senderType === "receiver"
                        ? addSender
                        : addReceiver
                    }
                    sx={{ alignSelf: "flex-start" }}
                  >
                    {formData.senderType === "receiver"
                      ? "Add Sender"
                      : "Add Receiver"}
                  </Button>
                </Stack>
              </AccordionDetails>
            </Accordion>
            <DropOffPanel
              addNewDropOffEntry={addNewDropOffEntry}
              companies={companies}
              expanded={expanded}
              formData={formData}
              handleAccordionChange={handleAccordionChange}
              handleChange={handleChange}
              removeDropOffEntry={removeDropOffEntry}
              setFormData={setFormData}
              updateDropOffField={updateDropOffField}
            />
            <SummaryPanel
              expanded={expanded}
              filterPlaces={filterPlaces}
              firstPanel2Item={firstPanel2Item}
              formData={formData}
              handleAccordionChange={handleAccordionChange}
              ownerName={ownerName}
            />
            <AttachmentsPanel
              expanded={expanded}
              formData={formData}
              handleAccordionChange={handleAccordionChange}
              handleFileUpload={handleFileUpload}
              openPreview={openPreview}
              setFormData={setFormData}
            />
          </Stack>
          <Stack
            direction="row"
            justifyContent="flex-end"
            gap={2}
            mt={4}
            pt={3}
            borderTop="1px solid #e0e0e0"
          >
            <Button
              onClick={() => generateReceiptPDF(selectedOrder)}
              variant="outlined"
              size="small"
              startIcon={<DownloadIcon />}
              sx={{ borderRadius: 2, borderColor: "#F58220", color: "#F58220" }}
            >
              Print Consignment Manifest
            </Button>
          </Stack>
        </Box>
      </Paper>
      <PreviewDialog
        closePreview={closePreview}
        previewMime={previewMime}
        previewName={previewName}
        previewOpen={previewOpen}
        previewSrc={previewSrc}
      />
      <ImportDialog
        closeImportModal={closeImportModal}
        handleImportDetails={handleImportDetails}
        importForms={importForms}
        importLoading={importLoading}
        importModalOpen={importModalOpen}
        openPreview={openPreview}
        selectedImportId={selectedImportId}
        setSelectedImportId={setSelectedImportId}
      />
    </>
  );
};

export default OrderForm;
