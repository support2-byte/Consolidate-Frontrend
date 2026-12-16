import dayjs from "dayjs";
import jsPDF from "jspdf";
import { api } from "../../libs/client";
import { buildDocHtml, htmlToPdfBlob } from "./ConsignmentShared.helpers";
import {
  makeGenerateConsignmentNotePDFWithCanvas,
  makeGenerateManifestPDFWithCanvas,
  makeGenerateContainersAndOrdersPDFWithCanvas,
} from "../../generators/consignmentPdfGenerators";

export const MANIFEST_TYPES = [
  {
    key: "manifest",
    label: "Print Manifest",
    logType: "Manifest",
    factory: makeGenerateManifestPDFWithCanvas,
    args: (values, orders) => [values, orders],
  },
  {
    key: "manifestSub",
    label: "Print Manifest with Subcategory",
    logType: "Manifest with Subcategory",
    factory: makeGenerateManifestPDFWithCanvas,
    args: (values, orders) => [values, orders, orders, true],
  },
  {
    key: "containers",
    label: "Container & Orders PDF",
    logType: "Container & Orders PDF",
    factory: makeGenerateContainersAndOrdersPDFWithCanvas,
    args: (values, orders) => [values, orders],
  },
  {
    key: "note",
    label: "Consignment Note PDF",
    logType: "Consignment Note",
    factory: makeGenerateConsignmentNotePDFWithCanvas,
    args: (values, orders) => [values, orders],
  },
];

const mapConsignment = (data) => ({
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
  status: data?.status || "",
  vessel: data?.vessel ? data.vessel.toString() : "",
  shippingLine: data?.shipping_line_name || "",
  netWeight: data?.net_weight || 0,
  gross_weight: data?.gross_weight || 0,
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
    status: c?.assignment_status || c?.status || c?.current_status || "Pending",
    id: c?.id || c?.cid,
  })),
});

const filterOrdersByContainers = (orders, containerIds, consignmentId) => {
  const selected = new Set(
    containerIds.map((id) => parseInt(id, 10)).filter((id) => !isNaN(id)),
  );
  if (selected.size === 0) return [];

  const usesSelected = (detail) =>
    (detail?.containerDetails || []).some((cd) => {
      const cid = cd?.container?.cid;
      return cid && selected.has(Number(cid));
    });

  const filterDetails = (list) =>
    (list || []).filter((cd) => {
      const cid = cd?.container?.cid;
      if (!cid || !selected.has(Number(cid))) return false;
      return (
        cd.consignment_id == null ||
        Number(cd.consignment_id) === Number(consignmentId)
      );
    });

  return orders
    .map((order) => {
      const receivers = (order.receivers || [])
        .map((receiver) => {
          const details = (receiver.shippingdetails || [])
            .filter(usesSelected)
            .map((detail) => ({
              ...detail,
              containerDetails: filterDetails(detail.containerDetails),
            }));
          if (details.length === 0) return null;
          return { ...receiver, shippingdetails: details, order };
        })
        .filter(Boolean);
      if (receivers.length === 0) return null;
      return { ...order, receivers };
    })
    .filter(Boolean);
};

const loadManifestInputs = async (id) => {
  const res = await api.get(`/api/consignments/${id}?autoUpdate=false`);
  const data = res.data?.data;
  if (!data) throw new Error("Consignment not found");
  const values = mapConsignment(data);
  const containerIds = values.containers.map((c) => c.id).filter(Boolean);
  let orders = [];
  if (containerIds.length > 0) {
    const response = await api.get("/api/orders/consignmentsOrders", {
      params: {
        page: 1,
        limit: 1000,
        container_id: containerIds.join(","),
        consignment_id: id,
      },
    });
    orders = filterOrdersByContainers(
      response.data?.data || [],
      containerIds,
      id,
    );
  }
  const options = {
    vesselOptions: values.vessel
      ? [{ value: values.vessel, label: data.vessel_name || values.vessel }]
      : [],
  };
  return { values, orders, options };
};

export const buildMergedManifestPdf = async ({ ids, types, onProgress }) => {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const defs = MANIFEST_TYPES.filter((t) => types.includes(t.key));
  const total = ids.length * defs.length;
  let done = 0;
  onProgress?.(0, total);

  for (const id of ids) {
    let inputs;
    try {
      inputs = await loadManifestInputs(id);
    } catch (err) {
      throw new Error(
        `Consignment ${id}: ${err.response?.data?.error || err.message}`,
      );
    }
    for (const def of defs) {
      const captured = [];
      const showDoc = async (html, opts = {}) => {
        captured.push({
          html: buildDocHtml(html, opts),
          title: opts.title || "Document",
          marginMm: parseFloat(opts.pageMargin ?? "10mm") || 0,
          perChild: !!opts.perChild,
        });
      };
      const generate = def.factory({
        includedOrders: inputs.orders,
        options: inputs.options,
        showDoc,
      });
      await generate(...def.args(inputs.values, inputs.orders));
      for (const doc of captured) await htmlToPdfBlob(doc, pdf);
      done += 1;
      onProgress?.(done, total);
    }
  }

  if (!pdf.hasContent) throw new Error("Nothing to print for this selection.");
  return { blob: pdf.output("blob"), defs };
};
