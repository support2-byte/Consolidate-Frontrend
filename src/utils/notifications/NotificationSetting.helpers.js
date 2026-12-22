import { KYC_PATH_BY_COMPANY } from "../../constants/companyBrands";
import { EMAIL_TEMPLATES } from "../../documents/emailTemplate";

export const TABS = [
  {
    index: 0,
    key: "emails",
    label: "Emails",
    batchKey: "emails",
    endpoint: "api/notifications",
  },
  {
    index: 1,
    key: "subscriptions",
    label: "Subscriptions",
    endpoint: "api/notifications/subscriptions",
  },
  {
    index: 2,
    key: "kyc",
    label: "KYC Emails",
    batchKey: "kyc",
    endpoint: "api/kyc/emails",
    resendEndpoint: "api/kyc/emails",
    deleteEndpoint: "api/kyc/emails",
  },
  {
    index: 3,
    key: "signing",
    label: "Signing Emails",
    batchKey: "signing",
    endpoint: "api/notifications/signing-emails",
    resendEndpoint: "api/notifications/signing-emails",
    deleteEndpoint: "api/notifications/signing-emails",
  },
  {
    index: 4,
    key: "invoice",
    label: "Invoice Emails",
    batchKey: "invoice",
    endpoint: "api/notifications/invoice-emails",
    resendEndpoint: "api/notifications/invoice-emails",
    deleteEndpoint: "api/notifications/invoice-emails",
  },
  {
    index: 5,
    key: "report",
    label: "Report Emails",
    endpoint: "api/notifications/report-emails",
    resendEndpoint: "api/notifications/report-emails",
    deleteEndpoint: "api/notifications/report-emails",
  },
  {
    index: 6,
    key: "storage",
    label: "Storage Reminders",
    batchKey: "storageReminder",
    endpoint: "api/notifications/storage-reminder-emails",
    resendEndpoint: "api/notifications/storage-reminder-emails",
    deleteEndpoint: "api/notifications/storage-reminder-emails",
  },
];

export const HIDDEN_COLUMNS = new Set([
  "id",
  "total_qty",
  "total_weight",
  "sender_name",
  "company",
  "company_logo_url",
  "subject",
  "message",
  "items",
  "item_status",
  "recipient_id",
  "public_ref",
  "party_uuid",
  "order_id",
  "item_ref_tip",
]);

export const DATE_COLUMNS = new Set([
  "created_at",
  "updated_at",
  "sent_at",
  "booking_submitted_at",
  "submitted_at",
  "report_day",
]);

export const EMAIL_STATUS_COLORS = {
  sent: {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#e8f5e9"),
    text: (t) => (t.palette.mode === "dark" ? "#9edba1" : "#2e7d32"),
  },
  pending: {
    bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
    text: (t) => (t.palette.mode === "dark" ? "#ebb88e" : "#ef6c00"),
  },
  failed: {
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#ffebee"),
    text: (t) => (t.palette.mode === "dark" ? "#e99191" : "#c62828"),
  },
  processing: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e3f2fd"),
    text: (t) => (t.palette.mode === "dark" ? "#8ebaeb" : "#1565c0"),
  },
  skipped: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

export const COMPANY_COLORS = {
  RGSL: {
    bg: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e6f3f1"),
    text: (t) => (t.palette.mode === "dark" ? "#90eadf" : "#0f4f47"),
  },
  MF: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#eef0fb"),
    text: (t) => (t.palette.mode === "dark" ? "#979de3" : "#1a2060"),
  },
  CAS: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e8eef5"),
    text: (t) => (t.palette.mode === "dark" ? "#8ebdeb" : "#03182d"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

export const EMAIL_TYPE_COLORS = {
  order_created: {
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#ede7f6"),
    text: (t) => (t.palette.mode === "dark" ? "#ad96e3" : "#512da8"),
  },
  order_update: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    text: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
  },
  order_status_update: {
    bg: (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e1f5fe"),
    text: (t) => (t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd"),
  },
  container_assigned: {
    bg: (t) => (t.palette.mode === "dark" ? "#3c2957" : "#f3e5f5"),
    text: (t) => (t.palette.mode === "dark" ? "#cf90ea" : "#7b1fa2"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

export const RECIPIENT_TYPE_COLORS = {
  receiver: {
    bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#fce4ec"),
    text: (t) => (t.palette.mode === "dark" ? "#eb8eb3" : "#c2185b"),
  },
  sender: {
    bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#f1f8e9"),
    text: (t) => (t.palette.mode === "dark" ? "#bbdc9d" : "#689f38"),
  },
  default: {
    bg: (t) => (t.palette.mode === "dark" ? "#243044" : "#f5f5f5"),
    text: "text.secondary",
  },
};

export const getColors = (map, key) => map[key] || map.default;

export const formatLabel = (key) => {
  if (!key) return "";
  return String(key)
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

export const formatDate = (val) => {
  if (!val) return "-";
  const d = new Date(val);
  return isNaN(d.getTime()) ? val : d.toLocaleString();
};

const FORM_BASE_URL = import.meta.env.VITE_FORM_URL || "http://localhost:5174";

const STATUS_ACTION_LINKS = {
  "order created": {
    recipientType: "sender",
    heading: "Want to schedule your drop-off?",
    links: [
      {
        path: "drop-off-request",
        text: "Schedule Drop-off",
        description:
          "Choose a pickup date and zone so we can collect your shipment from your address.",
      },
    ],
  },
  "shipment delivered": {
    recipientType: "receiver",
    heading: "Your shipment has arrived. What would you like to do next?",
    links: [
      {
        path: "purchase-storage",
        text: "Arrange Storage",
        description:
          "Need more time before collecting? Request storage space for your goods.",
      },
      {
        path: "request-delivery",
        text: "Request Delivery",
        description:
          "Want it brought to you? Request delivery to your address.",
      },
    ],
  },
};

const buildActionLinksHtml = (statusLabel, itemRef, recipientType) => {
  const config =
    STATUS_ACTION_LINKS[
      String(statusLabel || "")
        .trim()
        .toLowerCase()
    ];

  if (!config) return "";

  if (
    !config ||
    config.recipientType !== String(recipientType || "").toLowerCase()
  ) {
    return "";
  }

  const width = Math.floor(100 / config.links.length);
  const cells = config.links
    .map(
      (link) =>
        `<td style="vertical-align:top;width:${width}%;padding:0 10px 0 0"><p style="margin:0 0 6px;font-size:13px;color:#475569">${link.description}</p><a class="cta" style="margin:0" href="${FORM_BASE_URL}/${link.path}/${encodeURIComponent(itemRef)}" target="_blank" rel="noopener noreferrer">${link.text}</a></td>`,
    )
    .join("");

  return `<div style="margin-top:18px"><p style="margin:0;font-weight:700;color:#0f172a">${config.heading}</p><table role="presentation" style="width:100%;margin-top:14px;border-collapse:collapse"><tr>${cells}</tr></table></div>`;
};

const resolveStatusLabel = (row) =>
  row.email_type === "order_created"
    ? "Order Created"
    : row.item_status ||
      row.status_label ||
      formatLabel(row.email_type || "Status Update");

export const buildTemplateData = (row) => {
  const label = resolveStatusLabel(row);
  const isCreatedEmail = row.email_type === "order_created";
  const isCreatedLabel = label.toLowerCase() === "order created";

  return {
    recipientName: row.recipient_name || "Customer",
    statusLabel: label,
    statusMsg:
      "Sample message — the exact wording is generated when the email is sent.",
    refId: row.tracking_id || "—",
    orderId: row.order_form_no || "—",
    route: "Sample Port of Loading → Sample Port of Delivery",
    eta: "Sample ETA",
    lastUpdated: formatDate(row.created_at),
    year: new Date().getFullYear(),
    trackLink: `https://trackorder.royalgulfshipping.com/?ref=${encodeURIComponent(row.tracking_id || "")}`,
    actionLinks:
      isCreatedEmail === isCreatedLabel
        ? buildActionLinksHtml(
            label,
            row.tracking_id || "—",
            row.recipient_type,
          )
        : "",
  };
};

export const buildKycTemplateData = (row) => ({
  recipientName: row.customer_name || "Valued Customer",
  formUrl:
    KYC_PATH_BY_COMPANY[row.company] && row.customer_id && row.form_token
      ? `${FORM_BASE_URL}/${KYC_PATH_BY_COMPANY[row.company]}/${row.customer_id}/${row.form_token}`
      : "#",
  year: new Date().getFullYear(),
});

const buildItemsSectionHtml = (items) => {
  if (!Array.isArray(items) || items.length === 0) return "";
  const rows = items
    .map(
      (it) => `
        <tr>
          <td>${it.category || "—"}</td>
          <td>${it.subcategory || "—"}</td>
          <td>${it.type || "—"}</td>
          <td>${it.qty ?? "—"}</td>
          <td>${it.weight ?? "—"} KG</td>
          <td>${it.placeOfLoading || "—"}</td>
          <td>${it.placeOfDestination || "—"}</td>
        </tr>`,
    )
    .join("");
  return `<div class="info-box" style="margin-top: 16px;">
      <div class="info-title"><i class="fas fa-boxes-stacked"></i> Items</div>
      <table class="items-table" role="presentation">
        <thead><tr><th>Category</th><th>Subcategory</th><th>Type</th><th>Qty</th><th>Weight</th><th>Loading</th><th>Destination</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
};

export const buildConfirmationTemplateData = (row) => ({
  recipientName: row.recipient_name || "Customer",
  introText: `${row.company || "Royal Gulf Shipping & Logistics"} has prepared a booking confirmation in which you are named as the ${row.party_type === "sender" ? "sender" : "receiver"}${
    (row.party_type === "sender" ? row.receiver_name : row.sender_name)
      ? `, ${row.party_type === "sender" ? "shipping to" : "receiving from"} ${row.party_type === "sender" ? row.receiver_name : row.sender_name}`
      : ""
  }. Please review the details below and complete your form using the button.`,
  messageSection: row.message
    ? `<div class="info-box" style="margin-top:0;margin-bottom:24px"><p style="margin:0;white-space:pre-line">${row.message}</p></div>`
    : "",
  companyName:
    row.company || row.company_name || "Royal Gulf Shipping & Logistics",
  companyLogo:
    row.company_logo_url ||
    "https://royalgulfshipping.com/wp-content/uploads/2025/09/royalgulflogo-1.jpeg",
  subject: row.subject || "Order Confirmation",
  message: row.message || "Sample message — actual content shown at send time.",
  mode: row.mode || "—",
  totalQty: row.total_qty ?? "—",
  totalWeight: row.total_weight ?? "—",
  lastUpdated: formatDate(row.created_at),
  itemsSection: buildItemsSectionHtml(row.items),
  viewLink:
    row.form_id && row.party_uuid
      ? `${FORM_BASE_URL}/booking-confirmation/${row.party_uuid}/${row.party_type}`
      : "#",
  year: new Date().getFullYear(),
});

export const buildInvoiceTemplateData = (row) => ({
  recipientName: row.recipient_name || "Valued Customer",
  invoiceId: row.invoice_id || "—",
  itemRef: row.item_ref || "—",
  amount: row.amount ? ` AED ${row.amount}` : "—",
  invoiceLink:
    row.public_ref || row.invoice_id
      ? `${FORM_BASE_URL}/invoice-payment/${encodeURIComponent(row.public_ref || row.invoice_id)}`
      : "#",
  lastUpdated: formatDate(row.created_at),
  year: new Date().getFullYear(),
});

export const renderTemplate = (templateKey, data) => {
  const template = EMAIL_TEMPLATES[templateKey];
  if (!template) return null;
  return template
    .replace("<head>", '<head><base target="_blank">')
    .replace(/{{\s*(\w+)\s*}}/g, (_, key) =>
      data[key] !== undefined && data[key] !== null ? String(data[key]) : "",
    );
};

export const BATCH_SIZE = 20;

export const PAUSE_MINUTES = 15;

export const QUEUE_DESCRIPTIONS = {
  emails: "Order and shipment status notifications",
  kyc: "KYC form request emails to customers",
  confirmation: "Booking confirmation emails with OTP",
  invoice: "Invoice payment emails",
  signing: "Document signing emails with secure link and verification code",
  storageReminder:
    "Daily storage charge reminders to receivers with uncollected cargo",
};

export const formatDuration = (totalMinutes) => {
  if (totalMinutes < 1) return "less than a minute";
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
};
