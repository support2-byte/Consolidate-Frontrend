export const editableInEdit = [
  "transportType",
  "dropMethod",
  "dropoffName",
  "dropOffCnic",
  "dropOffMobile",
  "plateNo",
  "dropDate",
  "collectionMethod",
  "collection_scope",
  "qtyDelivered",
  "clientReceiverName",
  "clientReceiverId",
  "clientReceiverMobile",
  "deliveryDate",
  "thirdPartyTransport",
  "driverName",
  "driverContact",
  "driverNic",
  "driverPickupLocation",
  "truckNumber",
  "receivers[].fullPartial",
  "receivers[].qtyDelivered",
  "receivers[].shippingDetails[].totalNumber",
  "senders[].fullPartial",
  "senders[].qtyDelivered",
  "senders[].shippingDetails[].totalNumber",
  "orderRemarks",
  "receivers[].receiverName",
  "receivers[].receiverContact",
  "receivers[].receiverAddress",
  "receivers[].receiverEmail",
  "receivers[].remarks",
  "receivers[].eta",
  "receivers[].etd",
  "receivers[].shippingLine",
  "receivers[].shippingDetails[].pickupLocation",
  "receivers[].shippingDetails[].category",
  "receivers[].shippingDetails[].subcategory",
  "receivers[].shippingDetails[].type",
  "receivers[].shippingDetails[].weight",
  "receivers[].shippingDetails[].deliveryAddress",
  "receivers[].shippingDetails[].status",
  "receivers[].receiverMarksNumber",
  "senders[].senderMarksNumber",
  "senders[].senderName",
  "senders[].senderContact",
  "senders[].senderAddress",
  "senders[].senderEmail",
  "senders[].remarks",
  "senders[].eta",
  "senders[].etd",
];

export const snakeToCamel = (str) =>
  str.replace(/(_[a-z])/g, (g) => g[1].toUpperCase());

export const camelToSnake = (str) =>
  str.replace(/([A-Z])/g, "_$1").toLowerCase();

export const loadImageAsBase64 = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = url;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
  });

const cleanPath = (s) => (s || "").toLowerCase().split("?")[0].split("#")[0];

export const getPreviewKind = (src, name, mime) => {
  const n = cleanPath(name);
  const u = cleanPath(src);
  if (mime === "application/pdf" || n.endsWith(".pdf") || u.endsWith(".pdf"))
    return "pdf";
  if (
    mime?.startsWith("image/") ||
    /\.(jpe?g|png|gif|webp|bmp|svg)$/.test(n) ||
    /\.(jpe?g|png|gif|webp|bmp|svg)$/.test(u)
  )
    return "image";
  return "other";
};

export const downloadFile = async (src, name) => {
  if (!src) return;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error("Download failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = name || "file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  } catch {
    window.open(src, "_blank", "noopener,noreferrer");
  }
};

export const types = ["Package", "Box", "Bags"];
