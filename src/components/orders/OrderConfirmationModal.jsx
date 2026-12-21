import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Typography,
  TextField,
  Button,
  IconButton,
  Paper,
  Grid,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Autocomplete,
  Chip,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { toast } from "react-toastify";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import PrintIcon from "@mui/icons-material/Print";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import BusinessIcon from "@mui/icons-material/Business";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { OrderConfirmation } from "../../generators/orderConfirmationGenerator";
import { api } from "../../libs/client";
import { AppContext } from "../../context/AppContext";
import { buildEmailPreviewHtml } from "../../documents/emailPreview";

const TYPE_OPTIONS = ["Box", "Package", "Bags"];
const MODE_OPTIONS = ["Drop-Off", "Pickup"];

const emptyItem = () => ({
  id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  categoryId: "",
  subcategoryId: "",
  type: "",
  weight: "",
  qty: "",
});

const emptyParty = () => ({
  name: "",
  address: "",
  phone: "",
  email: "",
});

const asText = (v) => {
  if (!v) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "object")
    return [v.address, v.street2, v.city, v.state, v.zip, v.country]
      .map((x) => String(x ?? "").trim())
      .filter(Boolean)
      .join(", ");
  return String(v);
};

const customerToParty = (c) => ({
  name: c.contact_name || c.contact_persons?.[0]?.name || c.company_name || "",
  phone:
    c.primary_phone ||
    c.phone_number ||
    c.contact ||
    c.contact_persons?.[0]?.phone ||
    "",
  email: c.email || c.contact_persons?.[0]?.email || "",
  address:
    asText(c.address) || asText(c.billing_address) || asText(c.zoho_notes),
});

const customerLabel = (c) => c.contact_name || c.company_name || "";

const customerMatches = (options, { inputValue }) => {
  const q = inputValue.trim().toLowerCase();
  if (!q) return options.slice(0, 50);
  return options
    .filter((c) =>
      [c.contact_name, c.company_name, c.email, c.primary_phone, c.phone_number]
        .map((v) => String(v || "").toLowerCase())
        .some((v) => v.includes(q)),
    )
    .slice(0, 50);
};

const CustomerPicker = ({ customers, onPick }) => (
  <Autocomplete
    size="small"
    options={customers}
    value={null}
    blurOnSelect
    clearOnBlur
    filterOptions={customerMatches}
    getOptionLabel={customerLabel}
    isOptionEqualToValue={(a, b) => a.id === b.id}
    noOptionsText="No matching customers"
    onChange={(_, v) => v && onPick(v)}
    renderOption={(props, c) => {
      const { key, ...rest } = props;
      return (
        <li key={c.id ?? c.zoho_id ?? key} {...rest}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap>
              {customerLabel(c)}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {[c.email, c.primary_phone || c.phone_number]
                .filter(Boolean)
                .join(" · ")}
            </Typography>
          </Box>
        </li>
      );
    }}
    renderInput={(params) => (
      <TextField
        {...params}
        label="Fill from existing customer"
        placeholder="Search by name, email or phone"
      />
    )}
  />
);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const splitEmails = (raw) =>
  String(raw)
    .split(/[,;\s]+/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);

const EmailChipInput = ({ label, value, onChange, blocked = [] }) => {
  const [input, setInput] = useState("");

  const commit = (raw) => {
    const parts = splitEmails(raw);
    if (parts.length) onChange([...new Set([...value, ...parts])]);
    setInput("");
  };

  return (
    <Autocomplete
      multiple
      freeSolo
      options={[]}
      value={value}
      inputValue={input}
      onChange={(_, next, reason) => {
        if (reason === "blur") return;
        onChange([...new Set(next.flatMap((v) => splitEmails(v)))]);
        setInput("");
      }}
      onInputChange={(_, text, reason) => {
        if (reason === "input" && /[,;\s]$/.test(text)) {
          commit(text);
          return;
        }
        setInput(text);
      }}
      onBlur={() => {
        if (input.trim()) commit(input);
      }}
      renderTags={(tags, getTagProps) =>
        tags.map((tag, index) => {
          const { key, ...tagProps } = getTagProps({ index });
          const invalid = !EMAIL_PATTERN.test(tag) || blocked.includes(tag);
          return (
            <Chip
              key={key}
              size="small"
              label={tag}
              color={invalid ? "error" : "default"}
              {...tagProps}
            />
          );
        })
      }
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          size="small"
          placeholder="Type an email, press Enter or comma"
        />
      )}
    />
  );
};

const SectionHeader = ({ icon, title }) => (
  <Stack direction="row" spacing={1} alignItems="center">
    {icon}
    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
      {title}
    </Typography>
  </Stack>
);

const DEFAULT_SUBJECT = "Order Confirmation & Acceptance";
const DEFAULT_MESSAGE =
  "Please review the order confirmation details below and confirm your acceptance at your earliest convenience.";

const OrderConfirmationEmailModal = ({
  open,
  onClose,
  companies,
  getPlaceName,
  embedded = false,
}) => {
  const { places, customers } = useContext(AppContext);
  const customerList = useMemo(
    () => (Array.isArray(customers) ? customers : []),
    [customers],
  );

  const [expanded, setExpanded] = useState("company");
  const handleAccordion = (panel) => (_, isExpanded) =>
    setExpanded(isExpanded ? panel : false);

  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [docPreviewHeight, setDocPreviewHeight] = useState(1100);
  const [sending, setSending] = useState(false);
  const [ccEmails, setCcEmails] = useState([]);
  const [bccEmails, setBccEmails] = useState([]);
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);

  const [previewRole, setPreviewRole] = useState("receiver");
  const [previewView, setPreviewView] = useState("form");
  const [portOfLoading, setPortOfLoading] = useState("");
  const [portOfDestination, setPortOfDestination] = useState("");

  const [senderForm, setSenderForm] = useState(emptyParty());
  const [receiverForm, setReceiverForm] = useState(emptyParty());
  const [receiverCompanyName, setReceiverCompanyName] = useState("");
  const [mode, setMode] = useState("");
  const [items, setItems] = useState([emptyItem()]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const fetchOptions = async () => {
      setOptionsLoading(true);
      try {
        const [catRes, subRes] = await Promise.all([
          api.get("api/options/categories/crud"),
          api.get("api/options/subcategories/crud"),
        ]);
        setCategories(catRes.data?.categories || []);
        setSubcategories(subRes.data?.subCategories || []);
      } catch (err) {
        console.log(err);
        toast.error("Failed to load categories/subcategories");
      } finally {
        setOptionsLoading(false);
      }
    };
    fetchOptions();
  }, [open]);

  const printFrameRef = useRef(null);

  const activeCompany =
    companies?.find((c) => c.id === selectedCompanyId) || null;

  const handleSenderChange = (field) => (e) =>
    setSenderForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleReceiverChange = (field) => (e) =>
    setReceiverForm((prev) => ({ ...prev, [field]: e.target.value }));

  const pickSender = (c) => setSenderForm(customerToParty(c));
  const pickReceiver = (c) => {
    setReceiverForm(customerToParty(c));
    if (c.company_name) setReceiverCompanyName(c.company_name);
  };

  const getPortLabel = (id) => {
    if (!id) return "";
    const place = (places || []).find((p) => String(p.id) === String(id));
    if (place) return String(place.port || "").trim() || place.name || "";
    const fromParent = getPlaceName ? getPlaceName(id) : "";
    return fromParent && fromParent !== id ? fromParent : "";
  };

  const senderParty = senderForm.name.trim() ? senderForm : null;
  const receiverParty = receiverForm.name.trim() ? receiverForm : null;

  const previewOrderData = useMemo(() => {
    if (!senderParty || !receiverParty) return null;

    const getCategoryName = (id) =>
      categories.find((c) => String(c.id) === String(id))?.name || "";
    const getSubcategoryName = (id) =>
      subcategories.find((s) => String(s.id) === String(id))?.name || "";

    return {
      sender_name: senderParty.name,
      sender_address: senderParty.address,
      sender_contact: senderParty.phone,
      sender_email: senderParty.email,
      mode,
      items: items
        .filter(
          (i) => i.categoryId || i.subcategoryId || i.type || i.weight || i.qty,
        )
        .map((i) => ({
          portOfLoading: getPortLabel(portOfLoading),
          portOfDestination: getPortLabel(portOfDestination),
          category: getCategoryName(i.categoryId),
          subcategory: getSubcategoryName(i.subcategoryId),
          type: i.type,
          weight: i.weight,
          qty: i.qty,
        })),
      receivers: [
        {
          receiverName: receiverParty.name,
          receiverAddress: receiverParty.address,
          receiverContact: receiverParty.phone,
          receiverEmail: receiverParty.email,
          receiverCompany: receiverCompanyName,
        },
      ],
    };
  }, [
    senderParty,
    receiverParty,
    receiverCompanyName,
    mode,
    items,
    categories,
    subcategories,
    places,
    portOfLoading,
    portOfDestination,
    getPlaceName,
  ]);

  const previewHtml = useMemo(() => {
    if (!activeCompany || !previewOrderData) return "";
    return OrderConfirmation(
      previewOrderData,
      activeCompany,
      getPlaceName,
      previewRole,
    );
  }, [previewOrderData, activeCompany, getPlaceName, previewRole]);

  const emailPreviewHtml = useMemo(() => {
    if (!activeCompany || !previewOrderData) return "";
    const recipient = previewRole === "receiver" ? receiverParty : senderParty;
    return buildEmailPreviewHtml({
      company: activeCompany,
      recipientName: recipient?.name || "",
      message,
      mode,
      items: previewOrderData.items,
      pol: previewOrderData.items[0]?.portOfLoading || "",
      pod: previewOrderData.items[0]?.portOfDestination || "",
    });
  }, [
    activeCompany,
    previewOrderData,
    previewRole,
    receiverParty,
    senderParty,
    message,
    mode,
  ]);

  const handleItemChange = (id, field) => (e) => {
    const value = e.target.value;
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)),
    );
  };

  const handleAddItem = () => setItems((prev) => [...prev, emptyItem()]);
  const handleRemoveItem = (id) =>
    setItems((prev) =>
      prev.length > 1 ? prev.filter((it) => it.id !== id) : prev,
    );

  const handlePrint = () => {
    if (!previewHtml || !printFrameRef.current) return;
    const frame = printFrameRef.current;
    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(previewHtml);
    doc.close();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };

  const handleSendEmail = async () => {
    if (sending) return;

    const senderEmail = senderForm.email.trim().toLowerCase();
    const receiverEmail = receiverForm.email.trim().toLowerCase();
    const bccOnly = bccEmails.filter((e) => !ccEmails.includes(e));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    if (!activeCompany) {
      toast.warning("Select a company to brand the document before sending");
      return;
    }
    if (!senderParty || !receiverParty) {
      toast.warning("Fill in sender and receiver details before sending");
      return;
    }
    const partyFields = ["name", "email", "phone", "address"];
    if (
      partyFields.some((k) => !senderForm[k].trim() || !receiverForm[k].trim())
    ) {
      toast.warning(
        "Name, email, phone and address are required for both sender and receiver",
      );
      return;
    }
    if (
      ![senderEmail, receiverEmail, ...ccEmails, ...bccOnly].every((e) =>
        EMAIL_PATTERN.test(e),
      )
    ) {
      toast.warning("One or more email addresses are invalid");
      return;
    }

    if (senderEmail === receiverEmail) {
      toast.warning("Sender and receiver must use different email addresses");
      return;
    }

    if (
      [...ccEmails, ...bccOnly].some(
        (e) => e === senderEmail || e === receiverEmail,
      )
    ) {
      toast.warning("Remove the sender/receiver email from Cc/Bcc");
      return;
    }

    if (!mode.trim()) {
      toast.warning("Select the shipment mode");
      return;
    }

    if (!portOfLoading || !portOfDestination) {
      toast.warning("Select Place of Loading and Place of Destination");
      return;
    }

    const getCategoryName = (id) =>
      categories.find((c) => String(c.id) === String(id))?.name || "";
    const getSubcategoryName = (id) =>
      subcategories.find((s) => String(s.id) === String(id))?.name || "";

    const payloadItems = items
      .filter(
        (i) => i.categoryId || i.subcategoryId || i.type || i.weight || i.qty,
      )
      .map((i) => ({
        portOfLoadingId: portOfLoading || null,
        portOfLoading: getPortLabel(portOfLoading),
        portOfDestinationId: portOfDestination || null,
        portOfDestination: getPortLabel(portOfDestination),
        categoryId: i.categoryId || null,
        category: getCategoryName(i.categoryId),
        subcategoryId: i.subcategoryId || null,
        subcategory: getSubcategoryName(i.subcategoryId),
        type: i.type,
        weight: i.weight,
        qty: i.qty,
      }));

    try {
      setSending(true);
      const { data } = await api.post("/api/signing/bookings", {
        companyId: activeCompany.id,
        subject,
        message,
        mode,
        sender: {
          name: senderForm.name.trim(),
          address: senderForm.address.trim(),
          phone: senderForm.phone.trim(),
          email: senderEmail,
        },
        receiver: {
          name: receiverForm.name.trim(),
          address: receiverForm.address.trim(),
          phone: receiverForm.phone.trim(),
          email: receiverEmail,
          company: receiverCompanyName.trim(),
        },
        cc: ccEmails,
        bcc: bccOnly,
        items: payloadItems,
      });

      const msg = `Queued ${data.queued} of ${data.total} email(s)`;
      if (data.queued === data.total) {
        toast.success(msg);
        handleClose();
      } else {
        toast.warning(msg);
      }
    } catch (err) {
      console.log(err);
      toast.error(
        err.response?.data?.message || "Failed to queue confirmation emails",
      );
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setCcEmails([]);
    setBccEmails([]);
    setSubject(DEFAULT_SUBJECT);
    setMessage(DEFAULT_MESSAGE);
    setSenderForm(emptyParty());
    setReceiverForm(emptyParty());
    setReceiverCompanyName("");
    setMode("");
    setItems([emptyItem()]);
    setSelectedCompanyId("");
    setExpanded("company");
    setPortOfLoading("");
    setPortOfDestination("");
    setPreviewView("form");
    onClose();
  };

  const accordionSx = {
    boxShadow: "none",
    border: (t) => `1px solid ${t.palette.divider}`,
    borderRadius: "8px !important",
    mb: 1.25,
    "&:before": { display: "none" },
  };

  const Wrapper = embedded ? Box : Dialog;
  const wrapperProps = embedded
    ? {
        sx: {
          height: "100%",
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        },
      }
    : {
        open,
        onClose: handleClose,
        maxWidth: "xl",
        fullWidth: true,
        PaperProps: { sx: { borderRadius: 2, height: "92vh" } },
      };

  return (
    <Wrapper {...wrapperProps}>
      {!embedded && (
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            pb: 1.5,
          }}
        >
          <Typography variant="h6" fontWeight={700}>
            Order Confirmation & Acceptance
          </Typography>
          <IconButton onClick={handleClose} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
      )}
      <DialogContent
        sx={
          embedded
            ? {
                p: 0,
                display: "flex",
                flex: 1,
                minHeight: 0,
                flexDirection: { xs: "column", md: "row" },
                overflowY: { xs: "auto", md: "visible" },
              }
            : {
                p: 0,
                display: "flex",
                height: "100%",
                flexDirection: { xs: "column", md: "row" },
                overflowY: "auto",
              }
        }
      >
        <Box
          sx={{
            width: { xs: "100%", md: 600 },
            flexShrink: 0,
            borderRight: { md: "1px solid" },
            borderBottom: { xs: "1px solid", md: "none" },
            borderColor: "divider",
            p: 2,
            overflowY: { xs: "visible", md: "auto" },
            bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
          }}
        >
          <Accordion
            sx={accordionSx}
            expanded={expanded === "company"}
            onChange={handleAccordion("company")}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <SectionHeader
                icon={
                  <BusinessIcon
                    fontSize="small"
                    sx={{
                      color: (t) =>
                        t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                    }}
                  />
                }
                title="Company"
              />
            </AccordionSummary>
            <AccordionDetails>
              <TextField
                select
                label="Company"
                size="small"
                fullWidth
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
              >
                <MenuItem value="" disabled>
                  Select company
                </MenuItem>
                {(companies || []).map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.company}
                  </MenuItem>
                ))}
              </TextField>
            </AccordionDetails>
          </Accordion>

          <Accordion
            sx={accordionSx}
            expanded={expanded === "parties"}
            onChange={handleAccordion("parties")}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <SectionHeader
                icon={
                  <PeopleAltOutlinedIcon
                    fontSize="small"
                    sx={{
                      color: (t) =>
                        t.palette.mode === "dark" ? "#cf90ea" : "#7b1fa2",
                    }}
                  />
                }
                title="Sender & Receiver"
              />
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={1.5}>
                <Box>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color="text.secondary"
                  >
                    Sender
                  </Typography>
                  <Box sx={{ my: 1 }}>
                    <CustomerPicker
                      customers={customerList}
                      onPick={pickSender}
                    />
                  </Box>
                  <Grid container spacing={1} sx={{ mt: 0.25 }}>
                    <Grid size={{ xs: 6 }}>
                      <TextField
                        label="Name"
                        size="small"
                        fullWidth
                        value={senderForm.name}
                        onChange={handleSenderChange("name")}
                      />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <TextField
                        label="Phone"
                        size="small"
                        fullWidth
                        value={senderForm.phone}
                        onChange={handleSenderChange("phone")}
                      />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <TextField
                        label="Email"
                        size="small"
                        fullWidth
                        value={senderForm.email}
                        onChange={handleSenderChange("email")}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label="Address"
                        size="small"
                        fullWidth
                        value={senderForm.address}
                        onChange={handleSenderChange("address")}
                      />
                    </Grid>
                  </Grid>
                </Box>

                <Box>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color="text.secondary"
                  >
                    Receiver
                  </Typography>
                  <Box sx={{ my: 1 }}>
                    <CustomerPicker
                      customers={customerList}
                      onPick={pickReceiver}
                    />
                  </Box>
                  <Grid container spacing={1} sx={{ mt: 0.25 }}>
                    <Grid size={{ xs: 6 }}>
                      <TextField
                        label="Name"
                        size="small"
                        fullWidth
                        value={receiverForm.name}
                        onChange={handleReceiverChange("name")}
                      />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <TextField
                        label="Phone"
                        size="small"
                        fullWidth
                        value={receiverForm.phone}
                        onChange={handleReceiverChange("phone")}
                      />
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <TextField
                        label="Email"
                        size="small"
                        fullWidth
                        value={receiverForm.email}
                        onChange={handleReceiverChange("email")}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label="Address"
                        size="small"
                        fullWidth
                        value={receiverForm.address}
                        onChange={handleReceiverChange("address")}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label="Receiver Company Name"
                        size="small"
                        fullWidth
                        value={receiverCompanyName}
                        onChange={(e) => setReceiverCompanyName(e.target.value)}
                      />
                    </Grid>
                  </Grid>
                </Box>
              </Stack>
            </AccordionDetails>
          </Accordion>

          <Accordion
            sx={accordionSx}
            expanded={expanded === "shipment"}
            onChange={handleAccordion("shipment")}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <SectionHeader
                icon={
                  <LocalShippingOutlinedIcon
                    fontSize="small"
                    sx={{
                      color: (t) =>
                        t.palette.mode === "dark" ? "#8ec8eb" : "#0277bd",
                    }}
                  />
                }
                title="Shipment Mode"
              />
            </AccordionSummary>
            <AccordionDetails>
              <TextField
                select
                label="Mode"
                size="small"
                fullWidth
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <MenuItem value="" disabled>
                  Select mode
                </MenuItem>
                {MODE_OPTIONS.map((m) => (
                  <MenuItem key={m} value={m}>
                    {m}
                  </MenuItem>
                ))}
              </TextField>
            </AccordionDetails>
          </Accordion>

          <Accordion
            sx={accordionSx}
            expanded={expanded === "items"}
            onChange={handleAccordion("items")}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  width: "100%",
                  pr: 1,
                }}
              >
                <SectionHeader
                  icon={
                    <Inventory2OutlinedIcon
                      fontSize="small"
                      sx={{
                        color: (t) =>
                          t.palette.mode === "dark" ? "#e99191" : "#c62828",
                      }}
                    />
                  }
                  title={`Order Items (${items.length})`}
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={1.5}>
                <Grid container spacing={1}>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      select
                      label="Place of Loading"
                      size="small"
                      fullWidth
                      value={portOfLoading}
                      onChange={(e) => setPortOfLoading(e.target.value)}
                      SelectProps={{
                        renderValue: (v) => getPortLabel(v) || "Select place",
                      }}
                    >
                      <MenuItem value="" disabled>
                        Select place
                      </MenuItem>
                      {(places || []).map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" noWrap>
                              {p.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              noWrap
                            >
                              {String(p.port || "").trim()
                                ? `Shown as: ${String(p.port).trim()}`
                                : "No port set, name will be shown"}
                            </Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      select
                      label="Place of Destination"
                      size="small"
                      fullWidth
                      value={portOfDestination}
                      onChange={(e) => setPortOfDestination(e.target.value)}
                      SelectProps={{
                        renderValue: (v) => getPortLabel(v) || "Select place",
                      }}
                    >
                      <MenuItem value="" disabled>
                        Select place
                      </MenuItem>
                      {(places || []).map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" noWrap>
                              {p.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              noWrap
                            >
                              {String(p.port || "").trim()
                                ? `Shown as: ${String(p.port).trim()}`
                                : "No port set, name will be shown"}
                            </Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                </Grid>
                {items.map((item, idx) => {
                  const filteredSubcategories = subcategories.filter(
                    (s) => String(s.category_id) === String(item.categoryId),
                  );

                  return (
                    <Paper
                      key={item.id}
                      variant="outlined"
                      sx={{ p: 1.5, borderRadius: 1.5 }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1 }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={600}
                        >
                          Item {idx + 1}
                        </Typography>
                        {items.length > 1 && (
                          <IconButton
                            size="small"
                            onClick={() => handleRemoveItem(item.id)}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Stack>
                      <Grid container spacing={1}>
                        <Grid size={{ xs: 6 }}>
                          <TextField
                            select
                            label="Category"
                            size="small"
                            fullWidth
                            value={item.categoryId}
                            onChange={(e) => {
                              const value = e.target.value;
                              setItems((prev) =>
                                prev.map((it) =>
                                  it.id === item.id
                                    ? {
                                        ...it,
                                        categoryId: value,
                                        subcategoryId: "",
                                      }
                                    : it,
                                ),
                              );
                            }}
                          >
                            <MenuItem value="" disabled>
                              {optionsLoading
                                ? "Loading..."
                                : "Select category"}
                            </MenuItem>
                            {categories.map((c) => (
                              <MenuItem key={c.id} value={c.id}>
                                {c.name}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <TextField
                            select
                            label="Subcategory"
                            size="small"
                            fullWidth
                            disabled={!item.categoryId}
                            value={item.subcategoryId}
                            onChange={handleItemChange(
                              item.id,
                              "subcategoryId",
                            )}
                          >
                            <MenuItem value="" disabled>
                              {!item.categoryId
                                ? "Select category first"
                                : "Select subcategory"}
                            </MenuItem>
                            {filteredSubcategories.map((s) => (
                              <MenuItem key={s.id} value={s.id}>
                                {s.name}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 4 }}>
                          <TextField
                            select
                            label="Type"
                            size="small"
                            fullWidth
                            value={item.type}
                            onChange={handleItemChange(item.id, "type")}
                          >
                            <MenuItem value="" disabled>
                              Select type
                            </MenuItem>
                            {TYPE_OPTIONS.map((t) => (
                              <MenuItem key={t} value={t}>
                                {t}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Grid>
                        <Grid size={{ xs: 4 }}>
                          <TextField
                            label="Weight"
                            size="small"
                            fullWidth
                            value={item.weight}
                            type="number"
                            onChange={handleItemChange(item.id, "weight")}
                          />
                        </Grid>
                        <Grid size={{ xs: 4 }}>
                          <TextField
                            label="Qty"
                            size="small"
                            fullWidth
                            type="number"
                            value={item.qty}
                            onChange={handleItemChange(item.id, "qty")}
                          />
                        </Grid>
                      </Grid>
                    </Paper>
                  );
                })}
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={handleAddItem}
                  sx={{ alignSelf: "flex-start" }}
                >
                  Add Item
                </Button>
              </Stack>
            </AccordionDetails>
          </Accordion>

          <Accordion
            sx={accordionSx}
            expanded={expanded === "email"}
            onChange={handleAccordion("email")}
          >
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <SectionHeader
                icon={
                  <EmailOutlinedIcon
                    fontSize="small"
                    sx={{ color: "#f58220" }}
                  />
                }
                title="Email"
              />
            </AccordionSummary>
            <AccordionDetails>
              <Stack spacing={1.25}>
                <TextField
                  label="Receiver (To)"
                  size="small"
                  fullWidth
                  disabled
                  value={receiverForm.email}
                />
                <TextField
                  label="Sender (To)"
                  size="small"
                  fullWidth
                  disabled
                  value={senderForm.email}
                />
                <EmailChipInput
                  label="Cc"
                  value={ccEmails}
                  onChange={setCcEmails}
                  blocked={[
                    senderForm.email.trim().toLowerCase(),
                    receiverForm.email.trim().toLowerCase(),
                  ]}
                />
                <EmailChipInput
                  label="Bcc"
                  value={bccEmails}
                  onChange={setBccEmails}
                  blocked={[
                    senderForm.email.trim().toLowerCase(),
                    receiverForm.email.trim().toLowerCase(),
                  ]}
                />
                <TextField
                  label="Subject"
                  size="small"
                  fullWidth
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <TextField
                  label="Message"
                  size="small"
                  fullWidth
                  multiline
                  minRows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </Stack>
            </AccordionDetails>
          </Accordion>
        </Box>

        <Box
          sx={{
            flex: { xs: "1 0 auto", md: 1 },
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            minHeight: { xs: 420, md: 0 },
            bgcolor: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#eef0f1"),
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{
              px: 2,
              py: 1.25,
              flexWrap: { xs: "wrap", sm: "nowrap" },
              gap: { xs: 1, sm: 0 },
              bgcolor: "background.paper",
              borderBottom: (t) => `1px solid ${t.palette.divider}`,
            }}
          >
            <Stack
              direction="row"
              spacing={2}
              useFlexGap
              sx={{ flexWrap: { xs: "wrap", sm: "nowrap" }, minWidth: 0 }}
            >
              <ToggleButtonGroup
                size="small"
                exclusive
                value={previewRole}
                onChange={(_, v) => v && setPreviewRole(v)}
              >
                <ToggleButton value="receiver">
                  Receiver{receiverParty ? ` — ${receiverParty.name}` : ""}
                </ToggleButton>
                <ToggleButton value="sender">
                  Sender{senderParty ? ` — ${senderParty.name}` : ""}
                </ToggleButton>
              </ToggleButtonGroup>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={previewView}
                onChange={(_, v) => v && setPreviewView(v)}
              >
                <ToggleButton value="form">Form</ToggleButton>
                <ToggleButton value="email">Email</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
            <Button
              size="small"
              startIcon={<PrintIcon />}
              disabled={!previewHtml || previewView !== "form"}
              onClick={handlePrint}
            >
              Print
            </Button>
          </Stack>

          <Box
            sx={{
              flex: 1,
              overflow: "auto",
              display: "flex",
              justifyContent: "center",
              p: { xs: 1, sm: 3 },
            }}
          >
            {!selectedCompanyId ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
                Select a company to preview the branded document.
              </Typography>
            ) : !senderParty || !receiverParty ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
                Fill in sender and receiver details to preview the document.
              </Typography>
            ) : previewView === "email" ? (
              <Paper
                elevation={3}
                sx={{
                  width: 680,
                  maxWidth: "100%",
                  height: "fit-content",
                  bgcolor: "background.paper",
                  overflow: "hidden",
                }}
              >
                <iframe
                  title="email-preview"
                  srcDoc={emailPreviewHtml}
                  style={{ width: "100%", height: 950, border: "none" }}
                />
              </Paper>
            ) : (
              <Paper
                elevation={3}
                sx={{
                  width: "100%",
                  maxWidth: 900,
                  height: "fit-content",
                  bgcolor: "background.paper",
                  overflow: "hidden",
                }}
              >
                <iframe
                  title="document-preview"
                  srcDoc={previewHtml}
                  style={{
                    width: "100%",
                    height: docPreviewHeight,
                    border: "none",
                    display: "block",
                    background: "#fff",
                  }}
                  onLoad={(e) => {
                    const h =
                      e.target.contentDocument?.documentElement?.scrollHeight;
                    if (h) setDocPreviewHeight(h + 8);
                  }}
                />
              </Paper>
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions
        sx={{ p: 2, borderTop: (t) => `1px solid ${t.palette.divider}` }}
      >
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          variant="contained"
          startIcon={<SendIcon />}
          onClick={handleSendEmail}
          sx={{
            backgroundColor: "#f58220",
            "&:hover": { backgroundColor: "#f58220" },
          }}
          disabled={sending}
        >
          Send Email
        </Button>
      </DialogActions>
      <iframe
        ref={printFrameRef}
        title="order-confirmation-print-frame"
        style={{ position: "absolute", width: 0, height: 0, border: "none" }}
      />
    </Wrapper>
  );
};

export default OrderConfirmationEmailModal;
