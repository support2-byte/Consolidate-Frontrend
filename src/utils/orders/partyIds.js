import { api } from "../../libs/client";

export const CNIC_RE = /^[0-9]{5}-[0-9]{7}-[0-9]$/;
export const EMIRATES_ID_RE = /^784-\d{4}-\d{7}-\d$/;
export const PASSPORT_RE = /^[A-Za-z0-9]{1,30}$/;

export const ID_FIELDS = [
  {
    key: "cnic",
    suffix: "Cnic",
    label: "CNIC",
    placeholder: "00000-0000000-0",
    re: CNIC_RE,
    message: "CNIC must look like 12345-1234567-1",
  },
  {
    key: "emiratesId",
    suffix: "EmiratesId",
    label: "Emirates ID",
    placeholder: "784-0000-0000000-0",
    re: EMIRATES_ID_RE,
    message: "Emirates ID must look like 784-1234-1234567-1",
  },
  {
    key: "passport",
    suffix: "Passport",
    label: "Passport",
    placeholder: "Letters and numbers only",
    re: PASSPORT_RE,
    message: "Passport can only contain letters and numbers, no spaces",
  },
];

export const formatCnic = (value) => {
  const d = String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
};

export const formatEmiratesId = (value) => {
  const d = String(value ?? "")
    .replace(/\D/g, "")
    .slice(0, 15);
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length <= 14) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7, 14)}-${d.slice(14)}`;
};

export const formatPassport = (value) =>
  String(value ?? "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 30);

export const FORMATTERS = {
  cnic: formatCnic,
  emiratesId: formatEmiratesId,
  passport: formatPassport,
};

export const partyIdKeys = (prefix) => ({
  cnic: `${prefix}Cnic`,
  emiratesId: `${prefix}EmiratesId`,
  passport: `${prefix}Passport`,
  zoho: `${prefix}ZohoIds`,
  loading: `${prefix}IdsLoading`,
  notes: `${prefix}ZohoNotes`,
});

export const emptyPartyIdState = (prefix) => {
  const k = partyIdKeys(prefix);
  return {
    [k.cnic]: "",
    [k.emiratesId]: "",
    [k.passport]: "",
    [k.zoho]: { cnic: false, emiratesId: false, passport: false },
    [k.loading]: false,
    [k.notes]: "",
  };
};

export const readPartyIdValues = (obj, prefix) => {
  const k = partyIdKeys(prefix);
  return {
    cnic: obj?.[k.cnic] || "",
    emiratesId: obj?.[k.emiratesId] || "",
    passport: obj?.[k.passport] || "",
  };
};

const validateOne = (obj, prefix, errorPrefix, errors) => {
  const values = readPartyIdValues(obj, prefix);
  let any = false;
  ID_FIELDS.forEach((f) => {
    const v = values[f.key];
    if (!v) return;
    any = true;
    if (!f.re.test(v)) errors[`${errorPrefix}${f.suffix}`] = f.message;
  });
  if (!any) {
    errors[`${errorPrefix}Ids`] =
      "Enter at least one of CNIC, Emirates ID or Passport";
  }
};

export const validatePartyIdsForm = (formData, isEditMode) => {
  const errors = {};
  const ownerPrefix = formData.senderType === "sender" ? "sender" : "receiver";
  const listPrefix = ownerPrefix === "sender" ? "receiver" : "sender";
  const listKey = ownerPrefix === "sender" ? "receivers" : "senders";

  if (!isEditMode) validateOne(formData, ownerPrefix, ownerPrefix, errors);

  (formData[listKey] || []).forEach((rec, i) => {
    if (isEditMode && !rec.isNew) return;
    validateOne(rec, listPrefix, `${listKey}[${i}].${listPrefix}`, errors);
  });

  return errors;
};

const tokens = {};

export const loadZohoPartyIds = async (slot, zohoId, apply) => {
  const id = String(zohoId ?? "").trim();
  const token = (tokens[slot] || 0) + 1;
  tokens[slot] = token;

  if (!/^\d+$/.test(id)) {
    apply(null, false, "");
    return;
  }

  try {
    const res = await api.get(
      `/api/customers/${encodeURIComponent(id)}/party-ids`,
    );
    if (tokens[slot] !== token) return;
    apply(res.data?.ids || null, false, res.data?.notes || "");
  } catch {
    if (tokens[slot] !== token) return;
    apply(null, true, "");
  }
};

export const cancelZohoPartyIds = (slot) => {
  tokens[slot] = (tokens[slot] || 0) + 1;
};

export const buildIdPatch = (prefix, ids, notes = "") => {
  const k = partyIdKeys(prefix);
  const patch = {};
  const zoho = { cnic: false, emiratesId: false, passport: false };
  ID_FIELDS.forEach((f) => {
    const v = ids?.[f.key] || "";
    if (v) {
      patch[k[f.key]] = v;
      zoho[f.key] = true;
    }
  });
  patch[k.zoho] = zoho;
  patch[k.loading] = false;
  patch[k.notes] = notes || "";
  return patch;
};
