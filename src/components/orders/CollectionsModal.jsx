import { useState, useEffect, useMemo, useContext } from "react";
import dayjs from "dayjs";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Stack,
  Button,
  IconButton,
  TextField,
  MenuItem,
  Select,
  FormControl,
  FormControlLabel,
  InputLabel,
  Checkbox,
  Grid,
  Chip,
  Divider,
  Tooltip,
  LinearProgress,
  CircularProgress,
  Skeleton,
  Alert,
} from "@mui/material";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import ReportProblemIcon from "@mui/icons-material/ReportProblemOutlined";
import { useNavigate } from "react-router-dom";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DownloadIcon from "@mui/icons-material/Download";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SyncIcon from "@mui/icons-material/Sync";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CreateInvoiceModal from "./CreateInvoiceModal";
import { toast } from "react-toastify";
import { api } from "../../api";
import { generateGatepassPDF } from "../../documents/gatepassGenerator";
import { AppContext } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import { pdfDocToPngBlob } from "../../lib/pdfToPng";

const triggerDownload = (href, filename) => {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

const downloadFromUrl = async (url, filename) => {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    triggerDownload(objectUrl, filename);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch {
    window.open(url, "_blank");
  }
};

const fmtDMY = (v) => {
  if (!v) return "—";
  const s = String(v);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s)
    ? new Date(`${s}T00:00:00`)
    : new Date(v);
  return isNaN(d.getTime())
    ? "—"
    : d
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-");
};

const fmtDT = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
};

const overdueDaysSince = (rfd) => {
  if (!rfd) return null;
  const n = dayjs().startOf("day").diff(dayjs(rfd).startOf("day"), "day") + 1;
  // 3 days are free: day 4 after RFD is "overdue by 1 day"
  return n > 3 ? n - 3 : null;
};

// Part shipments: the Zoho order number is the form number + a letter
// (A, B, ...). Each part is matched to items through its consignment number.
const consKey = (v) =>
  String(v ?? "")
    .trim()
    .replace(/^c(?=\d)/i, "")
    .toLowerCase();

const itemReleaseState = (
  parts,
  itemConsignments,
  { approved = false, receiverPaid = false, strict = false } = {},
) => {
  if (approved && !strict) return { ok: true };
  const perPart = (parts || []).some((p) => p.part);
  if (!perPart) {
    return receiverPaid
      ? { ok: true }
      : { ok: false, reason: "Payment pending" };
  }
  const keys = (itemConsignments || []).map(consKey).filter(Boolean);
  const hit = parts.filter((p) =>
    (p.consignments || []).some((c) => keys.includes(consKey(c))),
  );
  const applicable = hit.length
    ? hit
    : parts.filter((p) => !(p.consignments || []).length);
  if (!applicable.length) {
    return { ok: false, reason: "No invoice for this shipment yet" };
  }
  const bad = applicable.filter((p) => p.status !== "paid");
  return bad.length
    ? {
        ok: false,
        reason: `Part ${bad.map((p) => p.part || "–").join(", ")} not paid`,
      }
    : { ok: true };
};

const MARK_OK_STATUSES = ["Ready for Delivery", "Shipment Delivered"];
// Same rule for creating a collection: only Ready for Delivery / Shipment Delivered items
const isCollectableStatus = (status) => MARK_OK_STATUSES.includes(status);
const remainingOf = (i) =>
  Math.max(0, parseInt(i?.remainingQty ?? i?.totalNumber ?? 0, 10) || 0);
const splitContainersOf = (item) =>
  (item?.containerDetails?.length || 0) > 1 ? item.containerDetails : [];
const containerStatusOf = (cd) => cd?.item_status || "Created";
const collectionRowsOf = (item) => {
  const split = splitContainersOf(item);
  if (!split.length) {
    return [
      {
        key: item.itemRef,
        item,
        containerId: null,
        containerNumber: null,
        status: item.status,
        eta: item.eta,
        total: parseInt(item.totalNumber || 0, 10),
        delivered: parseInt(item.deliveredQty || 0, 10),
        remaining: remainingOf(item),
      },
    ];
  }
  return split.map((cd) => ({
    key: `${item.itemRef}::${cd.container?.cid}`,
    item,
    containerId: cd.container?.cid ?? null,
    containerNumber: cd.container?.container_number || "N/A",
    status: containerStatusOf(cd),
    eta: cd.eta,
    total: parseInt(cd.assign_total_box || 0, 10),
    delivered: Number(cd.delivered_qty) || 0,
    remaining: Math.max(0, Number(cd.remaining_qty) || 0),
  }));
};
const isItemCollectable = (item) => {
  const rows = collectionRowsOf(item);
  return rows.length > 1
    ? rows.some((r) => r.remaining > 0 && isCollectableStatus(r.status))
    : isCollectableStatus(item?.status);
};
const collectableQtyOf = (item) => {
  const rows = collectionRowsOf(item);
  return rows.length > 1
    ? rows
        .filter((r) => isCollectableStatus(r.status))
        .reduce((a, r) => a + r.remaining, 0)
    : remainingOf(item);
};

const emptyCollection = (idx) => ({
  _key: `c-${Date.now()}-${idx}`,
  collectionMethod: "",
  collectionScope: "Partial",
  qtyDelivered: "",
  receiverId: "",
  driverId: "",
  clientReceiverId: "",
  clientReceiverMobile: "",
  plateNo: "",
  deliveryDate: "",
  status: false,
  paymentApproved: false,
  gatepassFiles: [],
  items: {},
});

const CollectionsModal = ({ open, onClose, order, getPlaceName, onSave }) => {
  const { drivers, driverTrucks } = useContext(AppContext);
  const { isSuperAdmin, isAdmin, isManager } = useAuth();
  const canApprove = isSuperAdmin() || isAdmin() || isManager();
  const [collections, setCollections] = useState([emptyCollection(1)]);
  const [saving, setSaving] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceTarget, setInvoiceTarget] = useState(null);
  const [payments, setPayments] = useState(null);
  const [approvals, setApprovals] = useState({});
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [invoicesLoading, setInvoicesLoading] = useState(true);
  const [paymentMeta, setPaymentMeta] = useState({});
  const [lastSync, setLastSync] = useState(null);
  const [billingInvoices, setBillingInvoices] = useState([]);
  const [receiverParts, setReceiverParts] = useState({});
  const [confirm, setConfirm] = useState(null); // { mode: "create" | "full" }
  const [remarks, setRemarks] = useState("");
  const [confirmBusy, setConfirmBusy] = useState(false);
  const isPaid = (receiverId) => payments?.[receiverId] === "paid";
  const isApproved = (receiverId) => approvals?.[receiverId]?.approved === true;
  const canRelease = (receiverId) =>
    isPaid(receiverId) || isApproved(receiverId);
  const isPerPart = (receiverId) =>
    (receiverParts?.[receiverId] || []).some((p) => p.part);
  const isPartial = (receiverId) => payments?.[receiverId] === "partially_paid";
  const needsApproval = (receiverId) =>
    isPartial(receiverId) && !isApproved(receiverId);
  const itemRelease = (receiverId, item, strict = false) => {
    const st = itemReleaseState(
      receiverParts?.[receiverId] || [],
      (item?.containerDetails || []).map((cd) => cd.consignment_number),
      {
        approved: isApproved(receiverId),
        receiverPaid: isPaid(receiverId),
        strict,
      },
    );
    // partially paid receivers can be selected, but need approval to save
    if (!st.ok && !strict && isPartial(receiverId))
      return { ok: true, needsApproval: true };
    return st;
  };
  // "Fully Collected" is stricter: partially paid receivers must be approved first
  const fullRelease = (receiverId, item) =>
    itemReleaseState(
      receiverParts?.[receiverId] || [],
      (item?.containerDetails || []).map((cd) => cd.consignment_number),
      {
        approved: isApproved(receiverId),
        receiverPaid: isPaid(receiverId),
      },
    );
  // can anything be collected for this receiver at all?
  const receiverHasReleasable = (r) =>
    isPartial(r.id) ||
    (isPerPart(r.id)
      ? (r.shippingdetails || []).some((i) => itemRelease(r.id, i).ok)
      : canRelease(r.id));

  const getDriverTrucks = (driver) =>
    driverTrucks.filter((t) => t.driver_id === driver.id);

  const addDraftGatepass = (collectionKey, gpData) => {
    setCollections((prev) =>
      prev.map((c) =>
        c._key === collectionKey
          ? { ...c, gatepasses: [...c.gatepasses, gpData] }
          : c,
      ),
    );
  };

  const removeDraftGatepass = (collectionKey, idx) => {
    setCollections((prev) =>
      prev.map((c) => {
        if (c._key !== collectionKey) return c;
        const gatepasses = [...c.gatepasses];
        gatepasses.splice(idx, 1);
        return { ...c, gatepasses };
      }),
    );
  };

  useEffect(() => {
    if (open) {
      setCollections([emptyCollection(1)]);
    }
  }, [open, order?.id]);

  useEffect(() => {
    if (!open) {
      setPayments(null);
      setInvoicesLoading(true);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !order?.id) return;
    let active = true;

    const loadPayments = async () => {
      setPayments(null);
      setApprovals({});
      setPaymentMeta({});
      setReceiverParts({});
      setLastSync(null);
      try {
        const { data } = await api.get(
          `/api/zoho-invoice/order/${order.id}/payment-status`,
        );
        if (!active) return;
        setPayments(data.receiverPayments || {});
        setApprovals(data.receiverApprovals || {});
        setPaymentMeta(data.receiverPaymentMeta || {});
        setReceiverParts(data.receiverParts || {});
        setLastSync(data.lastSync || null);
      } catch {
        if (!active) return;
        setPayments({});
        toast.error("Failed to verify payment status.");
      }
    };

    loadPayments();
    return () => {
      active = false;
    };
  }, [open, order?.id]);

  // silent: background refresh (e.g. after a Zoho sync) without the full-screen loader
  const loadInvoices = async ({ silent = false } = {}) => {
    if (!order?.id) return;
    if (!silent) setInvoicesLoading(true);
    try {
      const { data } = await api.get(
        `/api/zoho-invoice/order/${order.id}/billing`,
        { params: { invoicesOnly: 1 } },
      );
      setBillingInvoices(data?.row?.invoices || []);
    } catch {
      setBillingInvoices([]);
    } finally {
      setInvoicesLoading(false);
    }
  };

  useEffect(() => {
    if (open && order?.id) loadInvoices();
    else setBillingInvoices([]);
  }, [open, order?.id]);

  if (!order) return null;

  const receivers = order.receivers || [];

  const allItems = receivers.flatMap((r) => r.shippingdetails || []);
  const orderTotalQty = allItems.reduce(
    (s, i) => s + (Number(i.totalNumber) || 0),
    0,
  );
  const orderTotalWeight = allItems.reduce(
    (s, i) => s + (Number(i.weight) || 0),
    0,
  );

  const itemsDelivered = allItems.reduce(
    (s, i) => s + (Number(i.deliveredQty) || 0),
    0,
  );
  const collectedQty = Math.min(
    Math.max(Number(order.order_qty_delivered) || 0, itemsDelivered),
    orderTotalQty,
  );
  const collectedPct =
    orderTotalQty > 0 ? Math.round((collectedQty / orderTotalQty) * 100) : 0;
  const remainingQty = Math.max(0, orderTotalQty - collectedQty);

  const rfdDate = (() => {
    if (order.rfd_date) return order.rfd_date;
    if (!allItems.length || allItems.some((i) => !i.rfdDate)) return null;
    return new Date(
      Math.max(...allItems.map((i) => new Date(i.rfdDate).getTime())),
    );
  })();
  const hasOverdueInvoice = billingInvoices.some((d) => d.status === "overdue");
  const rfdOverdueDays = hasOverdueInvoice ? overdueDaysSince(rfdDate) : null;

  const markStates = receivers.map((r) => {
    const open = (r.shippingdetails || []).filter((i) => remainingOf(i) > 0);
    const releasable =
      open.length > 0 && open.every((i) => fullRelease(r.id, i).ok);
    const statusOk = open.length > 0 && open.every((i) => isItemCollectable(i));
    return {
      r,
      open,
      releasable,
      statusOk,
      eligible: releasable && statusOk,
    };
  });
  const markEligible = markStates.filter((m) => m.eligible);
  const markQty = markEligible.reduce(
    (s, m) => s + m.open.reduce((a, i) => a + remainingOf(i), 0),
    0,
  );
  // everything the modal needs from Zoho / billing is in
  const dataLoading = payments === null || invoicesLoading;

  const markDisabledReason = (() => {
    if (payments === null) return "Checking payment status…";
    if (remainingQty === 0) return "Everything is already collected";
    if (markEligible.length > 0) return "";
    if (!markStates.some((m) => m.releasable))
      return "Needs full payment or manager approval";
    return "Items must be Ready for Delivery or Shipment Delivered";
  })();

  const openCreateConfirm = () => {
    const items = collections.map((c) =>
      Object.entries(c.items).filter(
        ([, v]) => v.checked && Number(v.qtyDelivered) > 0,
      ),
    );
    if (!items.some((arr) => arr.length > 0)) {
      toast.error(
        "Select at least one item with a delivered quantity greater than 0.",
      );
      return;
    }
    if (collections.some((c) => !c.receiverId)) {
      toast.error("Select a receiver for every collection.");
      return;
    }
    setConfirm({ mode: "create" });
  };

  const openFullConfirm = () => {
    setRemarks("");
    setConfirm({ mode: "full" });
  };

  // what the open confirmation is about
  const confirmRows = !confirm
    ? []
    : confirm.mode === "full"
      ? markEligible.map((m) => ({
          id: m.r.id,
          name: m.r.receiver_name || "Unnamed Receiver",
          lines: m.open.length,
          qty: m.open.reduce((a, i) => a + collectableQtyOf(i), 0),
        }))
      : collections
          .filter((c) => c.receiverId)
          .map((c) => {
            const picked = Object.values(c.items).filter(
              (v) => v.checked && Number(v.qtyDelivered) > 0,
            );
            return {
              id: c.receiverId,
              name:
                receivers.find((r) => r.id === c.receiverId)?.receiver_name ||
                "Unnamed Receiver",
              lines: picked.length,
              qty: picked.reduce((a, v) => a + Number(v.qtyDelivered), 0),
            };
          });
  const approvalIds = [
    ...new Set(confirmRows.map((r) => r.id).filter(needsApproval)),
  ];

  const runConfirm = async () => {
    setConfirmBusy(true);
    try {
      if (approvalIds.length) {
        if (!canApprove) {
          toast.error("An admin or manager must approve this release first.");
          return;
        }
        for (const rid of approvalIds) {
          const { data } = await api.patch(
            `/api/zoho-invoice/order/${order.id}/receiver/${rid}/payment-approval`,
            { approved: true },
          );
          setApprovals((prev) => ({ ...prev, [rid]: data.approval }));
        }
      }
      const ok =
        confirm.mode === "full"
          ? await handleMarkCollected(remarks.trim())
          : await handleSave();
      if (ok) setConfirm(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to approve release.");
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleMarkCollected = async (note) => {
    try {
      await api.post(`/api/orders/${order.id}/collections/mark-collected`, {
        receiverIds: markEligible.map((m) => m.r.id),
        remarks: note || null,
      });
      toast.success("Marked as fully collected");
      setHistoryExpanded(true);
      onSave?.();
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to mark as collected");
      return false;
    }
  };

  const paidCount = receivers.filter((r) => isPaid(r.id)).length;
  const notClearedCount = receivers.filter(
    (r) => !receiverHasReleasable(r),
  ).length;
  const paymentSummary = !receivers.length
    ? ""
    : paidCount === receivers.length
      ? "All paid"
      : notClearedCount === 0
        ? "All cleared for release"
        : `${notClearedCount} awaiting payment`;

  const renderPayChip = (receiverId) => {
    if (payments === null)
      return (
        <Chip size="small" label="Checking…" sx={{ fontSize: "0.7rem" }} />
      );
    const st = payments?.[receiverId];
    const m = paymentMeta?.[receiverId];
    const base = { size: "small", sx: { fontWeight: 700, fontSize: "0.7rem" } };

    let chip;
    if (st === "paid")
      chip = (
        <Chip
          {...base}
          icon={<CheckCircleIcon style={{ color: "#2e7d32", fontSize: 16 }} />}
          label={m?.paidDate ? `Paid · ${fmtDMY(m.paidDate)}` : "Paid"}
          sx={{
            ...base.sx,
            bgcolor: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
            color: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
          }}
        />
      );
    else if (st === "partially_paid")
      chip = (
        <Chip
          {...base}
          label="Partially paid"
          sx={{
            ...base.sx,
            bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff8e1"),
            color: (t) => (t.palette.mode === "dark" ? "#ebc68e" : "#b26a00"),
          }}
        />
      );
    else if (st === "unpaid")
      chip = (
        <Chip
          {...base}
          label="Unpaid"
          sx={{
            ...base.sx,
            bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
            color: (t) => (t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00"),
          }}
        />
      );
    else
      chip = (
        <Chip
          {...base}
          label="No invoice"
          sx={{
            ...base.sx,
            bgcolor: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#eceff1"),
            color: "text.secondary",
          }}
        />
      );

    // Total / Due for every receiver that has invoices, whatever the status
    if (!(Number(m?.invoiceCount) > 0)) return chip;
    const due = Number(m?.balance || 0);
    return (
      <Stack alignItems="flex-end" spacing={0.25}>
        {chip}
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", whiteSpace: "nowrap" }}
        >
          Total{" "}
          <strong style={{ color: "#1f2937" }}>
            AED {Number(m?.total || 0).toLocaleString()}
          </strong>
          {" · "}Due{" "}
          <strong style={{ color: due > 0 ? "#c62828" : "#2e7d32" }}>
            AED {due.toLocaleString()}
          </strong>
        </Typography>
        {m?.rateMissing && (
          <Typography
            variant="caption"
            sx={{
              color: (t) => (t.palette.mode === "dark" ? "#ebc68e" : "#b26a00"),
              fontWeight: 600,
            }}
          >
            Exchange rate missing on an invoice · amount excludes it
          </Typography>
        )}
      </Stack>
    );
  };

  const handleCheckPayment = async () => {
    setCheckingPayment(true);
    try {
      const { data } = await api.post(
        `/api/zoho-invoice/order/${order.id}/payment-status/sync`,
      );
      const result = data.receiverPayments || {};
      const approved = data.receiverApprovals || {};
      setPayments(result);
      setApprovals(approved);
      setPaymentMeta(data.receiverPaymentMeta || {});
      setReceiverParts(data.receiverParts || {});
      setLastSync(data.lastSync || null);

      loadInvoices({ silent: true });
      const paidCount = receivers.filter((r) => result[r.id] === "paid").length;
      const approvedOnly = receivers.filter(
        (r) => result[r.id] !== "paid" && approved[r.id]?.approved,
      ).length;

      if (paidCount > 0) {
        toast.success(
          `Zoho synced: ${paidCount} of ${receivers.length} receiver(s) paid.`,
        );
      } else if (approvedOnly > 0) {
        toast.info(
          `Not paid in Zoho. Release is approved for ${approvedOnly} receiver(s).`,
        );
      } else {
        toast.warning(
          data.lastSync?.message || "Payment is not completed for this order.",
        );
      }
    } catch (err) {
      if (err?.response?.data?.lastSync)
        setLastSync(err.response.data.lastSync);
      toast.error(
        err?.response?.data?.message || "Failed to check payment status.",
      );
    } finally {
      setCheckingPayment(false);
    }
  };

  const updateCollection = (key, patch) => {
    setCollections((prev) =>
      prev.map((c) => (c._key === key ? { ...c, ...patch } : c)),
    );
  };

  const removeCollection = (key) => {
    setCollections((prev) => prev.filter((c) => c._key !== key));
  };

  const handleReceiverChange = (key, receiverId) => {
    updateCollection(key, { receiverId, items: {} });
  };

  const handleDriverChange = (key, driverId) => {
    const driver = drivers.find((d) => d.id === driverId);
    const trucks = driverTrucks.filter((t) => t.driver_id === driverId);
    updateCollection(key, {
      driverId,
      clientReceiverId: driver?.driver_id || "",
      clientReceiverMobile: driver?.phone_number || "",
      plateNo: trucks.length === 1 ? trucks[0].plate_no : "",
    });
  };

  const toggleItem = (key, row, checked) => {
    setCollections((prev) =>
      prev.map((c) => {
        if (c._key !== key) return c;
        const items = { ...c.items };
        items[row.key] = {
          checked,
          orderItemId: row.item.id,
          itemRef: row.item.itemRef,
          containerId: row.containerId,
          qtyDelivered: checked
            ? items[row.key]?.qtyDelivered || row.remaining || 0
            : "",
        };
        return { ...c, items };
      }),
    );
  };

  const addCollection = () => {
    if (receivers.length <= 1) {
      toast.error(
        "Only one receiver on this order — you can't add another collection.",
      );
      return;
    }
    setCollections((prev) => [...prev, emptyCollection(prev.length + 1)]);
  };

  const setItemQty = (key, row, qty) => {
    const clamped = Math.max(0, Math.min(Number(qty) || 0, row.remaining));
    setCollections((prev) =>
      prev.map((c) => {
        if (c._key !== key) return c;
        const items = { ...c.items };
        items[row.key] = { ...items[row.key], qtyDelivered: clamped };
        return { ...c, items };
      }),
    );
  };

  const handleGatepassUpload = (key, fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const withPreviews = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setCollections((prev) =>
      prev.map((c) =>
        c._key === key
          ? { ...c, gatepassFiles: [...c.gatepassFiles, ...withPreviews] }
          : c,
      ),
    );
  };

  const removeGatepassFile = (key, idx) => {
    setCollections((prev) =>
      prev.map((c) => {
        if (c._key !== key) return c;
        const files = [...c.gatepassFiles];
        files.splice(idx, 1);
        return { ...c, gatepassFiles: files };
      }),
    );
  };

  const handleSave = async (note) => {
    const blockedPick = collections.flatMap((c) => {
      const rec = receivers.find((r) => r.id === c.receiverId);
      return Object.entries(c.items || {})
        .filter(([, v]) => v.checked && Number(v.qtyDelivered) > 0)
        .map(([, v]) =>
          (rec?.shippingdetails || []).find((i) => i.itemRef === v.itemRef),
        )
        .filter((i) => i && !itemRelease(c.receiverId, i).ok)
        .map((i) => `${i.itemRef} (${itemRelease(c.receiverId, i).reason})`);
    });
    if (blockedPick.length) {
      toast.error(`Not cleared for release: ${blockedPick.join(", ")}`);
      return false;
    }

    const notReadyPick = collections.flatMap((c) => {
      const rec = receivers.find((r) => r.id === c.receiverId);
      return Object.entries(c.items || {})
        .filter(([, v]) => v.checked && Number(v.qtyDelivered) > 0)
        .map(([, v]) => {
          const item = (rec?.shippingdetails || []).find(
            (i) => i.itemRef === v.itemRef,
          );
          return item
            ? collectionRowsOf(item).find(
                (r) => (r.containerId ?? null) === (v.containerId ?? null),
              )
            : null;
        })
        .filter((r) => r && !isCollectableStatus(r.status))
        .map(
          (r) =>
            `${r.item.itemRef}${r.containerNumber ? ` / ${r.containerNumber}` : ""} (${r.status || "Created"})`,
        );
    });
    if (notReadyPick.length) {
      toast.error(
        `Must be Ready for Delivery or Shipment Delivered: ${notReadyPick.join(", ")}`,
      );
      return false;
    }

    const formData = new FormData();
    const collectionsPayload = collections.map((c, i) => {
      c.gatepassFiles.forEach((g) =>
        formData.append(`gatepass_${c.receiverId}`, g.file),
      );
      return {
        receiverId: c.receiverId,
        collectionMethod: c.collectionMethod,
        collectionScope: c.collectionScope,
        driverId: c.driverId,
        clientReceiverId: c.clientReceiverId,
        clientReceiverMobile: c.clientReceiverMobile,
        plateNo: c.plateNo,
        deliveryDate: c.deliveryDate,
        status: c.status,
        paymentApproved: c.paymentApproved,
        remarks: note || null,
        items: Object.entries(c.items)
          .filter(([, v]) => v.checked && Number(v.qtyDelivered) > 0)
          .map(([, v]) => ({
            itemRef: v.itemRef,
            orderItemId: v.orderItemId,
            containerId: v.containerId,
            qtyDelivered: v.qtyDelivered,
          })),
      };
    });
    formData.append("collections", JSON.stringify(collectionsPayload));

    for (const c of collections) {
      if (!c.receiverId) continue;
      if (c.gatepassFiles.length > 0) continue;
      const receiver = receivers.find((r) => r.id === c.receiverId);
      const driver = drivers.find((d) => d.id === c.driverId);
      const cargoDefaults = computeCargoDefaults(receiver, c.items);
      try {
        const doc = await generateGatepassPDF({
          gpNumber: `GP-${Date.now()}`,
          orderBookingRef: order.booking_ref,
          receiverName: receiver?.receiver_name,
          customerName: receiver?.receiver_name,
          customerContact: receiver?.receiver_contact,
          marksAndNumber: receiver?.marksAndNumber,
          driverName: driver?.name || "N/A",
          driverId: c.clientReceiverId,
          driverContact: c.clientReceiverMobile,
          plateNo: c.plateNo,
          pickupLocation: "",
          qty: cargoDefaults.qty,
          weight: cargoDefaults.weight,
          commodity: cargoDefaults.commodity,
          items: cargoDefaults.items,
          gateDate: c.deliveryDate,
          collectionMethod: c.collectionMethod,
          download: false,
        });
        const pngBlob = await pdfDocToPngBlob(doc);
        const fileName = `Gatepass_${order.rgl_booking_number}_${Date.now()}.png`;
        formData.append(`gatepass_${c.receiverId}`, pngBlob, fileName);
      } catch (err) {
        console.error("Auto gatepass generation failed:", err);
      }
    }

    setSaving(true);
    try {
      await api.post(`/api/orders/${order.id}/collections`, formData);
      toast.success("Collection saved successfully");
      collections.forEach((c) =>
        c.gatepassFiles.forEach((g) => URL.revokeObjectURL(g.previewUrl)),
      );
      setCollections([emptyCollection(1)]);
      setHistoryExpanded(true);
      onSave?.();
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to save collections");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const fmtDate = (value) => {
    if (!value) return "No date";
    const d = new Date(value);
    return isNaN(d.getTime()) ? "No date" : d.toLocaleDateString();
  };

  const ITEM_FREE_DAYS = 3;

  const getItemOverstayDays = (item) => {
    if (item.status !== "Shipment Delivered" || !item.eta) {
      return 0;
    }
    const delivered = new Date(item.eta);
    if (isNaN(delivered.getTime())) return 0;
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysSinceDelivered = Math.floor((new Date() - delivered) / msPerDay);
    const overstay = daysSinceDelivered - ITEM_FREE_DAYS;
    return overstay > 0 ? overstay : 0;
  };

  const fmtShortDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    return isNaN(d.getTime())
      ? "—"
      : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };

  const computeCargoDefaults = (receiver, selectedEntries) => {
    const shippingdetails = receiver?.shippingdetails || [];

    const selectedList = Array.isArray(selectedEntries)
      ? selectedEntries
      : Object.entries(selectedEntries || {})
          .filter(([, v]) => v.checked)
          .map(([, v]) => ({
            itemRef: v.itemRef,
            qtyDelivered: v.qtyDelivered,
          }));

    let totalQty = 0;
    let totalWeight = 0;
    const commodities = new Set();
    const lines = [];

    selectedList.forEach(({ itemRef, qtyDelivered }) => {
      const qty = Number(qtyDelivered) || 0;
      if (qty <= 0) return;

      const item = shippingdetails.find((sd) => sd.itemRef === itemRef);
      if (!item) return;

      totalQty += qty;

      const itemTotal = Number(item.totalNumber) || 0;
      const itemWeight = Number(item.weight) || 0;
      const perUnitWeight = itemTotal > 0 ? itemWeight / itemTotal : itemWeight;
      totalWeight += perUnitWeight * qty;

      const label = item.subcategory || item.category;
      if (label) commodities.add(label);

      lines.push({
        commodity: label || item.itemRef,
        qty,
        weight: Number((perUnitWeight * qty).toFixed(2)),
      });
    });

    return {
      qty: totalQty || "",
      weight: totalWeight ? Number(totalWeight.toFixed(2)) : "",
      commodity: [...commodities].join(", "),
      items: lines,
    };
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle
        sx={{
          bgcolor: "#0d6c6a",
          color: "#fff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box>
          <Typography variant="h6">Add Collections</Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>
            Order #{order.booking_ref}
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ color: "#fff" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ mt: 2 }}>
        {dataLoading ? (
          <Box sx={{ py: 1 }}>
            <LinearProgress
              sx={{
                height: 4,
                borderRadius: 2,
                mb: 2.5,
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1",
                "& .MuiLinearProgress-bar": { bgcolor: "#0d6c6a" },
              }}
            />
            <Stack direction="row" spacing={1.5} alignItems="center" mb={2.5}>
              <CircularProgress
                size={22}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                }}
              />
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>
                  Loading order details…
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Fetching the latest payment status and invoices from Zoho
                </Typography>
              </Box>
            </Stack>

            <Stack spacing={0.75} mb={3}>
              {[
                ["Payment status", payments !== null],
                ["Invoices & balances", !invoicesLoading],
              ].map(([label, done]) => (
                <Stack
                  key={label}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                >
                  {done ? (
                    <CheckCircleIcon
                      sx={{
                        fontSize: 16,
                        color: (t) =>
                          t.palette.mode === "dark" ? "#9edba1" : "#2e7d32",
                      }}
                    />
                  ) : (
                    <CircularProgress
                      size={14}
                      sx={{
                        color: (t) =>
                          t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                      }}
                    />
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 600,
                      color: done
                        ? (t) =>
                            t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"
                        : "text.secondary",
                    }}
                  >
                    {label}
                    {done ? " · ready" : "…"}
                  </Typography>
                </Stack>
              ))}
            </Stack>

            <Skeleton variant="rounded" height={84} sx={{ mb: 2 }} />
            <Skeleton variant="rounded" height={92} sx={{ mb: 2 }} />
            <Skeleton variant="rounded" height={150} />
          </Box>
        ) : (
          <>
            <Box
              sx={{
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#523e35" : "#fff4e8",
                border: (t) =>
                  t.palette.mode === "dark"
                    ? "1px solid rgba(245,130,32,0.4)"
                    : "1px solid #fbd9ae",
                borderRadius: 2,
                p: 2,
                mb: 3,
                display: "grid",
                gap: 2,
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  md: "repeat(3, 1fr)",
                  lg: "repeat(7, 1fr)",
                },
              }}
            >
              {[
                ["Order Booking Ref", order.booking_ref || "—"],
                ["Form Number", order.rgl_booking_number || "—"],
                [
                  "Place of Loading",
                  getPlaceName(order.place_of_loading) || "—",
                ],
                [
                  "Place of Delivery",
                  getPlaceName(order.place_of_delivery) || "—",
                ],
              ].map(([label, value]) => (
                <Box key={label} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight="bold"
                    sx={{ wordBreak: "break-word" }}
                  >
                    {value}
                  </Typography>
                </Box>
              ))}

              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  RFD Date
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {rfdDate ? dayjs(rfdDate).format("MMM DD, YYYY") : "—"}
                </Typography>
                {rfdOverdueDays && (
                  <Typography
                    variant="caption"
                    display="block"
                    sx={{ color: "error.main", fontWeight: 600, mt: 0.25 }}
                  >
                    Overdue by {rfdOverdueDays}{" "}
                    {rfdOverdueDays === 1 ? "day" : "days"} · late charges may
                    apply
                  </Typography>
                )}
              </Box>

              {[
                ["Total Qty", orderTotalQty.toLocaleString()],
                [
                  "Total Weight",
                  `${orderTotalWeight.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })} kg`,
                ],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    minWidth: 0,
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 1.5,
                    bgcolor: "background.paper",
                    border: (t) =>
                      t.palette.mode === "dark"
                        ? "1px solid rgba(245,130,32,0.4)"
                        : "1px solid #fbd9ae",
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    {label}
                  </Typography>
                  <Typography variant="body2" fontWeight="bold" color="#d96f10">
                    {value}
                  </Typography>
                </Box>
              ))}
            </Box>

            <Box
              sx={{
                mb: 2,
                p: 2,
                borderRadius: 2,
                border: (t) =>
                  t.palette.mode === "dark"
                    ? "1px solid rgba(15,118,110,0.4)"
                    : "1px solid #cfe9e7",
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#1a3b47" : "#f5fbfa",
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="baseline"
                mb={1}
              >
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 800,
                    color: (t) =>
                      t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                    letterSpacing: 0.6,
                    textTransform: "uppercase",
                  }}
                >
                  Collected
                </Typography>
                <Typography variant="body2" fontWeight={800}>
                  {collectedQty.toLocaleString()}
                  <Typography
                    component="span"
                    variant="body2"
                    color="text.secondary"
                  >
                    {" "}
                    / {orderTotalQty.toLocaleString()} pkgs · {collectedPct}%
                  </Typography>
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={collectedPct}
                sx={{
                  height: 8,
                  borderRadius: 4,
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#1a3b47" : "#d7ebe9",
                  "& .MuiLinearProgress-bar": {
                    borderRadius: 4,
                    bgcolor: collectedPct >= 100 ? "#16a34a" : "#0d6c6a",
                  },
                }}
              />
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ mt: 0.75, display: "block" }}
              >
                {remainingQty === 0
                  ? "Everything on this order has been collected."
                  : `${remainingQty.toLocaleString()} pkgs still to be collected`}
              </Typography>
              {remainingQty > 0 && (
                <Tooltip title={markDisabledReason}>
                  <span>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<CheckCircleIcon fontSize="small" />}
                      disabled={!!markDisabledReason}
                      onClick={openFullConfirm}
                      sx={{
                        mt: 1.25,
                        borderColor: "#0d6c6a",
                        color: (t) =>
                          t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                        textTransform: "none",
                        fontWeight: 700,
                      }}
                    >
                      Fully Collected
                    </Button>
                  </span>
                </Tooltip>
              )}
            </Box>

            <Box
              sx={{
                mb: 3,
                borderRadius: 2,
                border: (t) => `1px solid ${t.palette.divider}`,
                overflow: "hidden",
                bgcolor: "background.paper",
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  px: 2,
                  py: 1.25,
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#243044" : "#f7f8fa",
                  borderBottom: (t) => `1px solid ${t.palette.divider}`,
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1.25}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      letterSpacing: 0.6,
                      textTransform: "uppercase",
                      color: "text.secondary",
                    }}
                  >
                    Payment status
                  </Typography>
                  {payments && receivers.length > 0 && (
                    <Chip
                      size="small"
                      label={paymentSummary}
                      sx={{
                        height: 20,
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        bgcolor: (t) =>
                          t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1",
                        color: (t) =>
                          t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                      }}
                    />
                  )}
                </Stack>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleCheckPayment}
                  disabled={checkingPayment || !order.rgl_booking_number}
                  startIcon={
                    checkingPayment ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : (
                      <SyncIcon fontSize="small" />
                    )
                  }
                  sx={{
                    borderColor: "#0d6c6a",
                    color: (t) =>
                      t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  {checkingPayment ? "Syncing…" : "Sync from Zoho"}
                </Button>
              </Stack>

              {checkingPayment && (
                <LinearProgress
                  sx={{
                    height: 3,
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1",
                    "& .MuiLinearProgress-bar": { bgcolor: "#0d6c6a" },
                  }}
                />
              )}

              <Box
                sx={{
                  px: 2,
                  py: 1,
                  borderBottom: (t) => `1px solid ${t.palette.divider}`,
                }}
              >
                {lastSync ? (
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <AccessTimeIcon
                      sx={{ fontSize: 15, color: "text.secondary" }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      Last synced by{" "}
                      <strong style={{ color: "#333" }}>
                        {lastSync.syncedByName ||
                          lastSync.syncedByEmail ||
                          "System"}
                      </strong>{" "}
                      on {fmtDT(lastSync.syncedAt)}
                    </Typography>
                    <Chip
                      size="small"
                      label={lastSync.message || lastSync.status}
                      sx={{
                        height: 20,
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        bgcolor:
                          lastSync.status !== "success"
                            ? (t) =>
                                t.palette.mode === "dark"
                                  ? "#492a38"
                                  : "#ffebee"
                            : lastSync.paidAfter > lastSync.paidBefore
                              ? (t) =>
                                  t.palette.mode === "dark"
                                    ? "#223d39"
                                    : "#e8f5e9"
                              : (t) =>
                                  t.palette.mode === "dark"
                                    ? "#2f3b52"
                                    : "#eceff1",
                        color:
                          lastSync.status !== "success"
                            ? (t) =>
                                t.palette.mode === "dark"
                                  ? "#e99191"
                                  : "#c62828"
                            : lastSync.paidAfter > lastSync.paidBefore
                              ? (t) =>
                                  t.palette.mode === "dark"
                                    ? "#9edba1"
                                    : "#2e7d32"
                              : "text.secondary",
                      }}
                    />
                  </Stack>
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    Not synced from Zoho yet. Click “Sync from Zoho” to check
                    for new payments.
                  </Typography>
                )}
              </Box>

              {receivers.map((r) => {
                const ap = approvals?.[r.id];
                const paid = isPaid(r.id);
                const approved = isApproved(r.id);
                const approverName = ap?.approvedByName || ap?.approvedByEmail;
                return (
                  <Stack
                    key={r.id}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    spacing={1}
                    sx={{
                      px: 2,
                      py: 1,
                      borderBottom: (t) => `1px solid ${t.palette.divider}`,
                      "&:last-child": { borderBottom: "none" },
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {r.receiver_name || "Unnamed Receiver"}
                      </Typography>
                      {payments !== null && (
                        <Typography
                          variant="caption"
                          display="block"
                          sx={{
                            fontWeight: 600,
                            color:
                              isPartial(r.id) && !approved
                                ? (t) =>
                                    t.palette.mode === "dark"
                                      ? "#ebc68e"
                                      : "#b26a00"
                                : receiverHasReleasable(r)
                                  ? (t) =>
                                      t.palette.mode === "dark"
                                        ? "#9edba1"
                                        : "#2e7d32"
                                  : (t) =>
                                      t.palette.mode === "dark"
                                        ? "#e99191"
                                        : "#c62828",
                          }}
                        >
                          {approved && !paid
                            ? "Cleared for release · approved without payment"
                            : paid
                              ? "Cleared for release · payment received"
                              : isPartial(r.id)
                                ? "Partially paid · approval needed to create a collection"
                                : "Not cleared for release · payment or approval required"}
                        </Typography>
                      )}
                      {approved && !paid && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          display="block"
                        >
                          Approved
                          {approverName && (
                            <>
                              {" "}
                              by <strong>{approverName}</strong>
                            </>
                          )}
                          {ap?.approvedAt && ` on ${fmtDT(ap.approvedAt)}`}
                        </Typography>
                      )}
                    </Box>
                    {renderPayChip(r.id)}
                  </Stack>
                );
              })}
            </Box>
            {receivers.some((r) => r.collections?.length > 0) && (
              <Box
                sx={{
                  mb: 3,
                  border: (t) =>
                    t.palette.mode === "dark"
                      ? "1px solid rgba(15,118,110,0.4)"
                      : "1px solid #e0f2f1",
                  borderRadius: 1.5,
                  overflow: "hidden",
                }}
              >
                <Box
                  onClick={() => setHistoryExpanded((prev) => !prev)}
                  sx={{
                    px: 1.5,
                    py: 1,
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#1a3b47" : "#f5fbfa",
                    "&:hover": {
                      bgcolor: (t) =>
                        t.palette.mode === "dark" ? "#1a3b47" : "#eef8f7",
                    },
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 700,
                      color: (t) =>
                        t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                    }}
                  >
                    Previously Added Collections (
                    {receivers.reduce(
                      (sum, r) => sum + (r.collections?.length || 0),
                      0,
                    )}
                    )
                  </Typography>
                  <ExpandMoreIcon
                    fontSize="small"
                    sx={{
                      color: (t) =>
                        t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                      transition: "transform 0.2s",
                      transform: historyExpanded
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                    }}
                  />
                </Box>

                {historyExpanded && (
                  <Box sx={{ p: 1.5, pt: 1 }}>
                    <Stack spacing={1}>
                      {receivers.flatMap((r) =>
                        (r.collections || []).map((c) => (
                          <Box
                            key={c.id}
                            sx={{
                              border: (t) =>
                                t.palette.mode === "dark"
                                  ? "1px solid rgba(15,118,110,0.4)"
                                  : "1px solid #e0f2f1",
                              bgcolor: (t) =>
                                t.palette.mode === "dark"
                                  ? "#1a3b47"
                                  : "#f5fbfa",
                              borderRadius: 1.5,
                              p: 1.5,
                            }}
                          >
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Box>
                                <Typography variant="body2" fontWeight={600}>
                                  {r.receiver_name || "Unnamed Receiver"} —{" "}
                                  {c.collectionMethod || "—"}
                                </Typography>

                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  display="block"
                                >
                                  {(c.items || []).length} item(s) •{" "}
                                  {fmtDate(c.deliveryDate)}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  display="block"
                                >
                                  Added
                                  {(c.createdByName || c.createdBy) && (
                                    <>
                                      {" "}
                                      by{" "}
                                      <strong>
                                        {c.createdByName || c.createdBy}
                                      </strong>
                                    </>
                                  )}
                                  {c.createdAt && ` on ${fmtDT(c.createdAt)}`}
                                </Typography>

                                {c.items?.length > 0 && (
                                  <Stack
                                    direction="row"
                                    flexWrap="wrap"
                                    gap={0.5}
                                    mt={0.5}
                                  >
                                    {c.items.map((it, i) => (
                                      <Chip
                                        key={i}
                                        label={`${it.itemRef} (${it.qtyDelivered})`}
                                        size="small"
                                        variant="outlined"
                                        sx={{ height: 20, fontSize: "0.65rem" }}
                                      />
                                    ))}
                                  </Stack>
                                )}
                              </Box>

                              <Box>
                                <Chip
                                  label={c.collectionScope || "—"}
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: "0.65rem",
                                    mb: 1,
                                  }}
                                />
                                {c.gatepass?.length > 0 && (
                                  <Stack direction="row" gap={0.5} mt={0.5}>
                                    {c.gatepass.map((g, i) => (
                                      <Stack key={i} alignItems="center">
                                        <a
                                          href={g.url}
                                          target="_blank"
                                          rel="noreferrer"
                                        >
                                          <img
                                            src={g.url}
                                            alt="gatepass"
                                            style={{
                                              width: 50,
                                              height: 50,
                                              objectFit: "cover",
                                              borderRadius: 4,
                                              border: "0.5px solid #a2a2a2",
                                            }}
                                          />
                                        </a>
                                        <IconButton
                                          size="small"
                                          onClick={() =>
                                            downloadFromUrl(
                                              g.url,
                                              `Gatepass_${order.booking_ref}_${i + 1}.png`,
                                            )
                                          }
                                        >
                                          <DownloadIcon fontSize="small" />
                                        </IconButton>
                                      </Stack>
                                    ))}
                                  </Stack>
                                )}
                              </Box>
                            </Stack>
                          </Box>
                        )),
                      )}
                    </Stack>
                  </Box>
                )}
              </Box>
            )}

            <Stack spacing={2}>
              {collections.map((c, idx) => {
                const receiver = receivers.find((r) => r.id === c.receiverId);
                const items = receiver?.shippingdetails || [];

                return (
                  <Box
                    key={c._key}
                    sx={{
                      border: (t) => `1px solid ${t.palette.divider}`,
                      borderRadius: 2,
                      p: 2,
                      bgcolor: (t) =>
                        t.palette.mode === "dark" ? "#243044" : "#fcfcfd",
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      mb={1.5}
                    >
                      <Chip
                        label={`Collection #${idx + 1}`}
                        size="small"
                        sx={{
                          bgcolor: (t) =>
                            t.palette.mode === "dark" ? "#523e35" : "#fff4e8",
                          color: (t) =>
                            t.palette.mode === "dark" ? "#ebba8e" : "#d96f10",
                          fontWeight: 700,
                          border: (t) =>
                            t.palette.mode === "dark"
                              ? "1px solid rgba(245,130,32,0.4)"
                              : "1px solid #fbd9ae",
                        }}
                      />
                      {collections.length > 1 && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => removeCollection(c._key)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>

                    <Grid container spacing={2} mb={1}>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <FormControl fullWidth size="small">
                          <InputLabel>Collection Method</InputLabel>
                          <Select
                            label="Collection Method"
                            value={c.collectionMethod}
                            onChange={(e) =>
                              updateCollection(c._key, {
                                collectionMethod: e.target.value,
                              })
                            }
                          >
                            <MenuItem value="">Select Method</MenuItem>
                            <MenuItem value="Delivered by RGSL">
                              Delivered by RGSL
                            </MenuItem>
                            <MenuItem value="Collected by Client">
                              Collected by Client
                            </MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <FormControl fullWidth size="small">
                          <InputLabel>Scope</InputLabel>
                          <Select
                            label="Scope"
                            value={c.collectionScope}
                            onChange={(e) =>
                              updateCollection(c._key, {
                                collectionScope: e.target.value,
                              })
                            }
                          >
                            <MenuItem value="Full">Full</MenuItem>
                            <MenuItem value="Partial">Partial</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <FormControl fullWidth size="small">
                          <InputLabel>Receiver</InputLabel>
                          <Select
                            label="Receiver"
                            value={c.receiverId}
                            onChange={(e) =>
                              handleReceiverChange(c._key, e.target.value)
                            }
                          >
                            <MenuItem value="">Select Receiver</MenuItem>
                            {receivers.map((r) => (
                              <MenuItem
                                key={r.id}
                                value={r.id}
                                disabled={!receiverHasReleasable(r)}
                              >
                                {r.receiver_name || "Unnamed Receiver"}
                                {payments &&
                                  !isPaid(r.id) &&
                                  !isApproved(r.id) &&
                                  (isPartial(r.id)
                                    ? " — Partially paid (needs approval)"
                                    : " — Payment pending")}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                    </Grid>

                    {c.receiverId && isApproved(c.receiverId) && (
                      <Box
                        sx={{
                          mb: 1,
                          px: 1.5,
                          py: 1,
                          borderRadius: 1.5,
                          bgcolor: (t) =>
                            t.palette.mode === "dark" ? "#523e35" : "#fff4e8",
                          border: (t) =>
                            t.palette.mode === "dark"
                              ? "1px dashed rgba(245,130,32,0.4)"
                              : "1px dashed #f3c088",
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 700,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#ebba8e" : "#d96f10",
                          }}
                        >
                          Release approved without payment
                        </Typography>
                        <Typography variant="body2">
                          By{" "}
                          <strong>
                            {approvals[c.receiverId]?.approvedByName ||
                              approvals[c.receiverId]?.approvedByEmail ||
                              "—"}
                          </strong>
                          {approvals[c.receiverId]?.approvedAt &&
                            ` on ${fmtDT(approvals[c.receiverId].approvedAt)}`}
                        </Typography>
                      </Box>
                    )}

                    <Grid container spacing={2} my={2}>
                      <Grid size={{ xs: 12, sm: 3 }}>
                        <FormControl fullWidth size="small">
                          <InputLabel>Driver</InputLabel>
                          <Select
                            label="Driver"
                            value={c.driverId}
                            onChange={(e) =>
                              handleDriverChange(c._key, e.target.value)
                            }
                            renderValue={(val) => {
                              if (!val) return "Select Driver";
                              const d = drivers.find((dr) => dr.id === val);
                              return d ? `${d.name} (${d.driver_id})` : "";
                            }}
                          >
                            <MenuItem value="">
                              <em>Select Driver</em>
                            </MenuItem>
                            {drivers.map((d) => {
                              const trucks = getDriverTrucks(d);
                              const deliveries = trucks.reduce(
                                (sum, t) =>
                                  sum + (Number(t.total_deliveries) || 0),
                                0,
                              );
                              return (
                                <MenuItem
                                  key={d.id}
                                  value={d.id}
                                  sx={{ display: "block", py: 1 }}
                                >
                                  <Typography variant="body2" fontWeight={600}>
                                    {d.name} ({d.driver_id})
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    display="block"
                                  >
                                    {deliveries} deliveries
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    display="block"
                                  >
                                    {trucks.length
                                      ? trucks.map((t) => t.plate_no).join(", ")
                                      : "No truck on file"}
                                  </Typography>
                                </MenuItem>
                              );
                            })}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 3 }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Emirates ID / CNIC"
                          placeholder="Emirates ID / CNIC"
                          value={c.clientReceiverId}
                          onChange={(e) =>
                            updateCollection(c._key, {
                              clientReceiverId: e.target.value,
                            })
                          }
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 2 }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Phone Number"
                          placeholder="+971"
                          value={c.clientReceiverMobile}
                          onChange={(e) =>
                            updateCollection(c._key, {
                              clientReceiverMobile: e.target.value,
                            })
                          }
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 2 }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Vehicle Plate No (Optional)"
                          value={c.plateNo}
                          onChange={(e) =>
                            updateCollection(c._key, {
                              plateNo: e.target.value,
                            })
                          }
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 2 }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="date"
                          label="Delivery Date"
                          InputLabelProps={{ shrink: true }}
                          value={c.deliveryDate}
                          onChange={(e) =>
                            updateCollection(c._key, {
                              deliveryDate: e.target.value,
                            })
                          }
                        />
                      </Grid>
                    </Grid>

                    {c.receiverId && (
                      <Box
                        sx={{
                          mt: 2,
                          border: (t) => `1px solid ${t.palette.divider}`,
                          borderRadius: 1.5,
                          overflow: "hidden",
                        }}
                      >
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns:
                              "32px 1.1fr 0.9fr 0.8fr 0.7fr 0.8fr 0.8fr 1fr 1.1fr",
                            gap: 1,
                            px: 1.5,
                            py: 1,
                            bgcolor: (t) =>
                              t.palette.mode === "dark" ? "#243044" : "#f7f8fa",
                            borderBottom: (t) =>
                              `1px solid ${t.palette.divider}`,
                          }}
                        >
                          {[
                            "",
                            "Item",
                            "Delivered Date",
                            "Overstayed",
                            "Total Qty",
                            "Delivered Qty",
                            "Remaining Qty",
                            "Qty Delivered",
                            "Action",
                          ].map((h, i) => (
                            <Typography
                              key={i}
                              variant="caption"
                              sx={{
                                fontWeight: 700,
                                color: "text.secondary",
                                textTransform: "uppercase",
                                fontSize: "0.65rem",
                              }}
                            >
                              {h}
                            </Typography>
                          ))}
                        </Box>

                        {items.length === 0 && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", p: 1.5 }}
                          >
                            This receiver has no order items.
                          </Typography>
                        )}

                        {items.flatMap(collectionRowsOf).map((row) => {
                          const item = row.item;
                          const rowState = c.items[row.key] || {
                            checked: false,
                            qtyDelivered: "",
                          };
                          const overstayDays = getItemOverstayDays({
                            status: row.status,
                            eta: row.eta,
                          });
                          const rel = itemRelease(c.receiverId, item);
                          const statusOk = isCollectableStatus(row.status);
                          const selectable = rel.ok && statusOk;

                          return (
                            <Box
                              key={row.key}
                              sx={{
                                display: "grid",
                                gridTemplateColumns:
                                  "32px 1.1fr 0.9fr 0.8fr 0.7fr 0.8fr 0.8fr 1fr 1.1fr",
                                gap: 1,
                                alignItems: "center",
                                px: 1.5,
                                py: 1,
                                borderBottom: (t) =>
                                  `1px solid ${t.palette.divider}`,
                                opacity: rowState.checked
                                  ? 1
                                  : selectable
                                    ? 0.6
                                    : 0.45,
                                "&:last-child": { borderBottom: "none" },
                              }}
                            >
                              <Checkbox
                                size="small"
                                checked={rowState.checked}
                                disabled={!selectable}
                                onChange={(e) =>
                                  toggleItem(c._key, row, e.target.checked)
                                }
                                sx={{
                                  p: 0,
                                  color: "#f58220",
                                  "&.Mui-checked": { color: "#f58220" },
                                }}
                              />
                              <Box sx={{ minWidth: 0 }}>
                                <Tooltip title={item.itemRef}>
                                  <Typography
                                    variant="body2"
                                    fontWeight={600}
                                    sx={{ wordBreak: "break-word" }}
                                  >
                                    {[item.category, item.subcategory]
                                      .filter(Boolean)
                                      .join(" › ") || "Unnamed item"}
                                  </Typography>
                                </Tooltip>
                                {row.containerNumber && (
                                  <Typography
                                    variant="caption"
                                    display="block"
                                    color="text.secondary"
                                    fontWeight={700}
                                  >
                                    {row.containerNumber}
                                  </Typography>
                                )}
                                {!rel.ok && (
                                  <Typography
                                    variant="caption"
                                    display="block"
                                    sx={{
                                      color: (t) =>
                                        t.palette.mode === "dark"
                                          ? "#e99191"
                                          : "#c62828",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {rel.reason}
                                  </Typography>
                                )}
                                {rel.ok && !statusOk && (
                                  <Typography
                                    variant="caption"
                                    display="block"
                                    sx={{
                                      color: (t) =>
                                        t.palette.mode === "dark"
                                          ? "#e99191"
                                          : "#c62828",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {`Status is ${row.status || "Created"} · must be Ready for Delivery`}
                                  </Typography>
                                )}
                                {rel.needsApproval && (
                                  <Typography
                                    variant="caption"
                                    display="block"
                                    sx={{
                                      color: (t) =>
                                        t.palette.mode === "dark"
                                          ? "#ebc68e"
                                          : "#b26a00",
                                      fontWeight: 600,
                                    }}
                                  >
                                    Partially paid · needs approval
                                  </Typography>
                                )}
                              </Box>
                              <Typography variant="body2">
                                {row.status === "Shipment Delivered"
                                  ? fmtShortDate(row.eta)
                                  : "—"}
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                color={overstayDays > 0 ? "#c0392b" : "#16a34a"}
                              >
                                {overstayDays > 0 ? `${overstayDays}d` : "—"}
                              </Typography>
                              <Typography variant="body2">
                                {row.total}
                              </Typography>
                              <Typography variant="body2">
                                {row.delivered}
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                color={
                                  row.remaining === 0 ? "#16a34a" : "#d96f10"
                                }
                              >
                                {row.remaining}
                              </Typography>
                              <TextField
                                type="number"
                                size="small"
                                placeholder="0"
                                disabled={!rowState.checked}
                                value={rowState.qtyDelivered}
                                inputProps={{ min: 0, max: row.remaining }}
                                onChange={(e) =>
                                  setItemQty(c._key, row, e.target.value)
                                }
                              />
                              <Button
                                size="small"
                                variant="contained"
                                color="error"
                                disabled={overstayDays <= 0 || !c.receiverId}
                                onClick={() => {
                                  setInvoiceTarget({
                                    receiverId: c.receiverId,
                                    receiverName: receiver?.receiver_name,
                                    itemRef: item.itemRef,
                                    category: item.category,
                                    subcategory: item.subcategory,
                                    overstayDays,
                                  });
                                  setInvoiceModalOpen(true);
                                }}
                              >
                                Create Invoice
                              </Button>
                            </Box>
                          );
                        })}
                      </Box>
                    )}

                    <Box
                      sx={{
                        mt: 2,
                        border: "1.5px dashed #f3c088",
                        bgcolor: (t) =>
                          t.palette.mode === "dark" ? "#523e35" : "#fffaf3",
                        borderRadius: 1.5,
                        p: 1.5,
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                      >
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 700,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#ebba8e" : "#d96f10",
                          }}
                        >
                          Gatepass (Optional)
                        </Typography>
                        <Stack direction="row" spacing={1}>
                          <Button
                            component="label"
                            size="small"
                            disabled={
                              !c.receiverId ||
                              !receiverHasReleasable(
                                receiver || { id: c.receiverId },
                              )
                            }
                            sx={{
                              borderColor: "#f58220",
                              color: "#f58220",
                              border: "1px solid #f58220",
                            }}
                          >
                            Upload Gatepass
                            <input
                              type="file"
                              hidden
                              multiple
                              accept="image/*"
                              onChange={(e) =>
                                handleGatepassUpload(c._key, e.target.files)
                              }
                            />
                          </Button>
                        </Stack>
                      </Stack>

                      {c.gatepassFiles.length > 0 ? (
                        <Stack direction="row" flexWrap="wrap" gap={1} mt={1.5}>
                          {c.gatepassFiles.map((g, i) => (
                            <Box
                              key={i}
                              sx={{
                                position: "relative",
                                width: 64,
                                height: 64,
                                borderRadius: 1,
                                overflow: "hidden",
                                border: (t) => `1px solid ${t.palette.divider}`,
                              }}
                            >
                              <img
                                src={g.previewUrl}
                                alt="gatepass"
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                              <IconButton
                                size="small"
                                onClick={() => removeGatepassFile(c._key, i)}
                                sx={{
                                  position: "absolute",
                                  top: 0,
                                  right: 0,
                                  bgcolor: "rgba(0,0,0,0.55)",
                                  color: "#fff",
                                  p: 0.25,
                                  "&:hover": { bgcolor: "rgba(0,0,0,0.75)" },
                                }}
                              >
                                <CloseIcon sx={{ fontSize: 12 }} />
                              </IconButton>
                            </Box>
                          ))}
                        </Stack>
                      ) : (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", mt: 1 }}
                        >
                          No gatepass images uploaded yet.
                        </Typography>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </Stack>

            {receivers.length > 1 && (
              <Button
                startIcon={<AddIcon />}
                onClick={addCollection}
                sx={{
                  mt: 2,
                  border: "1.5px dashed #f58220",
                  color: (t) =>
                    t.palette.mode === "dark" ? "#ebba8e" : "#d96f10",
                  "&:hover": {
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#523e35" : "#fff4e8",
                  },
                }}
              >
                Add Another Collection
              </Button>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2,
          borderTop: (t) => `1px solid ${t.palette.divider}`,
        }}
      >
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={openCreateConfirm}
          disabled={saving || dataLoading}
          sx={{ bgcolor: "#f58220", "&:hover": { bgcolor: "#d96f10" } }}
        >
          {saving ? "Saving..." : "Save Collections"}
        </Button>
      </DialogActions>
      <Dialog
        open={!!confirm}
        onClose={() => !confirmBusy && setConfirm(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                bgcolor: approvalIds.length
                  ? (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff8e1")
                  : (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e0f2f1"),
                color: approvalIds.length
                  ? (t) => (t.palette.mode === "dark" ? "#ebc68e" : "#b26a00")
                  : (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
              }}
            >
              {approvalIds.length ? <ReportProblemIcon /> : <CheckCircleIcon />}
            </Box>
            <Box>
              <Typography variant="h6" lineHeight={1.2}>
                {confirm?.mode === "full"
                  ? "Mark as fully collected?"
                  : "Create collection?"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Order #{order.booking_ref}
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {confirm?.mode === "full"
              ? "The full remaining quantity of every item below will be recorded as collected. No gatepass is generated."
              : "These items will be recorded as collected and stock will be reduced. This can't be undone from here."}
          </Typography>

          <Stack
            spacing={0.75}
            sx={{
              mb: 1.5,
              p: 1.5,
              borderRadius: 1.5,
              bgcolor: (t) =>
                t.palette.mode === "dark" ? "#1a3b47" : "#f5fbfa",
              border: (t) =>
                t.palette.mode === "dark"
                  ? "1px solid rgba(15,118,110,0.4)"
                  : "1px solid #cfe9e7",
            }}
          >
            {confirmRows.map((row, i) => (
              <Stack
                key={`${row.id}-${i}`}
                direction="row"
                justifyContent="space-between"
              >
                <Typography variant="body2" fontWeight={600} noWrap>
                  {row.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {row.lines} item(s) · {row.qty.toLocaleString()} pkgs
                </Typography>
              </Stack>
            ))}
          </Stack>

          {approvalIds.length > 0 && (
            <Alert
              severity="warning"
              icon={<VerifiedUserIcon fontSize="small" />}
              sx={{ mb: 1.5 }}
            >
              {approvalIds
                .map(
                  (id) =>
                    receivers.find((r) => r.id === id)?.receiver_name ||
                    "A receiver",
                )
                .join(", ")}{" "}
              {approvalIds.length > 1 ? "have" : "has"} only partially paid.
              {canApprove
                ? " Confirming will approve release for the unpaid balance and record you as the approver."
                : " An admin or manager must approve this release before it can go ahead."}
            </Alert>
          )}

          {confirm?.mode === "full" && (
            <TextField
              fullWidth
              multiline
              minRows={3}
              size="small"
              label="Remarks (optional)"
              placeholder="e.g. Client collected everything in one trip"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              inputProps={{ maxLength: 500 }}
              helperText={`${remarks.length}/500 · saved with this record`}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirm(null)} disabled={confirmBusy}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={runConfirm}
            disabled={
              confirmBusy ||
              confirmRows.length === 0 ||
              (approvalIds.length > 0 && !canApprove)
            }
            sx={{ bgcolor: "#0d6c6a", "&:hover": { bgcolor: "#0a5250" } }}
          >
            {confirmBusy
              ? "Saving..."
              : approvalIds.length
                ? "Approve & Confirm"
                : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>
      <CreateInvoiceModal
        open={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        order={order}
        receiverId={invoiceTarget?.receiverId}
        receiverName={invoiceTarget?.receiverName}
        itemRef={invoiceTarget?.itemRef}
        category={invoiceTarget?.category}
        subcategory={invoiceTarget?.subcategory}
        overstayDays={invoiceTarget?.overstayDays}
        onCreated={() => onSave?.()}
      />
    </Dialog>
  );
};

export default CollectionsModal;
