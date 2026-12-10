import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Tooltip as TooltipMui,
  Typography,
  Chip,
  Stack,
  FormHelperText,
  TableRow,
  TableCell,
  Link,
  ToggleButtonGroup,
  ToggleButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { alpha } from "@mui/material/styles";
import {
  copyText,
  orange,
  teal,
  fmtEtaDMY,
  FIN,
  outlineBtn,
} from "../../utils/consignments/ConsignmentShared.helpers";
import { getStatusColors } from "../../utils/statusColorsTheme";
import DateRangeIcon from "@mui/icons-material/DateRange";
import SearchIcon from "@mui/icons-material/Search";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import UpdateIcon from "@mui/icons-material/Update";
import dayjs from "dayjs";
import RichTextEditor from "../common/RichTextEditor";
import DownloadIcon from "@mui/icons-material/Download";
import CloseIcon from "@mui/icons-material/Close";

export const CustomTextField = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  type = "text",
  startAdornment,
  endAdornment,
  multiline,
  rows,
  readOnly,
  tooltip,
  required = false,
  copyable = false,
  error,
  helperText,
  ...props
}) => {
  const hasValue =
    value !== undefined && value !== null && String(value).trim() !== "";
  return (
    <TooltipMui title={tooltip || ""}>
      <TextField
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        label={`${label}${required ? "*" : ""}`}
        type={type}
        multiline={multiline}
        rows={rows}
        fullWidth
        error={error}
        helperText={helperText}
        InputProps={{
          startAdornment,
          endAdornment: copyable ? (
            <>
              {endAdornment}
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  edge="end"
                  title="Copy"
                  disabled={!hasValue}
                  onClick={() => copyText(value)}
                >
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            </>
          ) : (
            endAdornment
          ),
          readOnly: readOnly || copyable,
          sx:
            readOnly || copyable
              ? { backgroundColor: "action.hover" }
              : undefined,
        }}
        {...props}
      />
    </TooltipMui>
  );
};

export const CustomSelect = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  options,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => {
  const labelId = `${name}-label`;

  const getSafeValue = (opt) =>
    typeof opt === "object" ? (opt.value ?? opt.label ?? opt.name ?? "") : opt;

  const validValue =
    options.length > 0 && options.some((opt) => getSafeValue(opt) === value)
      ? (value ?? name)
      : options.length === 0 && value
        ? value
        : "";

  return (
    <TooltipMui title={tooltip || ""}>
      <FormControl fullWidth error={error}>
        <InputLabel id={labelId}>{`${label}${required ? "*" : ""}`}</InputLabel>
        <Select
          name={name}
          value={validValue}
          onChange={onChange}
          onBlur={onBlur}
          labelId={labelId}
          label={`${label}${required ? "*" : ""}`}
          {...props}
        >
          {options?.map((opt, index) => {
            const safeKey = getSafeValue(opt) || index.toString();
            const safeValue = getSafeValue(opt);
            const safeText =
              typeof opt === "object"
                ? (opt.label ?? opt.value ?? opt.name ?? "")
                : opt;
            const safeDisabled =
              typeof opt === "object" ? !!opt.disabled : false;
            return (
              <MenuItem key={safeKey} value={safeValue} disabled={safeDisabled}>
                {safeText}
              </MenuItem>
            );
          })}
        </Select>
        {helperText && (
          <Typography variant="caption" color="error">
            {helperText}
          </Typography>
        )}
      </FormControl>
    </TooltipMui>
  );
};

const CustomDatePicker = ({
  name,
  value,
  onChange,
  onBlur,
  label,
  tooltip,
  required = false,
  error,
  helperText,
  ...props
}) => (
  <TooltipMui title={tooltip || ""}>
    <DatePicker
      label={`${label}${required ? "*" : ""}`}
      value={value}
      onChange={(newValue) => onChange({ target: { name, value: newValue } })}
      onClose={onBlur}
      slotProps={{
        textField: {
          fullWidth: true,
          error,
          helperText,
          ...props,
        },
      }}
    />
  </TooltipMui>
);

export const LoadingBtn = ({
  loading = false,
  disabled = false,
  startIcon,
  children,
  ...props
}) => (
  <Button
    disabled={loading || disabled}
    startIcon={
      loading ? <CircularProgress size={16} color="inherit" /> : startIcon
    }
    {...props}
  >
    {children}
  </Button>
);

const StatusChip = ({ status, size, eta }) => {
  const colors = getStatusColors(status);
  return (
    <Chip
      label={
        eta ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              lineHeight: 1.25,
            }}
          >
            <span>{status}</span>
            <span
              style={{ fontSize: "0.65rem", fontWeight: 600, opacity: 0.85 }}
            >
              {eta}
            </span>
          </Box>
        ) : (
          status
        )
      }
      size={size || "small"}
      sx={{
        height: eta ? "auto" : 18,
        py: eta ? 0.5 : 0,
        fontSize: "0.85rem",
        marginLeft: 2,
        padding: eta ? undefined : 2,
        backgroundColor: colors.bg,
        color: colors.text,
        "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
      }}
    />
  );
};

export const ConsignmentMetaRow = ({ statusColors, values }) => (
  <Stack
    direction="row"
    spacing={1}
    alignItems="center"
    flexWrap="wrap"
    sx={{ color: "text.secondary", fontSize: 13 }}
  >
    {values.consignment_number && <span>#{values.consignment_number}</span>}
    {values.originName && values.destinationName && (
      <span>
        · {values.originName.split(",")[0]} →{" "}
        {values.destinationName.split(",")[0]}
      </span>
    )}
    {values.status && (
      <Chip
        label={values.status}
        size="small"
        sx={{
          bgcolor: statusColors.bg,
          color: statusColors.text,
        }}
      />
    )}
  </Stack>
);

export const EformDateField = ({
  errors,
  handleDateBlur,
  handleDateChange,
  touched,
  values,
}) => (
  <CustomDatePicker
    name="eform_date"
    tooltip="Select Date"
    value={values.eform_date}
    onChange={handleDateChange}
    onBlur={() => handleDateBlur("eform_date")}
    label="Eform Date"
    required
    error={touched.eform_date && Boolean(errors.eform_date)}
    helperText={
      touched.eform_date && errors.eform_date ? errors.eform_date : ""
    }
    slotProps={{
      textField: {
        InputProps: {
          startAdornment: <DateRangeIcon sx={{ mr: 1, color: orange }} />,
        },
      },
    }}
  />
);

export const PaymentTermsField = ({
  errors,
  options,
  setTouched,
  setValues,
  touched,
  validateField,
  values,
}) => (
  <FormControl fullWidth error={!!errors.paymentType}>
    <InputLabel id="paymentType-label">Payment Terms*</InputLabel>
    <Select
      labelId="paymentType-label"
      label="Payment Terms*"
      name="paymentType"
      value={values.paymentType || ""}
      onChange={(e) => {
        const newValue = e.target.value || "";
        setValues((prev) => ({
          ...prev,
          paymentType: newValue,
        }));
        if (touched.paymentType) {
          validateField("paymentType", newValue);
        }
        setTouched((prev) => ({
          ...prev,
          paymentType: true,
        }));
      }}
    >
      {options.paymentTypeOptions?.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      )) || null}
    </Select>
    <FormHelperText
      sx={{
        color: errors.paymentType ? "error.main" : "text.secondary",
      }}
    >
      {errors.paymentType || "(Required)"}
    </FormHelperText>
  </FormControl>
);

export const ShipmentSearchBox = ({
  filteredShipments,
  orderRows,
  setShipmentSearch,
  setShipmentStatus,
  shipmentSearch,
  shipmentStatus,
  shipmentStatusOptions,
}) => (
  <>
    <TextField
      size="small"
      sx={{ maxWidth: 800 }}
      placeholder="Search Item Ref No, Booking Ref or Form No"
      value={shipmentSearch}
      onChange={(e) => setShipmentSearch(e.target.value)}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon fontSize="small" />
          </InputAdornment>
        ),
      }}
    />
    <FormControl size="small" sx={{ minWidth: 220 }}>
      <InputLabel id="shipment-status-label">Status</InputLabel>
      <Select
        labelId="shipment-status-label"
        label="Status"
        value={shipmentStatus}
        onChange={(e) => setShipmentStatus(e.target.value)}
      >
        <MenuItem value="">All</MenuItem>
        {shipmentStatusOptions.map((st) => (
          <MenuItem key={st} value={st}>
            {st}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
    <Typography
      variant="body2"
      color="text.secondary"
      sx={{ alignSelf: "center", whiteSpace: "nowrap" }}
    >
      {orderRows.length} orders ·{" "}
      {new Set(filteredShipments.map((s) => s.shippingDetailId)).size} items
    </Typography>
  </>
);

export const OrderRowWithShipments = ({ open, row, toggleOrder }) => (
  <TableRow
    hover
    onClick={() => toggleOrder(row.orderId)}
    sx={{ cursor: "pointer" }}
  >
    <TableCell padding="checkbox">
      <IconButton size="small">
        <ExpandMoreIcon
          fontSize="small"
          sx={{
            transform: open ? "rotate(180deg)" : "none",
            transition: "transform .2s",
          }}
        />
      </IconButton>
    </TableCell>
    <TableCell>{row.bookingRef}</TableCell>
    <TableCell>
      {row.formNo && row.formNo !== "-" ? (
        <Link
          href={`/orders?search=${encodeURIComponent(row.formNo)}`}
          target="_blank"
          rel="noopener noreferrer"
          underline="hover"
          onClick={(e) => e.stopPropagation()}
          sx={{
            fontWeight: 600,
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : teal),
          }}
        >
          {row.formNo}
        </Link>
      ) : (
        row.formNo
      )}
    </TableCell>
    <TableCell>{String(row.pol).substring(0, 15)}</TableCell>
    <TableCell>{String(row.pod).substring(0, 15)}</TableCell>
    <TableCell>{String(row.sender).substring(0, 15)}</TableCell>
    <TableCell>{[...row.receivers].join(", ").substring(0, 30)}</TableCell>
    <TableCell>{row.items.size}</TableCell>
    <TableCell>
      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
        {[...row.containers].map((c) => (
          <Chip
            key={c}
            label={c}
            size="small"
            variant="outlined"
            sx={{
              borderColor: orange,
              color: orange,
            }}
          />
        ))}
      </Stack>
    </TableCell>
    <TableCell>
      {row.weight > 0 ? `${row.weight.toLocaleString()} kg` : "-"}{" "}
      {row.boxes > 0 ? `${row.boxes.toLocaleString()} boxes` : "-"}
    </TableCell>
    <TableCell>
      {[...row.statuses].map((st) => (
        <StatusChip
          key={st}
          status={st}
          eta={fmtEtaDMY(row.statusEtas.get(st))}
          size="small"
        />
      ))}
    </TableCell>
  </TableRow>
);

export const ShipmentRowCells = ({ shipment }) => (
  <>
    <TableCell>{shipment.itemRef}</TableCell>
    <TableCell>
      <Typography variant="body2" fontWeight="medium">
        {shipment.category}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {shipment.subcategory}
      </Typography>
    </TableCell>
    <TableCell>
      {String(shipment.receiverName ?? "-").substring(0, 15)}
    </TableCell>
    <TableCell>
      <Chip
        label={shipment.containerNumber}
        size="small"
        variant="outlined"
        sx={{
          borderColor: orange,
          color: orange,
        }}
      />
    </TableCell>
    <TableCell>
      {shipment.assignWeight > 0
        ? `${shipment.assignWeight.toLocaleString()} kg`
        : "-"}{" "}
      {shipment.assignBoxes > 0
        ? `${shipment.assignBoxes.toLocaleString()} ${shipment.type}`
        : "-"}
    </TableCell>
    <TableCell>
      <StatusChip
        status={shipment.receiverStatus}
        eta={fmtEtaDMY(shipment.itemEta)}
        size="small"
      />
    </TableCell>
  </>
);

export const FinanceHeader = ({
  billingLoading,
  billingSyncing,
  fetchBilling,
  lastSync,
  tealText,
}) => (
  <Box
    sx={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
    }}
  >
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          bgcolor: FIN.tealLight,
          display: "grid",
          placeItems: "center",
        }}
      >
        💰
      </Box>
      <Typography variant="h6" fontWeight={700} color={tealText}>
        Finance
      </Typography>
    </Box>
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 0.5,
      }}
    >
      <LoadingBtn
        size="small"
        variant="outlined"
        onClick={() => fetchBilling(true)}
        loading={billingSyncing}
        disabled={billingLoading}
        startIcon={<UpdateIcon />}
        sx={{
          borderColor: teal,
          color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : teal),
        }}
      >
        Sync Zoho
      </LoadingBtn>
      <Typography variant="caption" color="text.secondary">
        Last synced:{" "}
        {lastSync
          ? `${dayjs(lastSync.at).format("MMM DD, YYYY hh:mm A")}${
              lastSync.by ? ` by ${lastSync.by}` : ""
            }`
          : "N/A"}
      </Typography>
    </Box>
  </Box>
);

export const FinanceViewToggle = ({
  allBills,
  allInvoices,
  financeView,
  setFinanceView,
}) => (
  <>
    <ToggleButtonGroup
      size="small"
      exclusive
      value={financeView}
      onChange={(_, v) => v && setFinanceView(v)}
    >
      <ToggleButton value="invoices" sx={{ textTransform: "none", px: 2.5 }}>
        Invoices ({allInvoices.length})
      </ToggleButton>
      <ToggleButton value="bills" sx={{ textTransform: "none", px: 2.5 }}>
        Bills ({allBills.length})
      </ToggleButton>
    </ToggleButtonGroup>
    <Typography variant="caption" color="text.secondary">
      Click a form number to collapse or expand. Void documents are excluded
      from totals.
    </Typography>
  </>
);

export const DocumentCards = ({
  busyAction,
  documents,
  runAction,
  saving,
  values,
}) => (
  <>
    {documents.map((doc) => (
      <Box
        key={doc.title}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2.5,
          p: 2,
          display: "flex",
          flexDirection: "column",
          gap: 0.75,
        }}
      >
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 2,
            bgcolor: alpha(orange, 0.14),
            display: "grid",
            placeItems: "center",
            fontSize: 19,
          }}
        >
          {doc.icon}
        </Box>
        <Typography sx={{ fontWeight: 600, fontSize: 15 }}>
          {doc.title}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ flex: 1, mb: 1 }}
        >
          {doc.text}
        </Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          <LoadingBtn
            variant="outlined"
            size="small"
            loading={busyAction === `${doc.title}-preview`}
            onClick={() =>
              runAction(`${doc.title}-preview`, () => doc.run("preview"))
            }
            disabled={saving || !!busyAction || !values.consignment_number}
            sx={outlineBtn}
            fullWidth
          >
            Preview
          </LoadingBtn>
          <LoadingBtn
            variant="contained"
            size="small"
            loading={busyAction === `${doc.title}-download`}
            onClick={() =>
              runAction(`${doc.title}-download`, () => doc.run("download"))
            }
            disabled={saving || !!busyAction || !values.consignment_number}
            sx={{
              backgroundColor: orange,
              "&:hover": { backgroundColor: "#e65100" },
            }}
            fullWidth
          >
            Download
          </LoadingBtn>
        </Box>
      </Box>
    ))}
  </>
);

export const ConsignmentDialogs = ({
  busyAction,
  closeDoc,
  closePreview,
  companies,
  docDownloading,
  docPreview,
  downloadDoc,
  hblCompanyId,
  hblCustomText,
  hblItemId,
  hblItemOptions,
  hblModalOpen,
  hblOrderId,
  hblOrderOptions,
  hblOutput,
  mblCompanyId,
  mblCustomText,
  mblModalOpen,
  mblOutput,
  mblVariant,
  previewDoc,
  setHblCompanyId,
  setHblCustomText,
  setHblItemId,
  setHblModalOpen,
  setHblOrderId,
  setMblCompanyId,
  setMblCustomText,
  setMblModalOpen,
  setMblVariant,
}) => (
  <>
    <Dialog
      open={Boolean(previewDoc)}
      onClose={closePreview}
      maxWidth="lg"
      fullWidth
    >
      {previewDoc && (
        <>
          <DialogTitle>
            {previewDoc.kind} Preview · {previewDoc.doc.number}
          </DialogTitle>
          <DialogContent dividers sx={{ p: 0 }}>
            <iframe
              title="document-preview"
              src={previewDoc.url}
              style={{ width: "100%", height: "75vh", border: 0 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={closePreview}>Close</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
    <Dialog
      open={hblModalOpen}
      onClose={() => !busyAction && setHblModalOpen(false)}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>House Bill of Lading</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <FormControl fullWidth>
            <InputLabel id="hbl-company-label">Company</InputLabel>
            <Select
              labelId="hbl-company-label"
              label="Company"
              value={hblCompanyId}
              onChange={(e) => setHblCompanyId(e.target.value)}
            >
              {[...(companies || [])].reverse().map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.company}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="hbl-order-label">Order Form Number</InputLabel>
            <Select
              labelId="hbl-order-label"
              label="Order Form Number"
              value={hblOrderId}
              onChange={(e) => {
                setHblOrderId(e.target.value);
                setHblItemId("all");
              }}
            >
              {hblOrderOptions.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth disabled={!hblOrderId}>
            <InputLabel id="hbl-item-label">Order Item</InputLabel>
            <Select
              labelId="hbl-item-label"
              label="Order Item"
              value={hblItemId}
              onChange={(e) => setHblItemId(e.target.value)}
            >
              <MenuItem value="all">All Items</MenuItem>
              {hblItemOptions.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <RichTextEditor
            label="Custom text (optional)"
            helperText="Appears below the goods description, above the container list, on every page of the HBL"
            value={hblCustomText}
            onChange={setHblCustomText}
            disabled={!!busyAction}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setHblModalOpen(false)} disabled={!!busyAction}>
          Cancel
        </Button>
        <LoadingBtn
          variant="outlined"
          onClick={() => hblOutput(true, "preview")}
          disabled={!hblCompanyId || !!busyAction}
          loading={busyAction === "hbl-all-preview"}
          sx={outlineBtn}
        >
          Preview All
        </LoadingBtn>
        <LoadingBtn
          variant="outlined"
          onClick={() => hblOutput(true, "download")}
          disabled={!hblCompanyId || !!busyAction}
          loading={busyAction === "hbl-all-download"}
          sx={outlineBtn}
        >
          Download All
        </LoadingBtn>
        <LoadingBtn
          variant="contained"
          onClick={() => hblOutput(false, "preview")}
          disabled={!hblCompanyId || !hblOrderId || !!busyAction}
          loading={busyAction === "hbl-one-preview"}
          sx={{
            backgroundColor: orange,
            "&:hover": { backgroundColor: "#e65100" },
          }}
        >
          Preview
        </LoadingBtn>
        <LoadingBtn
          variant="contained"
          onClick={() => hblOutput(false, "download")}
          disabled={!hblCompanyId || !hblOrderId || !!busyAction}
          loading={busyAction === "hbl-one-download"}
          sx={{
            backgroundColor: orange,
            "&:hover": { backgroundColor: "#e65100" },
          }}
        >
          Download
        </LoadingBtn>
      </DialogActions>
    </Dialog>
    <Dialog
      open={Boolean(docPreview)}
      onClose={closeDoc}
      maxWidth="lg"
      fullWidth
    >
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography fontWeight={700}>{docPreview?.heading}</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <LoadingBtn
            variant="contained"
            size="small"
            loading={docDownloading}
            startIcon={<DownloadIcon />}
            onClick={() => downloadDoc(docPreview)}
            sx={{
              backgroundColor: orange,
              "&:hover": { backgroundColor: "#e65100" },
            }}
          >
            Download
          </LoadingBtn>
          <IconButton onClick={closeDoc}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent
        dividers
        sx={{
          p: 0,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#e9e9e9"),
        }}
      >
        {docPreview && (
          <iframe
            title="document-preview"
            src={`${docPreview.url}#view=FitH`}
            style={{ width: "100%", height: "75vh", border: 0 }}
          />
        )}
      </DialogContent>
    </Dialog>
    <Dialog
      open={mblModalOpen}
      onClose={() => !busyAction && setMblModalOpen(false)}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>Master Bill of Lading</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <FormControl fullWidth>
            <InputLabel id="mbl-company-label">Company</InputLabel>
            <Select
              labelId="mbl-company-label"
              label="Company"
              value={mblCompanyId}
              onChange={(e) => setMblCompanyId(e.target.value)}
            >
              {[...(companies || [])].reverse().map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.company}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="mbl-variant-label">Variant</InputLabel>
            <Select
              labelId="mbl-variant-label"
              label="Variant"
              value={mblVariant}
              onChange={(e) => setMblVariant(e.target.value)}
            >
              <MenuItem value="original">Original</MenuItem>
              <MenuItem value="copy">Copy</MenuItem>
              <MenuItem value="certified">Certified True Copy</MenuItem>
            </Select>
          </FormControl>
          <RichTextEditor
            label="Custom text (optional)"
            helperText="Shown between the Shipped on Board line and the container count, on every item page"
            value={mblCustomText}
            onChange={setMblCustomText}
            disabled={!!busyAction}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setMblModalOpen(false)} disabled={!!busyAction}>
          Cancel
        </Button>
        <LoadingBtn
          variant="outlined"
          onClick={() => mblOutput("preview")}
          disabled={!mblCompanyId || !!busyAction}
          loading={busyAction === "mbl-preview"}
          sx={outlineBtn}
        >
          Preview
        </LoadingBtn>
        <LoadingBtn
          variant="contained"
          onClick={() => mblOutput("download")}
          disabled={!mblCompanyId || !!busyAction}
          loading={busyAction === "mbl-download"}
          sx={{
            backgroundColor: orange,
            "&:hover": { backgroundColor: "#e65100" },
          }}
        >
          Download
        </LoadingBtn>
      </DialogActions>
    </Dialog>
  </>
);

export const FinStatCard = ({ icon, value, label, sub, color }) => (
  <Box
    sx={{
      bgcolor: alpha(color, 0.1),
      borderRadius: 2.5,
      px: 1.75,
      py: 1.5,
    }}
  >
    <Box sx={{ color, display: "flex", mb: 0.5, "& svg": { fontSize: 18 } }}>
      {icon}
    </Box>
    <Typography sx={{ color, fontWeight: 700, fontSize: 20, lineHeight: 1.2 }}>
      {value}
    </Typography>
    <Typography
      sx={{ fontWeight: 600, fontSize: 13, color: "text.primary", mt: 0.25 }}
    >
      {label}
    </Typography>
    <Typography sx={{ color, fontWeight: 600, fontSize: 12 }}>{sub}</Typography>
  </Box>
);
