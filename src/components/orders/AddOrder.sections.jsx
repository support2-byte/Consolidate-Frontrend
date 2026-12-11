import {
  Stack,
  Box,
  MenuItem,
  Accordion,
  AccordionSummary,
  Chip,
  AccordionDetails,
  Typography,
  Button,
  Switch,
  FormControl,
  RadioGroup,
  FormControlLabel,
  Radio,
  Autocomplete,
  Tooltip,
  Checkbox,
  IconButton,
  TextField,
  InputLabel,
  Select,
  Paper,
  Grid,
  Divider,
  CircularProgress,
} from "@mui/material";
import { CustomTextField, CustomSelect } from "./AddOrder.parts";
import { types } from "../../utils/orders/AddOrder.helpers";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import { toast } from "react-toastify";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import CloseIcon from "@mui/icons-material/Close";
import DialogContent from "@mui/material/DialogContent";
import {
  getPreviewKind,
  downloadFile,
} from "../../utils/orders/AddOrder.helpers";
import DownloadIcon from "@mui/icons-material/Download";
import DialogActions from "@mui/material/DialogActions";

export const OrderIdentitySection = ({
  errors,
  filterPlaces,
  formData,
  handleChange,
  isFieldDisabled,
}) => (
  <Stack spacing={3} mb={4}>
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        gap: 2,
        alignItems: "stretch",
      }}
    >
      <CustomTextField
        label="Booking Ref"
        name="bookingRef"
        value={formData.bookingRef}
        onChange={handleChange}
        error={!!errors.bookingRef}
        helperText={errors.bookingRef}
        disabled={isFieldDisabled("bookingRef")}
      />
      <CustomTextField
        label="RGSL Booking Number"
        name="rglBookingNumber"
        value={formData.rglBookingNumber}
        onChange={handleChange}
        error={!!errors.rglBookingNumber}
        helperText={errors.rglBookingNumber}
        required
        disabled={isFieldDisabled("rglBookingNumber")}
      />
    </Box>
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        gap: 2,
        alignItems: "stretch",
      }}
    >
      <CustomSelect
        label="Point of Origin"
        name="pointOfOrigin"
        value={
          formData.pointOfOrigin ||
          filterPlaces.find((p) => p.label === "Karachi")?.value ||
          ""
        }
        onChange={handleChange}
        error={!!errors.pointOfOrigin}
        required
        renderValue={(selected) =>
          filterPlaces.find((p) => p.value === selected)?.label || "Karachi"
        }
      >
        {filterPlaces.map((p) => (
          <MenuItem key={p.value} value={p.value}>
            {p.label}
          </MenuItem>
        ))}
      </CustomSelect>
      <CustomSelect
        label="Place of Loading"
        name="placeOfLoading"
        value={formData.placeOfLoading || ""}
        onChange={handleChange}
        error={!!errors.placeOfLoading}
        required
        renderValue={(selected) =>
          filterPlaces.find((p) => p.value === selected)?.label ||
          "Select Place of Loading"
        }
      >
        {filterPlaces.map((p) => (
          <MenuItem key={p.value} value={p.value}>
            {p.label}
          </MenuItem>
        ))}
      </CustomSelect>
    </Box>
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        gap: 2,
        alignItems: "stretch",
      }}
    >
      <CustomSelect
        label="Place of Delivery"
        name="placeOfDelivery"
        value={formData.placeOfDelivery || ""}
        onChange={handleChange}
        error={!!errors.placeOfDelivery}
        required
        renderValue={(selected) =>
          filterPlaces.find((p) => p.value === selected)?.label ||
          "Select Place of Delivery"
        }
      >
        {filterPlaces.map((p) => (
          <MenuItem key={p.value} value={p.value}>
            {p.label}
          </MenuItem>
        ))}
      </CustomSelect>
      <CustomSelect
        label="Final Destination"
        name="finalDestination"
        value={
          formData.finalDestination ||
          filterPlaces.find((p) => p.label === "Dubai")?.value ||
          ""
        }
        onChange={handleChange}
        error={!!errors.finalDestination}
        required
        renderValue={(selected) =>
          filterPlaces.find((p) => p.value === selected)?.label || "Dubai"
        }
      >
        {filterPlaces.map((p) => (
          <MenuItem key={p.value} value={p.value}>
            {p.label}
          </MenuItem>
        ))}
      </CustomSelect>
    </Box>
    <CustomTextField
      label="Order Remarks"
      name="orderRemarks"
      value={formData.orderRemarks}
      onChange={handleChange}
      error={!!errors.orderRemarks}
      helperText={errors.orderRemarks}
      fullWidth
      multiline
      rows={2}
      disabled={isFieldDisabled("orderRemarks")}
    />
  </Stack>
);

export const StatusEmailPanel = ({
  changedEmailCount,
  emailStatuses,
  enabledEmailCount,
  expanded,
  handleAccordionChange,
  isStatusEmailOn,
  setAllStatusEmails,
  setStatusEmailOverrides,
  statusEmailOverrides,
  toggleStatusEmail,
}) => (
  <Accordion
    expanded={expanded.has("emailConfig")}
    onChange={handleAccordionChange("emailConfig")}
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
        bgcolor: expanded.has("emailConfig")
          ? "#0d6c6a"
          : (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
        borderRadius: 2,
        "& .MuiAccordionSummary-content": {
          fontWeight: "bold",
          color: expanded.has("emailConfig") ? "#fff" : "#f58220",
          alignItems: "center",
          gap: 1.5,
          flexWrap: "wrap",
        },
      }}
    >
      <NotificationsActiveOutlinedIcon fontSize="small" />
      Email Notifications by Status
      <Chip
        size="small"
        label={`${enabledEmailCount} of ${emailStatuses.length} on`}
        sx={{
          height: 22,
          fontWeight: 600,
          bgcolor: expanded.has("emailConfig")
            ? "rgba(255,255,255,0.2)"
            : "background.paper",
          color: expanded.has("emailConfig") ? "#fff" : "#f58220",
        }}
      />
      {changedEmailCount > 0 && (
        <Chip
          size="small"
          label={`${changedEmailCount} customised`}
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
      <Stack spacing={2.5}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
        >
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ maxWidth: 720 }}
          >
            Pick which status updates send an email for <b>this order only</b>.
            Switches start from the global status settings and override them
            here. Parties with email notification unchecked are never emailed.
          </Typography>
          <Stack direction="row" spacing={1} flexShrink={0}>
            <Button
              size="small"
              variant="outlined"
              color="success"
              onClick={() => setAllStatusEmails(true)}
              sx={{ textTransform: "none", borderRadius: 5 }}
            >
              Enable all
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => setAllStatusEmails(false)}
              sx={{ textTransform: "none", borderRadius: 5 }}
            >
              Disable all
            </Button>
            <Button
              size="small"
              disabled={changedEmailCount === 0}
              onClick={() => setStatusEmailOverrides({})}
              sx={{
                textTransform: "none",
                borderRadius: 5,
                color: "#f58220",
              }}
            >
              Reset to defaults
            </Button>
          </Stack>
        </Stack>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(4, 1fr)",
            },
            gap: 1.5,
          }}
        >
          {emailStatuses.map((s, idx) => {
            const on = isStatusEmailOn(s);
            const changed = s.order_status in statusEmailOverrides;
            return (
              <Box
                key={s.id ?? s.order_status}
                onClick={() => toggleStatusEmail(s)}
                sx={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  py: 1.25,
                  pl: 2,
                  pr: 1,
                  overflow: "hidden",
                  cursor: "pointer",
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: on ? "#0d6c6a" : "divider",
                  bgcolor: on
                    ? (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#f0f9f8")
                    : "background.paper",
                  transition: "all 0.15s",
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 4,
                    bgcolor: on
                      ? "#0d6c6a"
                      : (t) =>
                          t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0",
                  },
                  "&:hover": {
                    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                  },
                }}
              >
                <Box
                  sx={{
                    width: 26,
                    height: 26,
                    flexShrink: 0,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    bgcolor: on
                      ? "#0d6c6a"
                      : (t) =>
                          t.palette.mode === "dark" ? "#2f3b52" : "#f1f1f1",
                    color: on ? "#fff" : "text.secondary",
                  }}
                >
                  {idx + 1}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 600, lineHeight: 1.3 }}
                    noWrap
                    title={s.order_status}
                  >
                    {s.order_status}
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Typography
                      variant="caption"
                      sx={{
                        color: on
                          ? (t) =>
                              t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"
                          : "text.secondary",
                      }}
                    >
                      {on ? "Email will be sent" : "No email"}
                    </Typography>
                    {changed && (
                      <Chip
                        size="small"
                        label="Changed"
                        sx={{
                          height: 16,
                          fontSize: 10,
                          fontWeight: 700,
                          bgcolor: (t) =>
                            t.palette.mode === "dark" ? "#523e35" : "#fff3e0",
                          color: "#f58220",
                        }}
                      />
                    )}
                  </Stack>
                </Box>
                <Switch
                  size="small"
                  checked={on}
                  color="success"
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => toggleStatusEmail(s)}
                />
              </Box>
            );
          })}
        </Box>
      </Stack>
    </AccordionDetails>
  </Accordion>
);

export const SenderPanel = ({
  errors,
  expanded,
  formData,
  handleAccordionChange,
  handleChange,
  isFieldDisabled,
  isLoading,
  options2,
  searchTerm,
  setSearchTerm,
}) => (
  <Accordion
    expanded={expanded.has("panel1")}
    onChange={handleAccordionChange("panel1")}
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
        bgcolor: expanded.has("panel1")
          ? "#0d6c6a"
          : (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
        borderRadius: 2,
        "& .MuiAccordionSummary-content": {
          fontWeight: "bold",
          color: expanded.has("panel1") ? "#fff" : "#f58220",
        },
      }}
    >
      1. Owner Details
    </AccordionSummary>
    <AccordionDetails sx={{ p: 3, bgcolor: "background.paper" }}>
      <Stack spacing={2}>
        {(() => {
          const ownerNameKey =
            formData.senderType === "sender" ? "senderName" : "receiverName";
          const ownerContactKey =
            formData.senderType === "sender"
              ? "senderContact"
              : "receiverContact";
          const ownerAddressKey =
            formData.senderType === "sender"
              ? "senderAddress"
              : "receiverAddress";
          const ownerEmailKey =
            formData.senderType === "sender" ? "senderEmail" : "receiverEmail";
          const ownerRefKey =
            formData.senderType === "sender" ? "senderRef" : "receiverRef";
          const ownerRemarksKey =
            formData.senderType === "sender"
              ? "senderRemarks"
              : "receiverRemarks";
          const typePrefix =
            formData.senderType === "sender" ? "Sender" : "Receiver";

          const handleOwnerNameChange = (event, newValue) => {
            if (typeof newValue === "string") {
              handleChange({
                target: { name: ownerNameKey, value: newValue },
              });
            } else if (newValue) {
              handleSelectOwner(event, newValue);
            } else {
              const fieldMap = {
                [ownerNameKey]: "",
                [ownerContactKey]: "",
                [ownerAddressKey]: "",
                [ownerEmailKey]: "",
                [ownerRefKey]: "",
                [ownerRemarksKey]: "",
              };
              Object.entries(fieldMap).forEach(([formKey, value]) => {
                handleChange({ target: { name: formKey, value } });
              });
              handleChange({
                target: { name: "selectedSenderOwner", value: "" },
              });
            }
          };

          const handleSelectOwner = (event, value) => {
            if (value && typeof value !== "string") {
              const fieldMap = {
                [ownerNameKey]: value.contact_name || "",
                [ownerContactKey]: value.phone_number || "",
                [ownerAddressKey]: value.address || "",
                [ownerEmailKey]: value.email || "",
                [ownerRefKey]: value.zoho_id || "",
                [ownerRemarksKey]: value.system_notes || value.zoho_notes || "",
              };
              Object.entries(fieldMap).forEach(([formKey, dbValue]) => {
                handleChange({
                  target: { name: formKey, value: dbValue },
                });
              });
              const ownerId = value.zoho_id || value.id;
              handleChange({
                target: {
                  name: "selectedSenderOwner",
                  value: ownerId,
                },
              });
            }
          };

          return (
            <>
              <FormControl component="fieldset" error={!!errors.senderType}>
                <Typography
                  variant="subtitle1"
                  fontWeight="bold"
                  color="#f58220"
                  gutterBottom
                >
                  Select Type
                </Typography>
                <RadioGroup
                  name="senderType"
                  value={formData.senderType}
                  onChange={handleChange}
                  sx={{ flexDirection: "row", gap: 3, mb: 1 }}
                  defaultValue="sender"
                >
                  <FormControlLabel
                    value="sender"
                    control={<Radio />}
                    label="Sender Details"
                  />
                  <FormControlLabel
                    value="receiver"
                    control={<Radio />}
                    label="Receiver Details"
                  />
                </RadioGroup>
                {errors.senderType && (
                  <Typography variant="caption" color="error">
                    {errors.senderType}
                  </Typography>
                )}
              </FormControl>

              <Stack spacing={2}>
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    gap: 2,
                    alignItems: "stretch",
                  }}
                >
                  <Autocomplete
                    options={options2}
                    getOptionDisabled={(option) =>
                      typeof option !== "string" && option.status === false
                    }
                    loading={isLoading}
                    freeSolo={true}
                    getOptionLabel={(option) =>
                      typeof option === "string"
                        ? option
                        : option.contact_name || ""
                    }
                    isOptionEqualToValue={(option, value) => {
                      if (typeof value === "string") {
                        return typeof option === "string"
                          ? option === value
                          : (option.contact_name || "") === value;
                      }
                      return (
                        typeof option !== "string" &&
                        (option.zoho_id === value.zoho_id ||
                          option.id === value.id)
                      );
                    }}
                    value={formData[ownerNameKey] || null}
                    onChange={handleOwnerNameChange}
                    onInputChange={(_, newInputValue) =>
                      setSearchTerm(newInputValue)
                    }
                    renderInput={(params) => (
                      <CustomTextField
                        {...params}
                        label={`Search & Select ${typePrefix}`}
                        error={
                          !!errors[ownerNameKey] || !!errors.selectedSenderOwner
                        }
                        helperText={
                          errors[ownerNameKey] ||
                          errors.selectedSenderOwner ||
                          (isLoading ? "Loading..." : "")
                        }
                        disabled={isFieldDisabled("selectedSenderOwner")}
                        style={{ width: "100%" }}
                      />
                    )}
                    renderOption={(props, option) => (
                      <li
                        {...props}
                        key={
                          typeof option === "string"
                            ? option
                            : option.zoho_id || option.id
                        }
                      >
                        <Tooltip
                          title={
                            typeof option !== "string" &&
                            option.status === false
                              ? "Can't use this as Sender or Receiver, Please contact Admin for further Information"
                              : ""
                          }
                          placement="right"
                        >
                          <div
                            style={{
                              pointerEvents: "auto",
                              width: "100%",
                            }}
                            onClick={(e) => {
                              if (
                                typeof option !== "string" &&
                                option.status === false
                              ) {
                                e.preventDefault();
                                e.stopPropagation();
                              }
                            }}
                          >
                            <strong>
                              {typeof option === "string"
                                ? option
                                : option.contact_name || ""}
                            </strong>
                            {typeof option !== "string" && option.email && (
                              <div
                                style={{
                                  fontSize: "0.875em",
                                  color: "text.secondary",
                                }}
                              >
                                {option.email}
                              </div>
                            )}
                            {typeof option !== "string" &&
                              option.primary_phone && (
                                <div
                                  style={{
                                    fontSize: "0.875em",
                                    color: "text.secondary",
                                  }}
                                >
                                  {option.primary_phone}
                                </div>
                              )}
                          </div>
                        </Tooltip>
                      </li>
                    )}
                    noOptionsText={
                      searchTerm
                        ? `No ${typePrefix.toLowerCase()}s found for "${searchTerm}"`
                        : `Type to search ${typePrefix.toLowerCase()}s`
                    }
                    clearOnBlur={false}
                    selectOnFocus={true}
                    style={{ width: "60%" }}
                  />
                  <CustomTextField
                    label={`${typePrefix} Contact`}
                    name={ownerContactKey}
                    value={formData[ownerContactKey] || ""}
                    onChange={handleChange}
                    error={!!errors[ownerContactKey]}
                    helperText={errors[ownerContactKey]}
                  />
                </Box>
                <CustomTextField
                  label={`${typePrefix} Address`}
                  name={ownerAddressKey}
                  value={formData[ownerAddressKey] || ""}
                  onChange={handleChange}
                  error={!!errors[ownerAddressKey]}
                  helperText={errors[ownerAddressKey]}
                  multiline
                  rows={2}
                />
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    gap: 2,
                    alignItems: "stretch",
                  }}
                >
                  <CustomTextField
                    label={`${typePrefix} Email`}
                    name={ownerEmailKey}
                    value={formData[ownerEmailKey] || ""}
                    onChange={handleChange}
                    error={!!errors[ownerEmailKey]}
                    helperText={errors[ownerEmailKey]}
                  />
                  <CustomTextField
                    label={`${typePrefix} Ref`}
                    value={formData[ownerRefKey] || ""}
                    onChange={handleChange}
                    disabled={isFieldDisabled(ownerRefKey)}
                  />
                </Box>
                <CustomTextField
                  label={`${typePrefix} Remarks`}
                  name={ownerRemarksKey}
                  value={formData[ownerRemarksKey] || ""}
                  onChange={handleChange}
                  error={!!errors[ownerRemarksKey]}
                  helperText={errors[ownerRemarksKey]}
                  multiline
                  rows={2}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!formData.sendEmailNotification}
                      onChange={(e) =>
                        handleChange({
                          target: {
                            name: "sendEmailNotification",
                            value: e.target.checked,
                          },
                        })
                      }
                    />
                  }
                  label={`Send email notification to ${typePrefix} after creating this order`}
                />
              </Stack>
            </>
          );
        })()}
      </Stack>
    </AccordionDetails>
  </Accordion>
);

export const ReceiverPickupSection = ({
  categories,
  categorySubMap,
  duplicateShippingFn,
  emptySd,
  errors,
  handleEmptySdChange,
  i,
  isFieldDisabled,
  listKey,
  recDisabledPrefix,
  removeShippingFn,
  statuses,
}) => (
  <Box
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
      <Typography variant="body2" color="primary" fontWeight="bold">
        Shipping Details 1
      </Typography>
      <Stack direction="row" spacing={1}>
        <IconButton
          onClick={() => duplicateShippingFn(i, 0)}
          size="small"
          title="Duplicate"
          color="primary"
        >
          <ContentCopyIcon />
        </IconButton>
        <IconButton
          onClick={() => removeShippingFn(i, 0)}
          size="small"
          title="Delete"
          color="error"
        >
          <DeleteIcon />
        </IconButton>
      </Stack>
    </Stack>
    <Stack spacing={1.5}>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <CustomTextField
          label="Pickup Location"
          value={emptySd.pickupLocation}
          onChange={(e) =>
            handleEmptySdChange("pickupLocation", e.target.value)
          }
          error={!!errors[`${listKey}[${i}].shippingDetails[0].pickupLocation`]}
          helperText={
            errors[`${listKey}[${i}].shippingDetails[0].pickupLocation`]
          }
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].pickupLocation`,
          )}
        />

        <CustomSelect
          label="Category"
          value={emptySd.category}
          onChange={(e) => handleEmptySdChange("category", e.target.value)}
          error={!!errors[`${listKey}[${i}].shippingDetails[0].category`]}
          helperText={errors[`${listKey}[${i}].shippingDetails[0].category`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].category`,
          )}
          renderValue={(selected) => selected || "Select Category"}
        >
          <MenuItem value="">Select Category</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </CustomSelect>
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <CustomSelect
          label="Subcategory"
          value={emptySd.subcategory}
          onChange={(e) => handleEmptySdChange("subcategory", e.target.value)}
          error={!!errors[`${listKey}[${i}].shippingDetails[0].subcategory`]}
          helperText={errors[`${listKey}[${i}].shippingDetails[0].subcategory`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].subcategory`,
          )}
          renderValue={(selected) => selected || "Select Subcategory"}
        >
          <MenuItem value="">Select Subcategory</MenuItem>
          {(categorySubMap[emptySd.category] || []).map((sc) => (
            <MenuItem key={sc} value={sc}>
              {sc}
            </MenuItem>
          ))}
        </CustomSelect>
        <CustomSelect
          label="Type"
          value={emptySd.type}
          onChange={(e) => handleEmptySdChange("type", e.target.value)}
          error={!!errors[`${listKey}[${i}].shippingDetails[0].type`]}
          helperText={errors[`${listKey}[${i}].shippingDetails[0].type`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].type`,
          )}
          renderValue={(selected) => selected || "Select Type"}
        >
          <MenuItem value="">Select Type</MenuItem>
          {types.map((t) => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </CustomSelect>
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <CustomTextField
          label="Weight"
          value={emptySd.weight}
          onChange={(e) => handleEmptySdChange("weight", e.target.value)}
          error={!!errors[`${listKey}[${i}].shippingDetails[0].weight`]}
          helperText={errors[`${listKey}[${i}].shippingDetails[0].weight`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].weight`,
          )}
        />
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <CustomTextField
          label="Total Number"
          value={emptySd.totalNumber}
          onChange={(e) => handleEmptySdChange("totalNumber", e.target.value)}
          error={!!errors[`${listKey}[${i}].shippingDetails[0].totalNumber`]}
          helperText={errors[`${listKey}[${i}].shippingDetails[0].totalNumber`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].totalNumber`,
          )}
        />
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <CustomSelect
          label="Consignment Status"
          value={emptySd.status || ""}
          onChange={(e) => handleEmptySdChange("status", e.target.value)}
          error={!!errors[`${listKey}[${i}].shippingDetails[0].status`]}
          helperText={errors[`${listKey}[${i}].shippingDetails[0].status`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].status`,
          )}
          renderValue={(selected) => selected || "Select Status"}
        >
          <MenuItem value="">Select Status</MenuItem>
          {statuses.map((s) => (
            <MenuItem key={s.id} value={s.order_status}>
              {s.order_status}
            </MenuItem>
          ))}
        </CustomSelect>
      </Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        <CustomTextField
          label="Delivery Address"
          value={emptySd.deliveryAddress}
          onChange={(e) =>
            handleEmptySdChange("deliveryAddress", e.target.value)
          }
          error={
            !!errors[`${listKey}[${i}].shippingDetails[0].deliveryAddress`]
          }
          helperText={
            errors[`${listKey}[${i}].shippingDetails[0].deliveryAddress`]
          }
          fullWidth
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.shippingDetails[0].deliveryAddress`,
          )}
        />
      </Box>
      <Typography
        variant="body2"
        color="primary"
        fontWeight="bold"
        my={4}
        textAlign="center"
      >
        No Contianer Assigned
      </Typography>
    </Stack>
  </Box>
);

export const ItemCategoryFields = ({
  categories,
  categorySubMap,
  errors,
  handleShippingChangeFn,
  handleShippingChangeWithAutoFill,
  i,
  j,
  listKey,
  sd,
}) => (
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
      label="Category"
      value={sd.category || ""}
      onChange={(e) => handleShippingChangeFn(i, j, "category")(e)}
      error={!!errors[`${listKey}[${i}].shippingDetails[${j}].category`]}
      helperText={errors[`${listKey}[${i}].shippingDetails[${j}].category`]}
      renderValue={(selected) => selected || "Select Category"}
    >
      <MenuItem value="">Select Category</MenuItem>
      {categories.map((c) => (
        <MenuItem key={c} value={c}>
          {c}
        </MenuItem>
      ))}
    </CustomSelect>
    <CustomSelect
      label="Subcategory"
      value={sd.subcategory || ""}
      onChange={(e) => handleShippingChangeFn(i, j, "subcategory")(e)}
      error={!!errors[`${listKey}[${i}].shippingDetails[${j}].subcategory`]}
      helperText={errors[`${listKey}[${i}].shippingDetails[${j}].subcategory`]}
      renderValue={(selected) => selected || "Select Subcategory"}
    >
      <MenuItem value="">Select Subcategory</MenuItem>
      {(categorySubMap[sd.category] || []).map((sc) => (
        <MenuItem key={sc} value={sc}>
          {sc}
        </MenuItem>
      ))}
    </CustomSelect>
    <CustomSelect
      label="Type"
      value={sd.type || ""}
      onChange={(e) => handleShippingChangeFn(i, j, "type")(e)}
      error={!!errors[`${listKey}[${i}].shippingDetails[${j}].type`]}
      helperText={errors[`${listKey}[${i}].shippingDetails[${j}].type`]}
      renderValue={(selected) => selected || "Select Type"}
    >
      <MenuItem value="">Select Unit</MenuItem>
      {types.map((t) => (
        <MenuItem key={t} value={t}>
          {t}
        </MenuItem>
      ))}
    </CustomSelect>
    <CustomTextField
      label="Weight"
      value={sd.weight || ""}
      onChange={handleShippingChangeWithAutoFill(i, j, "weight")}
      error={!!errors[`${listKey}[${i}].shippingDetails[${j}].weight`]}
      helperText={errors[`${listKey}[${i}].shippingDetails[${j}].weight`]}
    />
    <CustomTextField
      label="Total Number"
      value={sd.totalNumber || ""}
      onChange={handleShippingChangeWithAutoFill(i, j, "totalNumber")}
      error={!!errors[`${listKey}[${i}].shippingDetails[${j}].totalNumber`]}
      helperText={errors[`${listKey}[${i}].shippingDetails[${j}].totalNumber`]}
    />
  </Box>
);

export const ContainerDetailsSection = ({
  autocompleteEquality,
  calculateSumAssignTotalBox,
  calculateSumAssignWeight,
  containers,
  errors,
  globalSelectedCids,
  handleContainerDetailChange,
  i,
  j,
  listKey,
  sd,
  statuses,
}) => (
  <Stack spacing={1}>
    <Typography variant="subtitle2" color="primary" fontWeight="bold">
      Container Details
    </Typography>
    {(sd.containerDetails || []).map((cd, k) => {
      const currentContainer = cd.container;
      const currentCid =
        typeof currentContainer === "object"
          ? currentContainer?.cid
          : currentContainer;
      const otherSelectedCids = globalSelectedCids.filter(
        (cid) => cid !== currentCid,
      );
      const availableContainersForCd = containers.filter(
        (c) => !otherSelectedCids.includes(c.cid),
      );
      const displayValue =
        currentContainer && typeof currentContainer === "object"
          ? currentContainer
          : currentCid
            ? availableContainersForCd.find((c) => c.cid === currentCid) ||
              containers.find((c) => c.cid === currentCid)
            : null;
      return (
        <Box
          key={k}
          sx={{
            p: 1,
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
            <Typography variant="body2" color="primary">
              Container {k + 1}
            </Typography>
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
                label="Assign Total Box"
                value={cd.assign_total_box || ""}
                onChange={(e) =>
                  handleContainerDetailChange(
                    j,
                    k,
                    "assignTotalBox",
                  )(e.target.value)
                }
                error={
                  !!errors[
                    `${listKey}[${i}].shippingDetails[${j}].containerDetails[${k}].assignTotalBox`
                  ]
                }
                helperText={
                  errors[
                    `${listKey}[${i}].shippingDetails[${j}].containerDetails[${k}].assignTotalBox`
                  ]
                }
                sx={{
                  width: {
                    xs: "100%",
                    sm: "50%",
                  },
                }}
                disabled={true}
              />
              <CustomTextField
                label="Assign Weight"
                value={cd.assign_weight || ""}
                onChange={(e) =>
                  handleContainerDetailChange(
                    j,
                    k,
                    "assignWeight",
                  )(e.target.value)
                }
                error={
                  !!errors[
                    `${listKey}[${i}].shippingDetails[${j}].containerDetails[${k}].assignWeight`
                  ]
                }
                helperText={
                  errors[
                    `${listKey}[${i}].shippingDetails[${j}].containerDetails[${k}].assignWeight`
                  ]
                }
                sx={{
                  width: {
                    xs: "100%",
                    sm: "50%",
                  },
                }}
                disabled={true}
              />
            </Box>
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
              <Autocomplete
                options={availableContainersForCd}
                value={displayValue}
                onChange={(e, newValue) => {
                  handleContainerDetailChange(j, k, "container")(newValue);
                }}
                getOptionLabel={(option) => option.container_number || ""}
                isOptionEqualToValue={autocompleteEquality}
                renderInput={(params) => (
                  <TextField {...params} label="Container" />
                )}
                sx={{
                  width: {
                    xs: "100%",
                    sm: "50%",
                  },
                }}
                disabled
              />
              <CustomSelect
                label="Status"
                value={cd.status || ""}
                onChange={(e) =>
                  handleContainerDetailChange(j, k, "status")(e.target.value)
                }
                error={
                  !!errors[
                    `${listKey}[${i}].shippingDetails[${j}].containerDetails[${k}].status`
                  ]
                }
                helperText={
                  errors[
                    `${listKey}[${i}].shippingDetails[${j}].containerDetails[${k}].status`
                  ]
                }
                sx={{
                  width: {
                    xs: "100%",
                    sm: "50%",
                  },
                }}
                renderValue={(selected) => selected || "Select Status"}
                disabled={true}
              >
                <MenuItem value="">Select Status</MenuItem>
                {statuses.map((s) => (
                  <MenuItem key={s.id} value={s.order_status}>
                    {s.order_status}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Box>
          </Stack>
        </Box>
      );
    })}
    <Box
      sx={{
        p: 1,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: (t) =>
          t.palette.mode === "dark" ? "#243044" : t.palette.grey[50],
      }}
    >
      <Typography variant="body2" color="primary" fontWeight="bold">
        Total Assign Number: {calculateSumAssignTotalBox(sd).toLocaleString()} |
        Total Assign Weight: {calculateSumAssignWeight(sd).toFixed(2)}
      </Typography>
    </Box>
  </Stack>
);

export const PartyDetailsFields = ({
  errors,
  handleChangeFn,
  handleNameChange,
  i,
  isFieldDisabled,
  isLoading,
  isSenderMode,
  listKey,
  nameField,
  options3,
  rec,
  recDisabledPrefix,
  searchTerm3,
  setSearchTerm3,
  typePrefix,
}) => (
  <Box
    sx={{
      display: "flex",
      flexDirection: { xs: "column", sm: "row" },
      gap: 2,
      alignItems: "stretch",
    }}
  >
    <Autocomplete
      options={options3}
      getOptionDisabled={(option) =>
        typeof option !== "string" && option.status === false
      }
      loading={isLoading}
      freeSolo={true}
      getOptionLabel={(option) =>
        typeof option === "string" ? option : option.contact_name || ""
      }
      isOptionEqualToValue={(option, value) => {
        if (typeof value === "string") {
          return typeof option === "string"
            ? option === value
            : (option.contact_name || "") === value;
        }
        return (
          typeof option !== "string" &&
          (option.zoho_id === value.zoho_id || option.id === value.id)
        );
      }}
      value={rec[nameField] || null}
      onChange={handleNameChange}
      disabled={isFieldDisabled(
        `${recDisabledPrefix}.${isSenderMode ? "senderName" : "receiverName"}`,
      )}
      onInputChange={(_, newInputValue) => setSearchTerm3(newInputValue)}
      renderInput={(params) => (
        <TextField
          {...params}
          label={`${typePrefix} Name`}
          error={!!errors[`${listKey}[${i}].${nameField}`]}
          helperText={errors[`${listKey}[${i}].${nameField}`]}
          disabled={isFieldDisabled(
            `${recDisabledPrefix}.${isSenderMode ? "senderName" : "receiverName"}`,
          )}
          fullWidth
        />
      )}
      renderOption={(props, option) => (
        <li
          {...props}
          key={
            typeof option === "string" ? option : option.zoho_id || option.id
          }
        >
          <Tooltip
            title={
              typeof option !== "string" && option.status === false
                ? "Can't use this as Sender or Receiver"
                : ""
            }
            placement="right"
          >
            <div
              style={{
                pointerEvents: "auto",
                width: "100%",
              }}
              onClick={(e) => {
                if (typeof option !== "string" && option.status === false) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
            >
              <strong>
                {typeof option === "string"
                  ? option
                  : option.contact_name || ""}
              </strong>
              {typeof option !== "string" && option.email && (
                <div
                  style={{
                    fontSize: "0.875em",
                    color: "text.secondary",
                  }}
                >
                  {option.email}
                </div>
              )}
              {typeof option !== "string" && option.primary_phone && (
                <div
                  style={{
                    fontSize: "0.875em",
                    color: "text.secondary",
                  }}
                >
                  {option.primary_phone}
                </div>
              )}
            </div>
          </Tooltip>
        </li>
      )}
      noOptionsText={
        searchTerm3
          ? `No ${typePrefix.toLowerCase()}s found for "${searchTerm3}"`
          : `Type to search ${typePrefix.toLowerCase()}s`
      }
      clearOnBlur={false}
      selectOnFocus={true}
      style={{ width: "50%" }}
    />
    <CustomTextField
      label={`${typePrefix} Contact`}
      value={isSenderMode ? rec.senderContact : rec.receiverContact}
      onChange={handleChangeFn(
        i,
        isSenderMode ? "senderContact" : "receiverContact",
      )}
      error={
        !!errors[
          `${listKey}[${i}].${isSenderMode ? "senderContact" : "receiverContact"}`
        ]
      }
      helperText={
        errors[
          `${listKey}[${i}].${isSenderMode ? "senderContact" : "receiverContact"}`
        ]
      }
      disabled={isFieldDisabled(
        `${recDisabledPrefix}.${isSenderMode ? "senderContact" : "receiverContact"}`,
      )}
    />
  </Box>
);

export const DropOffPanel = ({
  addNewDropOffEntry,
  companies,
  expanded,
  formData,
  handleAccordionChange,
  handleChange,
  removeDropOffEntry,
  setFormData,
  updateDropOffField,
}) => (
  <Accordion
    expanded={expanded.has("panel3")}
    onChange={handleAccordionChange("panel3")}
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
        bgcolor: expanded.has("panel3")
          ? "#0d6c6a"
          : (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
        borderRadius: 2,
        "& .MuiAccordionSummary-content": {
          fontWeight: "bold",
          color: expanded.has("panel3") ? "#fff" : "#f58220",
        },
      }}
    >
      3. Transport & Delivery
    </AccordionSummary>

    <AccordionDetails sx={{ p: 3, bgcolor: "background.paper" }}>
      <Stack spacing={4}>
        <FormControl component="fieldset">
          <Typography variant="h6" color="#f58220" gutterBottom>
            Transport Type *
          </Typography>
          <RadioGroup
            row
            name="transportType"
            value={formData.transportType || "Drop Off"}
            onChange={handleChange}
          >
            <FormControlLabel
              value="Drop Off"
              control={<Radio />}
              label="Drop Off"
            />
            <FormControlLabel
              value="Third Party"
              control={<Radio />}
              label="Third Party"
            />
          </RadioGroup>
        </FormControl>

        {formData.transportType === "Drop Off" && (
          <Stack spacing={3}>
            <Typography variant="h6" color="#f58220">
              Drop Off Details
            </Typography>

            <FormControl fullWidth>
              <InputLabel>Select Receiver for Drop Off *</InputLabel>
              <Select
                value={formData.selectedReceiverForDropOff ?? ""}
                onChange={(e) => {
                  const idx = e.target.value;
                  setFormData((prev) => ({
                    ...prev,
                    selectedReceiverForDropOff: idx,
                    dropOffDetails: {
                      ...prev.dropOffDetails,
                      [idx]: prev.dropOffDetails?.[idx] || [{}],
                    },
                  }));
                }}
                label="Select Receiver for Drop Off *"
              >
                <MenuItem value="">-- Select Receiver --</MenuItem>
                {(formData.receivers || []).map((rec, i) => (
                  <MenuItem key={i} value={i}>
                    {rec.receiverName || `Receiver ${i + 1}`}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {formData.selectedReceiverForDropOff !== "" &&
              formData.selectedReceiverForDropOff !== undefined && (
                <Stack spacing={3}>
                  {(
                    formData.dropOffDetails?.[
                      formData.selectedReceiverForDropOff
                    ] || []
                  ).map((detail, idx) => (
                    <Paper
                      key={idx}
                      elevation={1}
                      sx={{ p: 3, borderRadius: 2 }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          mb: 2,
                        }}
                      >
                        <Typography variant="subtitle1" fontWeight="bold">
                          Drop-Off #{idx + 1}
                        </Typography>
                        {idx > 0 && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => removeDropOffEntry(idx)}
                          >
                            Remove
                          </Button>
                        )}
                      </Box>

                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                          <CustomSelect
                            label="Drop Method *"
                            value={detail.dropMethod || ""}
                            onChange={(e) =>
                              updateDropOffField(
                                idx,
                                "dropMethod",
                                e.target.value,
                              )
                            }
                          >
                            <MenuItem value="">Select Method</MenuItem>
                            <MenuItem value="Drop-Off">Drop-Off</MenuItem>
                            <MenuItem value="RGSL Pickup">RGSL Pickup</MenuItem>
                          </CustomSelect>
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                          <CustomTextField
                            label="Person Name *"
                            value={detail.dropoffName || ""}
                            onChange={(e) =>
                              updateDropOffField(
                                idx,
                                "dropoffName",
                                e.target.value,
                              )
                            }
                          />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                          <CustomTextField
                            label="CNIC / ID"
                            value={detail.dropOffCnic || ""}
                            onChange={(e) =>
                              updateDropOffField(
                                idx,
                                "dropOffCnic",
                                e.target.value,
                              )
                            }
                          />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                          <CustomTextField
                            label="Mobile Number"
                            value={detail.dropOffMobile || ""}
                            onChange={(e) =>
                              updateDropOffField(
                                idx,
                                "dropOffMobile",
                                e.target.value,
                              )
                            }
                          />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                          <CustomTextField
                            label="Plate No (Optional)"
                            value={detail.plateNo || ""}
                            onChange={(e) =>
                              updateDropOffField(idx, "plateNo", e.target.value)
                            }
                          />
                        </Grid>

                        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                          <CustomTextField
                            label="Drop Date"
                            type="date"
                            value={detail.dropDate || ""}
                            onChange={(e) =>
                              updateDropOffField(
                                idx,
                                "dropDate",
                                e.target.value,
                              )
                            }
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                      </Grid>
                    </Paper>
                  ))}

                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={addNewDropOffEntry}
                    sx={{ alignSelf: "flex-start" }}
                  >
                    Add Another Drop-Off Entry
                  </Button>
                </Stack>
              )}
          </Stack>
        )}

        {formData.transportType === "Third Party" && (
          <Stack spacing={3}>
            <Typography variant="h6" color="#f58220">
              Third Party Transport
            </Typography>

            <CustomSelect
              label="Transport Company"
              name="thirdPartyTransport"
              value={formData.thirdPartyTransport || ""}
              onChange={handleChange}
            >
              {companies.map((c) => (
                <MenuItem key={c.value} value={c.value}>
                  {c.label}
                </MenuItem>
              ))}
            </CustomSelect>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <CustomTextField
                  label="Driver Name"
                  name="driverName"
                  value={formData.driverName || ""}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <CustomTextField
                  label="Driver Contact"
                  name="driverContact"
                  value={formData.driverContact || ""}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <CustomTextField
                  label="Driver NIC"
                  name="driverNic"
                  value={formData.driverNic || ""}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <CustomTextField
                  label="Pickup Location"
                  name="driverPickupLocation"
                  value={formData.driverPickupLocation || ""}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12}>
                <CustomTextField
                  label="Truck Number"
                  name="truckNumber"
                  value={formData.truckNumber || ""}
                  onChange={handleChange}
                />
              </Grid>
            </Grid>
          </Stack>
        )}
      </Stack>
    </AccordionDetails>
  </Accordion>
);

export const SummaryPanel = ({
  expanded,
  filterPlaces,
  firstPanel2Item,
  formData,
  handleAccordionChange,
  ownerName,
}) => (
  <Accordion
    expanded={expanded.has("panel4")}
    onChange={handleAccordionChange("panel4")}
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
        bgcolor: expanded.has("panel4")
          ? "#0d6c6a"
          : (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
        borderRadius: 2,
        "& .MuiAccordionSummary-content": {
          fontWeight: "bold",
          color: expanded.has("panel4") ? "#fff" : "#f58220",
        },
      }}
    >
      4. Order Summary
    </AccordionSummary>
    <AccordionDetails sx={{ p: 3, bgcolor: "background.paper" }}>
      <Stack spacing={2}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Booking Ref:
          </Typography>
          <Chip
            label={formData.bookingRef || "-"}
            variant="outlined"
            color="primary"
          />
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Point of Origin:
          </Typography>
          <Typography variant="body1">
            {filterPlaces.find((p) => p.value === formData.pointOfOrigin)
              ?.label || "-"}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Place of Loading:
          </Typography>
          <Typography variant="body1">
            {filterPlaces.find((p) => p.value === formData.placeOfLoading)
              ?.label || "-"}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Final Destination:
          </Typography>
          <Typography variant="body1">
            {filterPlaces.find((p) => p.value === formData.finalDestination)
              ?.label || "-"}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Owner:
          </Typography>
          <Typography variant="body1">{ownerName || "-"}</Typography>
        </Stack>
        <Stack spacing={1}>
          <Typography variant="body1" fontWeight="medium">
            {formData.senderType === "sender" ? "Receivers:" : "Senders:"}
          </Typography>
          {(formData.senderType === "sender"
            ? formData.receivers
            : formData.senders
          ).map((rec, i) => (
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              key={i}
            >
              <Chip
                sx={{ p: 2 }}
                label={
                  formData.senderType === "sender"
                    ? rec.receiverName
                    : rec.senderName ||
                      `${formData.senderType === "sender" ? "Receiver" : "Sender"} ${i + 1}`
                }
                size="small"
                color="primary"
                variant="outlined"
              />
              <Typography variant="body2" color="text.secondary">
                Delivered:{" "}
                {(rec.shippingDetails || []).reduce(
                  (sum, sd) => sum + (parseInt(sd.deliveredQty || 0) || 0),
                  0,
                )}{" "}
                /{" "}
                {(rec.shippingDetails || []).reduce(
                  (sum, sd) => sum + (parseInt(sd.totalNumber || 0) || 0),
                  0,
                )}{" "}
                items
              </Typography>
            </Stack>
          ))}
        </Stack>
        {formData.receivers.some(
          (rec) => rec.containers && rec.containers.length > 0,
        ) && (
          <Stack spacing={1}>
            <Typography variant="body1" fontWeight="medium">
              Assigned Containers:
            </Typography>
            {formData.receivers
              ?.flatMap((rec) => rec.containers || [])
              .map((cont, i) => (
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  key={i}
                >
                  <Chip
                    sx={{ p: 2 }}
                    label={cont}
                    color="info"
                    size="small"
                    variant="outlined"
                  />
                </Stack>
              ))}
          </Stack>
        )}
        <Divider />
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Total Items (All{" "}
            {formData.senderType === "sender" ? "Receivers" : "Senders"}
            ):
          </Typography>
          <Chip
            label={formData.globalTotalItems || "-"}
            variant="outlined"
            color="success"
          />
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Shipping Line:
          </Typography>
          <Typography variant="body1">
            {firstPanel2Item.shippingLine || "-"}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            ETA:
          </Typography>
          <Typography variant="body1">{firstPanel2Item.eta || "-"}</Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body1" fontWeight="medium">
            Transport Type:
          </Typography>
          <Typography variant="body1">
            {formData.transportType || "-"}
          </Typography>
        </Stack>
      </Stack>
    </AccordionDetails>
  </Accordion>
);

export const AttachmentsPanel = ({
  expanded,
  formData,
  handleAccordionChange,
  handleFileUpload,
  openPreview,
  setFormData,
}) => (
  <Accordion
    expanded={expanded.has("panel5")}
    onChange={handleAccordionChange("panel5")}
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
        bgcolor: expanded.has("panel5")
          ? "#0d6c6a"
          : (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff3e0"),
        borderRadius: 2,
        "& .MuiAccordionSummary-content": {
          fontWeight: "bold",
          color: expanded.has("panel5") ? "#fff" : "#f58220",
        },
      }}
    >
      5. Attachments
    </AccordionSummary>
    <AccordionDetails sx={{ p: 3, bgcolor: "background.paper" }}>
      <Stack spacing={2}>
        <Button
          variant="outlined"
          component="label"
          sx={{
            borderRadius: 2,
            borderColor: "#f58220",
            color: "#f58220",
            px: 3,
          }}
        >
          Upload File
          <input type="file" hidden multiple onChange={handleFileUpload} />
        </Button>
        {Array.isArray(formData.attachments) &&
          formData.attachments.length > 0 && (
            <Stack spacing={1} direction="row" flexWrap="wrap" gap={1}>
              {formData.attachments.map((attachment, i) => {
                const isLocalFile = attachment instanceof File;
                const label = isLocalFile
                  ? attachment.name
                  : attachment?.originalname ||
                    attachment?.filename ||
                    (typeof attachment === "string"
                      ? attachment.split("/").pop()
                      : "File");
                const remoteUrl = isLocalFile
                  ? null
                  : typeof attachment === "string"
                    ? attachment
                    : attachment?.url;
                const canPreview = isLocalFile || !!remoteUrl;

                return (
                  <Chip
                    key={i}
                    label={label}
                    color="secondary"
                    size="small"
                    variant="outlined"
                    onClick={() => {
                      if (isLocalFile) {
                        openPreview(
                          URL.createObjectURL(attachment),
                          attachment.name,
                          attachment.type,
                          true,
                        );
                      } else if (remoteUrl) {
                        openPreview(
                          remoteUrl,
                          label,
                          attachment?.mimetype || "",
                          false,
                        );
                      } else {
                        toast.warning("No file URL available");
                      }
                    }}
                    onDelete={() =>
                      setFormData((prev) => ({
                        ...prev,
                        attachments: prev.attachments.filter(
                          (_, index) => index !== i,
                        ),
                      }))
                    }
                    sx={{
                      cursor: canPreview ? "pointer" : "default",
                      "&:hover": canPreview
                        ? {
                            backgroundColor: "#f58220",
                            color: "white",
                            borderColor: "#f58220",
                          }
                        : {},
                    }}
                    deleteIcon={<DeleteIcon fontSize="small" />}
                  />
                );
              })}
            </Stack>
          )}
      </Stack>
    </AccordionDetails>
  </Accordion>
);

export const PreviewDialog = ({
  closePreview,
  previewMime,
  previewName,
  previewOpen,
  previewSrc,
}) => (
  <Dialog
    open={previewOpen}
    onClose={closePreview}
    maxWidth="lg"
    fullWidth
    PaperProps={{
      sx: { height: "90vh", display: "flex", flexDirection: "column" },
    }}
  >
    <DialogTitle sx={{ position: "relative", pr: 6 }}>
      File Preview — {previewName || "Attachment"}
      <IconButton
        onClick={closePreview}
        sx={{ position: "absolute", right: 8, top: 8 }}
      >
        <CloseIcon />
      </IconButton>
    </DialogTitle>

    <DialogContent
      sx={{
        p: 3,
        flex: 1,
        overflow: "auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: previewSrc ? "center" : "flex-start",
      }}
    >
      {!previewSrc ? (
        <Typography color="text.secondary">No preview available</Typography>
      ) : (
        (() => {
          const kind = getPreviewKind(previewSrc, previewName, previewMime);
          if (kind === "image") {
            return (
              <img
                src={previewSrc}
                alt={previewName || "Preview"}
                style={{
                  maxWidth: "100%",
                  maxHeight: "75vh",
                  objectFit: "contain",
                  borderRadius: 8,
                  boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                  background: (t) =>
                    t.palette.mode === "dark" ? "#243044" : "#f8f9fa",
                }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.style.display = "none";
                  toast.warning(
                    "Failed to load image preview. Try Download instead.",
                  );
                }}
              />
            );
          }
          if (kind === "pdf") {
            return (
              <Box
                sx={{
                  width: "100%",
                  height: "75vh",
                  borderRadius: 2,
                  overflow: "hidden",
                  boxShadow: 3,
                }}
              >
                <iframe
                  src={previewSrc}
                  title="PDF Preview"
                  width="100%"
                  height="100%"
                  style={{ border: "none" }}
                />
              </Box>
            );
          }
          return (
            <Box
              sx={{
                textAlign: "center",
                py: 8,
                px: 4,
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#2a374c" : t.palette.grey[100],
                borderRadius: 2,
                width: "100%",
                maxWidth: 500,
              }}
            >
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Preview not available for this file type
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {previewName}
              </Typography>
              <Button
                variant="contained"
                startIcon={<DownloadIcon />}
                onClick={() => downloadFile(previewSrc, previewName)}
                sx={{ mt: 2 }}
              >
                Download File
              </Button>
            </Box>
          );
        })()
      )}
    </DialogContent>

    <DialogActions>
      <Button onClick={closePreview}>Close</Button>
      {previewSrc && (
        <>
          <Button
            variant="outlined"
            onClick={() =>
              window.open(previewSrc, "_blank", "noopener,noreferrer")
            }
          >
            Open in New Tab
          </Button>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => downloadFile(previewSrc, previewName)}
          >
            Download
          </Button>
        </>
      )}
    </DialogActions>
  </Dialog>
);

export const ImportDialog = ({
  closeImportModal,
  handleImportDetails,
  importForms,
  importLoading,
  importModalOpen,
  openPreview,
  selectedImportId,
  setSelectedImportId,
}) => (
  <Dialog
    open={importModalOpen}
    onClose={closeImportModal}
    maxWidth="md"
    fullWidth
    PaperProps={{ sx: { borderRadius: 3 } }}
  >
    <DialogTitle sx={{ position: "relative", pr: 6 }}>
      Import from Submitted Booking Form
      <IconButton
        onClick={closeImportModal}
        sx={{ position: "absolute", right: 8, top: 8 }}
      >
        <CloseIcon />
      </IconButton>
    </DialogTitle>

    <DialogContent dividers sx={{ p: 0 }}>
      {importLoading && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            py: 6,
          }}
        >
          <CircularProgress size={28} sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            Loading forms…
          </Typography>
        </Box>
      )}

      {!importLoading && importForms.length === 0 && (
        <Box sx={{ py: 6, textAlign: "center" }}>
          <Typography variant="body2" color="text.secondary">
            No submitted booking forms found.
          </Typography>
        </Box>
      )}

      {!importLoading && importForms.length > 0 && (
        <RadioGroup
          value={selectedImportId}
          onChange={(e) => setSelectedImportId(e.target.value)}
        >
          {importForms.map((form) => {
            const senders = form.senders || [];
            const receivers = form.receivers || [];

            const senderSubmitted = senders.some((s) => s.booking_submitted_at);
            const receiverSubmitted = receivers.some(
              (r) => r.booking_submitted_at,
            );

            const senderHasSignature = senders.some((s) => !!s.signature_url);
            const receiverHasSignature = receivers.some(
              (r) => !!r.signature_url,
            );

            const missingParts = [];
            if (!senderSubmitted) missingParts.push("Sender submission");
            else if (!senderHasSignature) missingParts.push("Sender signature");
            const receiverPending = !receiverSubmitted || !receiverHasSignature;

            const alreadyImported = Boolean(form.imported_order_id);
            const canImport = missingParts.length === 0 && !alreadyImported;
            const senderDocUrl =
              senders.find((s) => s.form_url)?.form_url || null;
            const receiverDocUrl =
              receivers.find((r) => r.form_url)?.form_url || null;
            const doneCount =
              Number(senderSubmitted) + Number(receiverSubmitted);
            return (
              <Box
                key={form.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  px: 2,
                  py: 1.5,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  "&:hover": {
                    bgcolor: (t) =>
                      t.palette.mode === "dark"
                        ? "#243044"
                        : t.palette.grey[50],
                  },
                }}
              >
                <FormControlLabel
                  value={form.id.toString()}
                  control={<Radio />}
                  disabled={!canImport}
                  sx={{ flex: 1, minWidth: 0, mr: 1 }}
                  label={
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {form.form_id} — {form.company?.company || "—"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {form.mode} · {(form.senders || []).length} sender(s) ·{" "}
                        {(form.receivers || []).length} receiver(s) · Qty{" "}
                        {form.total_qty || 0}
                      </Typography>
                      {!alreadyImported && missingParts.length > 0 && (
                        <Typography
                          variant="caption"
                          color="error"
                          display="block"
                        >
                          Missing: {missingParts.join(", ")}
                        </Typography>
                      )}
                      {!alreadyImported &&
                        missingParts.length === 0 &&
                        receiverPending && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                          >
                            Receiver not approved yet. You can still import.
                          </Typography>
                        )}
                    </Box>
                  }
                />
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip
                    size="small"
                    label={
                      alreadyImported
                        ? `Imported · ${form.imported_rgl_booking_number || "—"}`
                        : doneCount === 2
                          ? "Completed"
                          : doneCount === 1
                            ? "Partial"
                            : "Pending"
                    }
                    color={
                      alreadyImported
                        ? "info"
                        : doneCount === 2
                          ? "success"
                          : doneCount === 1
                            ? "warning"
                            : "default"
                    }
                  />
                  <Button
                    size="small"
                    disabled={!senderDocUrl}
                    onClick={() =>
                      openPreview(
                        senderDocUrl,
                        `Sender Form — ${senders[0]?.name || ""}`,
                        "",
                        false,
                      )
                    }
                  >
                    Sender Doc
                  </Button>
                  <Button
                    size="small"
                    disabled={!receiverDocUrl}
                    onClick={() =>
                      openPreview(
                        receiverDocUrl,
                        `Receiver Form — ${receivers[0]?.name || ""}`,
                        "",
                        false,
                      )
                    }
                  >
                    Receiver Doc
                  </Button>
                </Stack>
              </Box>
            );
          })}
        </RadioGroup>
      )}
    </DialogContent>

    <DialogActions sx={{ p: 2 }}>
      <Button onClick={closeImportModal}>Cancel</Button>
      <Button
        variant="contained"
        disabled={!selectedImportId || importLoading}
        onClick={handleImportDetails}
        sx={{
          borderRadius: 2,
          backgroundColor: "#0d6c6a",
          "&:hover": { backgroundColor: "#0d6c6a" },
        }}
      >
        Import Details
      </Button>
    </DialogActions>
  </Dialog>
);
