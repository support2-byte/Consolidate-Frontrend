import {
  Box,
  CircularProgress,
  Typography,
  Chip,
  Tooltip,
  IconButton,
  List,
  ListItem,
  Stack,
  ListItemIcon,
  ListItemText,
  Card,
  Avatar,
  CardContent,
  Grid,
  FormControlLabel,
  Checkbox,
  Collapse,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Link,
  Alert,
  ToggleButtonGroup,
  ToggleButton,
  Button,
  LinearProgress,
  Divider,
} from "@mui/material";
import { FinStatCard } from "./OrderModalView.cards";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import {
  T,
  sentDocKey,
  fmtDateTime,
  handleDownloadFile,
  resolveFileUrl,
  isImage,
  isPdf,
  normalizeContainers,
  formatDate,
  containerHref,
  itemLabel,
  etaLabel,
  isMulti,
  consignmentHref,
  sumBy,
  byLine,
  elapsedText,
  etaText,
  groupStatus,
  fmtMoney,
  groupLabel,
  consOf,
  statusLabel,
  docStatusColor,
  docTotalAed,
  docBalanceAed,
  docPaidAed,
  pickDate,
  fmtAed,
} from "../../utils/orders/OrderModalView.helpers";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DownloadIcon from "@mui/icons-material/Download";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import PersonIcon from "@mui/icons-material/Person";
import EventIcon from "@mui/icons-material/Event";
import { FieldCard, overdueNote } from "./OrderModalView.parts";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import dayjs from "dayjs";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import InfoIcon from "@mui/icons-material/Info";
import InventoryIcon from "@mui/icons-material/Inventory";
import HistoryIcon from "@mui/icons-material/History";
import DriveEtaIcon from "@mui/icons-material/DriveEta";
import PaymentsIcon from "@mui/icons-material/Payments";

export const makeRenderSentDocs =
  ({ sentDocsLoading, sentDocs, formViewLoadingKey, openSentDoc }) =>
  () => {
    if (sentDocsLoading)
      return (
        <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
          <CircularProgress size={24} />
        </Box>
      );
    if (!sentDocs.length)
      return (
        <Box
          sx={{
            py: 5,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
          }}
        >
          <DescriptionOutlinedIcon sx={{ fontSize: 36, color: T.grey200 }} />
          <Typography variant="body2" color="text.secondary">
            No documents sent for this order
          </Typography>
        </Box>
      );
    const groups = ["sender", "receiver"]
      .map((role) => {
        const docs = sentDocs.filter((d) => d.role === role);
        const names = [
          ...new Set(docs.map((d) => d.partyName).filter(Boolean)),
        ];
        return { role, docs, names };
      })
      .filter((g) => g.docs.length);

    const renderRow = (d, last) => {
      const key = sentDocKey(d);
      const filled = !!d.signedAt;
      const status = d.cancelled
        ? { label: "Cancelled", bg: T.grey100, fg: T.textSoft }
        : d.decision === "approved"
          ? { label: "Approved", bg: "#e8f5e9", fg: "#2e7d32" }
          : d.decision === "rejected"
            ? { label: "Rejected", bg: "#fee2e2", fg: "#991b1b" }
            : filled
              ? { label: "Filled", bg: T.orangeLight, fg: T.orangeDark }
              : { label: "Waiting", bg: T.grey100, fg: T.textSoft };
      const canView = d.source === "signing" || !!d.finalUrl;
      return (
        <Box
          key={key}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            py: 1,
            px: 1.5,
            borderBottom: last ? "none" : `1px solid ${T.grey200}`,
          }}
        >
          <DescriptionOutlinedIcon
            sx={{ color: T.orange, fontSize: 20, flexShrink: 0 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" fontWeight={600} noWrap title={d.title}>
              {d.title}
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: T.grey600, display: "block" }}
              noWrap
            >
              Sent {fmtDateTime(d.sentAt)}
              {filled ? ` · Filled ${fmtDateTime(d.signedAt)}` : ""}
            </Typography>
          </Box>
          <Chip
            size="small"
            label={status.label}
            sx={{
              bgcolor: status.bg,
              color: status.fg,
              fontWeight: 700,
              fontSize: 11,
              flexShrink: 0,
            }}
          />
          <Tooltip title={canView ? "View form" : "Not available"}>
            <span>
              <IconButton
                size="small"
                disabled={!canView || formViewLoadingKey === key}
                onClick={() => openSentDoc(d)}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                }}
              >
                {formViewLoadingKey === key ? (
                  <CircularProgress size={18} />
                ) : (
                  <VisibilityIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title={d.finalUrl ? "Download signed PDF" : "No signed PDF"}>
            <span>
              <IconButton
                size="small"
                disabled={!d.finalUrl}
                onClick={() =>
                  handleDownloadFile({
                    url: d.finalUrl,
                    originalname: `${d.title} ${d.partyName || d.role}.pdf`,
                  })
                }
                sx={{ color: T.orange }}
              >
                <DownloadIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      );
    };

    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md:
              groups.length > 1
                ? "repeat(2, minmax(0, 1fr))"
                : "minmax(0, 1fr)",
          },
          gap: 2,
          p: 2,
        }}
      >
        {groups.map((g) => (
          <Box
            key={g.role}
            sx={{
              border: `1px solid ${T.grey200}`,
              borderRadius: 2,
              overflow: "hidden",
              minWidth: 0,
            }}
          >
            <Box
              sx={{
                px: 1.5,
                py: 1,
                bgcolor: T.grey50,
                borderBottom: `1px solid ${T.grey200}`,
                display: "flex",
                alignItems: "center",
                gap: 1,
                minWidth: 0,
              }}
            >
              <Typography
                variant="caption"
                fontWeight={800}
                sx={{
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                  color: "var(--rg-tealText)",
                }}
              >
                {g.role}
              </Typography>
              <Typography variant="body2" fontWeight={600} noWrap>
                {g.names.join(", ")}
              </Typography>
              <Box sx={{ flex: 1 }} />
              <Typography variant="caption" color={T.grey600}>
                {g.docs.filter((d) => d.signedAt).length}/{g.docs.length} filled
              </Typography>
            </Box>
            <Box sx={{ maxHeight: 360, overflowY: "auto" }}>
              {g.docs.map((d, i) => renderRow(d, i === g.docs.length - 1))}
            </Box>
          </Box>
        ))}
      </Box>
    );
  };

export const makeRenderFiles =
  ({ setPreviewFile }) =>
  (files) => {
    if (!files?.length)
      return (
        <Box
          sx={{
            py: 5,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
          }}
        >
          <AttachFileIcon sx={{ fontSize: 36, color: T.grey200 }} />
          <Typography variant="body2" color="text.secondary">
            No files uploaded
          </Typography>
        </Box>
      );

    const fmtUploaded = (v) => {
      if (!v) return null;
      const d = new Date(v);
      return isNaN(d.getTime())
        ? null
        : d.toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });
    };

    return (
      <List disablePadding>
        {files.map((file, i) => {
          const url = resolveFileUrl(file);
          const by = file?.uploadedByName || file?.uploadedBy || null;
          const at = fmtUploaded(file?.uploadedAt);
          return (
            <ListItem
              key={file.id || i}
              divider={i !== files.length - 1}
              sx={{ py: 1.5, px: 2, alignItems: "flex-start" }}
              secondaryAction={
                <Stack direction="row" spacing={0.5}>
                  <Tooltip title={url ? "View" : "No file URL"}>
                    <span>
                      <IconButton
                        size="small"
                        disabled={!url}
                        onClick={() =>
                          isImage(file) || isPdf(file)
                            ? setPreviewFile(file)
                            : window.open(url, "_blank", "noopener,noreferrer")
                        }
                        sx={{
                          color: (t) =>
                            t.palette.mode === "dark" ? "#5eead4" : T.teal,
                        }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Download">
                    <span>
                      <IconButton
                        size="small"
                        disabled={!url}
                        onClick={() => handleDownloadFile(file)}
                        sx={{ color: T.orange }}
                      >
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              }
            >
              <ListItemIcon sx={{ minWidth: 40, mt: 0.5 }}>
                <AttachFileIcon sx={{ color: T.orange }} />
              </ListItemIcon>
              <ListItemText
                sx={{ pr: 9, m: 0 }}
                disableTypography
                primary={
                  <Typography
                    fontWeight={600}
                    noWrap
                    title={file?.originalname}
                  >
                    {file?.originalname || "File"}
                  </Typography>
                }
                secondary={
                  <Box>
                    <Typography variant="caption" sx={{ color: T.grey600 }}>
                      {(file?.mimetype || "Unknown")
                        .split("/")
                        .pop()
                        .toUpperCase()}
                      {" • "}
                      {((file?.size || 0) / 1024).toFixed(1)} KB
                    </Typography>
                    <Stack
                      direction="row"
                      flexWrap="wrap"
                      columnGap={2}
                      rowGap={0.25}
                      sx={{ mt: 0.5 }}
                    >
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <PersonIcon
                          sx={{
                            fontSize: 14,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#5eead4" : T.teal,
                          }}
                        />
                        <Typography
                          variant="caption"
                          sx={{
                            color: by ? "text.primary" : T.grey600,
                            fontWeight: by ? 600 : 400,
                          }}
                        >
                          {by ? `Uploaded by ${by}` : "Uploader not recorded"}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <EventIcon
                          sx={{
                            fontSize: 14,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#5eead4" : T.teal,
                          }}
                        />
                        <Typography variant="caption" sx={{ color: T.grey600 }}>
                          {at || "Date not recorded"}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                }
              />
            </ListItem>
          );
        })}
      </List>
    );
  };

export const makeRenderReceivers =
  ({ selectedOrder }) =>
  () => {
    const receivers = selectedOrder?.receivers || [];
    if (!receivers.length)
      return (
        <Typography variant="body2" color="text.secondary">
          No receivers found
        </Typography>
      );

    return (
      <Stack spacing={2}>
        {receivers.map((rec, i) => {
          const conts = normalizeContainers(rec.containers);
          const hasEta = rec.eta && rec.eta.trim() !== "";
          const hasEtd = rec.etd && rec.etd.trim() !== "";
          return (
            <Card
              key={rec.id || i}
              variant="outlined"
              sx={{
                borderRadius: 2.5,
                border: `1px solid ${T.grey200}`,
                transition: "box-shadow 0.2s",
                "&:hover": { boxShadow: "0 4px 16px rgba(0,0,0,0.08)" },
              }}
            >
              <Box
                sx={{
                  px: 2.5,
                  py: 1.5,
                  bgcolor: T.tealLight,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: `1px solid ${T.tealMid}`,
                  flexWrap: "wrap",
                  gap: 1,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Avatar
                    sx={{
                      width: 28,
                      height: 28,
                      bgcolor: T.teal,
                      fontSize: 12,
                    }}
                  >
                    {i + 1}
                  </Avatar>
                  <Typography
                    variant="subtitle1"
                    fontWeight={700}
                    color={T.tealDark}
                  >
                    {rec.receiver_name || `Receiver ${i + 1}`}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Chip
                    label={rec.status || "Order Created"}
                    size="small"
                    sx={{
                      bgcolor: "#00695c",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: 11,
                    }}
                  />
                  {hasEta && (
                    <Chip
                      icon={<EventIcon sx={{ fontSize: 14 }} />}
                      label={`ETA: ${formatDate(rec.eta)}`}
                      size="small"
                      sx={{
                        bgcolor: (t) =>
                          t.palette.mode === "dark" ? "#1d3b5f" : "#e3f2fd",
                        color: (t) =>
                          t.palette.mode === "dark" ? "#8ebaeb" : "#1565c0",
                        fontWeight: 600,
                        fontSize: 11,
                      }}
                    />
                  )}
                  {hasEtd && (
                    <Chip
                      icon={<EventIcon sx={{ fontSize: 14 }} />}
                      label={`ETD: ${formatDate(rec.etd)}`}
                      size="small"
                      sx={{
                        bgcolor: T.orangeLight,
                        color: T.orangeDark,
                        fontWeight: 600,
                        fontSize: 11,
                      }}
                    />
                  )}
                </Stack>
              </Box>

              <CardContent sx={{ p: 2.5 }}>
                <Grid container spacing={1.5}>
                  {[
                    ["Contact", rec.receiver_contact],
                    ["Email", rec.receiver_email],
                    ["Address", rec.receiver_address],
                    ["Total Number", rec.total_number],
                    [
                      "Total Weight",
                      rec.total_weight ? `${rec.total_weight} kg` : null,
                    ],
                    ["Receiver Ref", rec.receiver_ref],
                    [
                      "Tracking ID",
                      rec.tracking_id ||
                        (rec.shippingDetails || [])[0]?.trackingId,
                    ],
                    ["Full / Partial", rec.full_partial],
                    ["Qty Delivered", rec.qty_delivered],
                    ["Remarks", rec.remarks],
                  ].map(([label, val]) => (
                    <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={4} key={label}>
                      <FieldCard
                        label={label}
                        value={val}
                        copyable={label === "Tracking ID"}
                      />
                    </Grid>
                  ))}
                </Grid>

                {conts.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color={T.grey600}
                      sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
                    >
                      Containers
                    </Typography>
                    <Stack
                      direction="row"
                      spacing={1}
                      flexWrap="wrap"
                      sx={{ mt: 0.75 }}
                    >
                      {conts.map((c, ci) => (
                        <Chip
                          key={ci}
                          label={c}
                          size="small"
                          variant="outlined"
                          component="a"
                          href={containerHref(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          clickable
                          sx={{
                            borderColor: T.teal,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#5eead4" : T.teal,
                            fontWeight: 600,
                          }}
                        />
                      ))}
                    </Stack>
                  </Box>
                )}
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    );
  };

export const makeRenderApprovalBar =
  ({ receiverApprovals, canApprove, approvingId, handleToggleApproval }) =>
  (rec) => {
    const approval = receiverApprovals[rec.id];
    const approved = approval?.approved === true;
    if (!canApprove && !approved) return null;

    return (
      <Box
        sx={{
          px: 2,
          py: 1,
          borderRadius: 2,
          border: `1px dashed ${T.orange}55`,
          bgcolor: approved ? T.orangeLight : T.grey50,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Box>
          <Typography
            variant="caption"
            fontWeight={700}
            color={T.grey600}
            sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
          >
            {rec.receiver_name} — Release Approval
          </Typography>
          {approved && approval.approvedAt && (
            <Typography variant="caption" display="block" color={T.grey600}>
              Approved on {formatDate(approval.approvedAt)}
            </Typography>
          )}
        </Box>

        {canApprove ? (
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={approved}
                disabled={approvingId === rec.id}
                onChange={(e) => handleToggleApproval(rec.id, e.target.checked)}
                sx={{ color: T.orange, "&.Mui-checked": { color: T.orange } }}
              />
            }
            label={
              <Typography variant="body2">
                Approved to release without payment
              </Typography>
            }
          />
        ) : (
          <Chip
            label="Approved without payment"
            size="small"
            sx={{
              bgcolor: T.orangeLight,
              color: T.orangeDark,
              fontWeight: 600,
            }}
          />
        )}
      </Box>
    );
  };

export const summaryChip = (label, bg, color) => (
  <Chip
    label={label}
    size="small"
    sx={{ bgcolor: bg, color, fontWeight: 700, fontSize: 11 }}
  />
);

export const makeRenderItemFull =
  ({ toggleExpand, expanded, paymentOf }) =>
  (rec, item, activeNo) => {
    const ikey = `i-${activeNo || "x"}-${item.id}`;
    const visibleDetails = activeNo
      ? (item.containerDetails || []).filter(
          (cd) => cd.container?.container_number === activeNo,
        )
      : item.containerDetails || [];
    const inThis = activeNo ? visibleDetails[0] : null;
    return (
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          border: `1px solid ${T.grey200}`,
          bgcolor: T.white,
        }}
      >
        <Box
          onClick={() => toggleExpand(ikey)}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            flexWrap: "wrap",
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          <ExpandMoreIcon
            sx={{
              color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              transition: "transform 0.2s",
              transform: expanded[ikey] ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
          <Box>
            <Typography
              variant="caption"
              color={T.grey600}
              fontWeight={700}
              sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
            >
              {rec.receiver_name}
            </Typography>
            <Typography
              variant="subtitle2"
              fontWeight={700}
              color={T.orangeDark}
            >
              {itemLabel(item)}
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          {summaryChip(item.itemRef || "-", T.grey100, T.textSoft)}
          {inThis
            ? summaryChip(
                `${inThis.assign_total_box} of ${item.totalNumber} boxes here`,
                T.orangeLight,
                T.orangeDark,
              )
            : summaryChip(`${item.totalNumber} boxes`, T.tealLight, T.tealDark)}
          {item.weight
            ? summaryChip(`${item.weight} kg`, T.tealLight, T.tealDark)
            : null}
          {(item.containerDetails?.length || 0) > 1 &&
            summaryChip(
              `Split across ${item.containerDetails.length} containers`,
              T.orangeLight,
              T.orangeDark,
            )}
          {!item.containerDetails?.length &&
            summaryChip("Not assigned", T.orangeLight, T.orangeDark)}
          {summaryChip(
            inThis?.item_status || item.status || "Order Created",
            "#00695c",
            "var(--rg-white)",
          )}
        </Box>

        <Collapse in={!!expanded[ikey]} unmountOnExit>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={1.5}>
              {[
                ["Tracking ID", item.trackingId],
                ["Type", item.type],
                ["Status", inThis?.item_status || item.status],
                [
                  etaLabel(inThis?.item_status || item.status),
                  inThis
                    ? inThis.eta
                    : isMulti(item)
                      ? "See container assignments"
                      : item.eta,
                ],
                ["ETD", item.etd],
                ["Total Number", item.totalNumber],
                ["Weight", item.weight ? `${item.weight} kg` : null],
                ["Pickup Location", item.pickupLocation],
                ["Delivery Address", item.deliveryAddress],
                ["Item Ref", item.itemRef],
                [
                  "Remaining Items",
                  item.remainingItems != null
                    ? String(item.remainingItems)
                    : null,
                ],
                ...(paymentOf(rec.id) ? [["Payment", paymentOf(rec.id)]] : []),
                ...(item.rfdDate
                  ? [
                      [
                        "RFD By",
                        item.rfdByEmail && item.rfdBy !== item.rfdByEmail
                          ? `${item.rfdBy} (${item.rfdByEmail})`
                          : item.rfdByEmail || item.rfdBy,
                      ],
                    ]
                  : []),
              ].map(([label, val]) => (
                <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={4} key={label}>
                  <FieldCard label={label} value={val} />
                </Grid>
              ))}
            </Grid>

            {item.containerDetails?.length > 0 && (
              <Box sx={{ mt: 2.5 }}>
                <Typography
                  variant="caption"
                  fontWeight={700}
                  color={T.grey600}
                  sx={{
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    display: "block",
                    mb: 1,
                  }}
                >
                  Container Assignments
                </Typography>
                <TableContainer
                  component={Paper}
                  variant="outlined"
                  sx={{ borderRadius: 2 }}
                >
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {[
                          "Status",
                          "Container #",
                          "Consignment #",
                          "Assigned Weight",
                          "Assigned Boxes",
                          ...(isMulti(item) ? ["ETA"] : []),
                          "Remaining",
                        ].map((h) => (
                          <TableCell
                            key={h}
                            sx={{
                              bgcolor: T.teal,
                              color: "#fff",
                              fontWeight: 700,
                              fontSize: 12,
                            }}
                          >
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {visibleDetails.map((cd, cdi) => (
                        <TableRow
                          key={cdi}
                          sx={{ "&:last-child td": { borderBottom: 0 } }}
                        >
                          <TableCell>
                            <Chip
                              label={cd.item_status || cd.status}
                              size="small"
                              sx={{
                                bgcolor:
                                  cd.status === "Occupied"
                                    ? (t) =>
                                        t.palette.mode === "dark"
                                          ? "#223d39"
                                          : "#e8f5e9"
                                    : (t) =>
                                        t.palette.mode === "dark"
                                          ? "#523e35"
                                          : "#fff3e0",
                                color:
                                  cd.status === "Occupied"
                                    ? (t) =>
                                        t.palette.mode === "dark"
                                          ? "#9edba1"
                                          : "#2e7d32"
                                    : T.orangeDark,
                                fontWeight: 600,
                                fontSize: 11,
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {cd.container?.container_number ? (
                              <Link
                                href={containerHref(
                                  cd.container.container_number,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                underline="hover"
                                sx={{
                                  color: (t) =>
                                    t.palette.mode === "dark"
                                      ? "#5eead4"
                                      : T.teal,
                                }}
                              >
                                {cd.container.container_number}
                              </Link>
                            ) : (
                              "N/A"
                            )}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {cd.consignment_id && cd.consignment_number ? (
                              <Link
                                href={consignmentHref(cd.consignment_id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                underline="hover"
                                sx={{
                                  color: (t) =>
                                    t.palette.mode === "dark"
                                      ? "#5eead4"
                                      : T.teal,
                                }}
                              >
                                {cd.consignment_number}
                              </Link>
                            ) : (
                              cd.consignment_number || "N/A"
                            )}
                          </TableCell>
                          <TableCell>
                            {cd.assign_weight
                              ? `${cd.assign_weight} kg`
                              : "N/A"}
                          </TableCell>
                          <TableCell>{cd.assign_total_box || "N/A"}</TableCell>
                          {isMulti(item) && (
                            <TableCell>
                              {cd.eta ? formatDate(cd.eta) : "N/A"}
                            </TableCell>
                          )}
                          <TableCell>{cd.remaining_items ?? "N/A"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Box>
        </Collapse>
      </Box>
    );
  };

export const makeRenderContainerGroup =
  ({ groupHeader, expanded, renderItemFull }) =>
  (g) => {
    const key = `c-${g.no}`;
    const boxes = sumBy(g.rows, (r) => r.cd.assign_total_box);
    const weight = sumBy(g.rows, (r) => r.cd.assign_weight);
    const receiverCount = new Set(g.rows.map((r) => r.rec.id)).size;
    const consignments = [
      ...new Map(
        g.rows
          .filter((r) => r.cd.consignment_number)
          .map((r) => [r.cd.consignment_number, r.cd.consignment_id]),
      ).entries(),
    ];

    return (
      <Card
        key={key}
        variant="outlined"
        sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
      >
        {groupHeader(
          key,
          T.tealLight,
          T.tealMid,
          <>
            <Link
              href={containerHref(g.no)}
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              onClick={(e) => e.stopPropagation()}
              sx={{ fontWeight: 700, fontSize: 16, color: T.tealDark }}
            >
              {g.no}
            </Link>
            {consignments.map(([cNo, cId]) => (
              <Chip
                key={cNo}
                size="small"
                label={`Consignment: ${cNo}`}
                component="a"
                href={cId ? consignmentHref(cId) : undefined}
                target="_blank"
                rel="noopener noreferrer"
                clickable={!!cId}
                onClick={(e) => e.stopPropagation()}
                sx={{
                  bgcolor: "background.paper",
                  color: T.orangeDark,
                  border: `1px solid ${T.orange}88`,
                  fontWeight: 700,
                  fontSize: 11,
                }}
              />
            ))}
            <Box sx={{ flex: 1 }} />
            {summaryChip(
              `${receiverCount} receiver${receiverCount > 1 ? "s" : ""}`,
              "var(--rg-white)",
              T.tealDark,
            )}
            {summaryChip(
              `${g.rows.length} item${g.rows.length > 1 ? "s" : ""}`,
              "var(--rg-white)",
              T.tealDark,
            )}
            {summaryChip(`${boxes} boxes`, "var(--rg-white)", T.tealDark)}
            {summaryChip(
              `${weight.toLocaleString()} kg`,
              "var(--rg-white)",
              T.tealDark,
            )}
            {g.eta &&
              summaryChip(
                `${etaLabel(g.etaStatus)} ${formatDate(g.eta)}`,
                "var(--rg-blueLight)",
                "#1565c0",
              )}
          </>,
        )}
        <Collapse in={!!expanded[key]} unmountOnExit>
          <Stack spacing={2} sx={{ p: 2 }}>
            {g.rows
              .filter(
                (r, i, a) => a.findIndex((x) => x.item.id === r.item.id) === i,
              )
              .map(({ rec, item }) => (
                <Box key={item.id}>{renderItemFull(rec, item, g.no)}</Box>
              ))}
          </Stack>
        </Collapse>
      </Card>
    );
  };

export const makeRenderReceiverGroup =
  ({ groupHeader, paymentOf, expanded, renderApprovalBar, renderItemFull }) =>
  (rec) => {
    const key = `r-${rec.id}`;
    const items = rec.shippingDetails || rec.shippingdetails || [];
    const containerSet = new Set(
      items.flatMap((it) =>
        (it.containerDetails || []).map((cd) => cd.container?.container_number),
      ),
    );
    const qty = sumBy(items, (it) => it.totalNumber);
    return (
      <Card
        key={key}
        variant="outlined"
        sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
      >
        {groupHeader(
          key,
          T.tealLight,
          T.tealMid,
          <>
            <Typography
              fontWeight={700}
              color={T.tealDark}
              sx={{ fontSize: 16 }}
            >
              {rec.receiver_name}
            </Typography>
            <Box sx={{ flex: 1 }} />
            {paymentOf(rec.id) &&
              summaryChip(paymentOf(rec.id), "var(--rg-white)", T.tealDark)}
            {summaryChip(
              `${items.length} item${items.length > 1 ? "s" : ""}`,
              "var(--rg-white)",
              T.tealDark,
            )}
            {summaryChip(`${qty} boxes`, "var(--rg-white)", T.tealDark)}
            {summaryChip(
              `${containerSet.size} container${containerSet.size === 1 ? "" : "s"}`,
              "var(--rg-white)",
              T.tealDark,
            )}
          </>,
        )}
        <Collapse in={!!expanded[key]} unmountOnExit>
          <Stack spacing={2} sx={{ p: 2 }}>
            {renderApprovalBar(rec)}
            {items.map((item) => (
              <Box key={item.id}>{renderItemFull(rec, item)}</Box>
            ))}
          </Stack>
        </Collapse>
      </Card>
    );
  };

export const makeRenderOrderItems =
  ({
    buildShipmentData,
    selectedOrder,
    shipView,
    expanded,
    setShipView,
    setExpanded,
    renderApprovalBar,
    renderContainerGroup,
    renderUnassignedGroup,
    renderReceiverGroup,
  }) =>
  () => {
    const { items, containers, unassigned } = buildShipmentData();
    const receivers = selectedOrder?.receivers || [];
    if (!items.length)
      return (
        <Typography variant="body2" color="text.secondary">
          No shipping items found
        </Typography>
      );

    const totalQty = sumBy(items, ({ item }) => item.totalNumber);
    const partialCount = items.filter(
      ({ item }) => (item.containerDetails?.length || 0) > 1,
    ).length;
    const keys =
      shipView === "container"
        ? [
            ...containers.map((c) => `c-${c.no}`),
            ...(unassigned.length ? ["u"] : []),
          ]
        : receivers.map((r) => `r-${r.id}`);
    const allOpen = keys.length > 0 && keys.every((k) => expanded[k]);

    return (
      <Stack spacing={2.5}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(5, 1fr)" },
            gap: 2,
          }}
        >
          {jobStat("Receivers", receivers.length)}
          {jobStat("Items", items.length)}
          {jobStat("Total Boxes", totalQty)}
          {jobStat("Containers", containers.length)}
          {jobStat(
            "Needs Attention",
            unassigned.length + partialCount,
            unassigned.length + partialCount > 0
              ? "warning.main"
              : "success.main",
          )}
        </Box>

        {(unassigned.length > 0 || partialCount > 0) && (
          <Alert severity="warning" sx={{ borderRadius: 2 }}>
            {unassigned.length > 0 &&
              `${unassigned.length} item${unassigned.length > 1 ? "s are" : " is"} not assigned to any container. `}
            {partialCount > 0 &&
              `${partialCount} item${partialCount > 1 ? "s are" : " is"} split across multiple containers (partial shipment).`}
          </Alert>
        )}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <ToggleButtonGroup
            size="small"
            exclusive
            value={shipView}
            onChange={(_, v) => v && setShipView(v)}
          >
            <ToggleButton
              value="container"
              sx={{ textTransform: "none", px: 2 }}
            >
              By Container
            </ToggleButton>
            <ToggleButton
              value="receiver"
              sx={{ textTransform: "none", px: 2 }}
            >
              By Receiver
            </ToggleButton>
          </ToggleButtonGroup>
          <Button
            size="small"
            onClick={() =>
              setExpanded(
                allOpen ? {} : Object.fromEntries(keys.map((k) => [k, true])),
              )
            }
            sx={{
              color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              textTransform: "none",
            }}
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </Button>
        </Box>

        {shipView === "container" ? (
          <>
            {receivers.map((rec) => (
              <Box key={rec.id}>{renderApprovalBar(rec)}</Box>
            ))}
            {containers.map(renderContainerGroup)}
            {renderUnassignedGroup(unassigned)}
          </>
        ) : (
          receivers.map(renderReceiverGroup)
        )}
      </Stack>
    );
  };

export const makeRenderDropOff =
  ({ selectedOrder }) =>
  () => {
    const receivers = selectedOrder?.receivers || [];
    const hasAny = receivers.some((r) => r.drop_off_details?.length > 0);
    if (!hasAny)
      return (
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          No drop-off details recorded for this order.
        </Alert>
      );

    return (
      <Stack spacing={2.5}>
        {receivers.map((rec, ri) => {
          const drops = rec.drop_off_details || [];
          if (!drops.length) return null;
          return (
            <Card
              key={rec.id || ri}
              variant="outlined"
              sx={{ borderRadius: 2.5 }}
            >
              <Box
                sx={{
                  px: 2.5,
                  py: 1.5,
                  bgcolor: T.orangeLight,
                  borderBottom: (t) =>
                    t.palette.mode === "dark"
                      ? "1px solid rgba(245,130,32,0.4)"
                      : "1px solid #ffe0b2",
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  color={T.orangeDark}
                >
                  {rec.receiver_name || `Receiver ${ri + 1}`}
                </Typography>
                <Typography variant="caption" color={T.grey600}>
                  {drops.length} drop-off{" "}
                  {drops.length > 1 ? "entries" : "entry"}
                </Typography>
              </Box>
              <CardContent sx={{ p: 2.5 }}>
                <Grid container spacing={2}>
                  {drops.map((d, di) => (
                    <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} md={6} key={di}>
                      <Box
                        sx={{
                          p: 2,
                          border: `1px dashed ${T.orange}55`,
                          borderRadius: 2,
                          bgcolor: T.grey50,
                        }}
                      >
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          color={T.orange}
                          sx={{
                            display: "block",
                            mb: 1.5,
                            textTransform: "uppercase",
                            letterSpacing: 0.5,
                          }}
                        >
                          Entry {di + 1}
                        </Typography>
                        <Grid container spacing={1}>
                          {[
                            ["Drop Method", d.drop_method],
                            ["Name", d.dropoff_name],
                            ["CNIC / ID", d.drop_off_cnic],
                            ["Mobile", d.drop_off_mobile],
                            ["Plate No", d.plate_no],
                            [
                              "Drop Date",
                              d.drop_date ? formatDate(d.drop_date) : null,
                            ],
                          ].map(([label, val]) => (
                            <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} key={label}>
                              <FieldCard label={label} value={val} />
                            </Grid>
                          ))}
                        </Grid>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    );
  };

export const makeRenderCollectionProgress =
  ({ selectedOrder }) =>
  () => {
    const recs = selectedOrder?.receivers || [];
    const rows = recs.map((r, i) => {
      const items = r.shippingdetails || [];
      const total = items.reduce((a, x) => a + (Number(x.totalNumber) || 0), 0);
      const done = Math.min(
        total,
        items.reduce((a, x) => a + (Number(x.deliveredQty) || 0), 0),
      );
      return {
        key: r.id || i,
        name: r.receiver_name || `Receiver ${i + 1}`,
        total,
        done,
        pct: total > 0 ? Math.round((done / total) * 100) : 0,
        count: (r.collections || []).length,
      };
    });
    const total = rows.reduce((a, r) => a + r.total, 0);
    const done = rows.reduce((a, r) => a + r.done, 0);
    if (!total) return null;
    const pct = Math.round((done / total) * 100);
    const bar = (v) => (
      <LinearProgress
        variant="determinate"
        value={v}
        sx={{
          height: 8,
          borderRadius: 4,
          bgcolor: T.grey200,
          "& .MuiLinearProgress-bar": {
            borderRadius: 4,
            bgcolor: v >= 100 ? "#16a34a" : T.teal,
          },
        }}
      />
    );
    return (
      <Box
        sx={{
          mb: 3,
          p: 2,
          borderRadius: 2,
          border: `1px solid ${T.grey200}`,
          bgcolor: T.grey50,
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
            fontWeight={800}
            color="var(--rg-tealText)"
            sx={{ textTransform: "uppercase", letterSpacing: 0.6 }}
          >
            Collection progress
          </Typography>
          <Typography variant="body2" fontWeight={800}>
            {done.toLocaleString()}
            <Typography component="span" variant="body2" color={T.grey600}>
              {" "}
              / {total.toLocaleString()} pkgs · {pct}%
            </Typography>
          </Typography>
        </Stack>
        {bar(pct)}
        <Typography
          variant="caption"
          color={T.grey600}
          sx={{ display: "block", mt: 0.75 }}
        >
          {total - done === 0
            ? "Everything on this order has been collected."
            : `${(total - done).toLocaleString()} pkgs still to be collected`}
        </Typography>
        {rows.length > 1 && (
          <Stack spacing={1.25} sx={{ mt: 1.75 }}>
            {rows.map((r) => (
              <Box key={r.key}>
                <Stack direction="row" justifyContent="space-between" mb={0.5}>
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    noWrap
                    sx={{ maxWidth: "65%" }}
                  >
                    {r.name}
                  </Typography>
                  <Typography variant="caption" color={T.grey600}>
                    {r.done.toLocaleString()} / {r.total.toLocaleString()} pkgs
                    · {r.count} collection{r.count === 1 ? "" : "s"}
                  </Typography>
                </Stack>
                {bar(r.pct)}
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    );
  };

export const makeRenderCollections =
  ({ selectedOrder, setPreviewFile }) =>
  () => {
    const receivers = selectedOrder?.receivers || [];
    const hasAny = receivers.some((r) => r.collections?.length > 0);
    if (!hasAny)
      return (
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          No collections recorded for this order.
        </Alert>
      );

    return (
      <Stack spacing={2.5}>
        {receivers.map((rec, ri) => {
          const cols = rec.collections || [];
          if (!cols.length) return null;
          return (
            <Card
              key={rec.id || ri}
              variant="outlined"
              sx={{ borderRadius: 2.5 }}
            >
              <Box
                sx={{
                  px: 2.5,
                  py: 1.5,
                  bgcolor: T.orangeLight,
                  borderBottom: (t) =>
                    t.palette.mode === "dark"
                      ? "1px solid rgba(245,130,32,0.4)"
                      : "1px solid #ffe0b2",
                }}
              >
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  color={T.orangeDark}
                >
                  {rec.receiver_name || `Receiver ${ri + 1}`}
                </Typography>
                <Typography variant="caption" color={T.grey600}>
                  {cols.length} collection{cols.length > 1 ? "s" : ""}
                </Typography>
              </Box>
              <CardContent sx={{ p: 2.5 }}>
                <Grid container spacing={2}>
                  {cols.map((c, ci) => (
                    <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} md={6} key={c.id || ci}>
                      <Box
                        sx={{
                          p: 2,
                          border: `1px dashed ${T.orange}55`,
                          borderRadius: 2,
                          bgcolor: T.grey50,
                        }}
                      >
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          color={T.orange}
                          sx={{
                            display: "block",
                            mb: 1.5,
                            textTransform: "uppercase",
                            letterSpacing: 0.5,
                          }}
                        >
                          Collection {ci + 1}
                        </Typography>
                        <Grid container spacing={1}>
                          {[
                            ["Method", c.collectionMethod],
                            ["Scope", c.collectionScope],
                            ["Emirates ID / CNIC", c.clientReceiverId],
                            ["Phone Number", c.clientReceiverMobile],
                            ["Vehicle Plate No", c.plateNo],
                            ["Remarks", c.remarks],
                            [
                              c.collectionMethod === "Marked as Collected"
                                ? "Marked Collected By"
                                : "Collection Created By",
                              byLine(c),
                            ],
                            [
                              "Delivery Date",
                              c.deliveryDate
                                ? formatDate(c.deliveryDate)
                                : null,
                            ],
                          ].map(([label, val]) => (
                            <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} key={label}>
                              <FieldCard label={label} value={val} />
                            </Grid>
                          ))}
                        </Grid>

                        {c.items?.length > 0 && (
                          <Box sx={{ mt: 1.5 }}>
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              color={T.grey600}
                              sx={{
                                textTransform: "uppercase",
                                letterSpacing: 0.5,
                              }}
                            >
                              Items Collected
                            </Typography>
                            <Stack
                              direction="row"
                              flexWrap="wrap"
                              gap={0.5}
                              sx={{ mt: 0.5 }}
                            >
                              {c.items.map((it, iri) => (
                                <Chip
                                  key={iri}
                                  label={`${it.itemRef} (${it.qtyDelivered})`}
                                  size="small"
                                  variant="outlined"
                                  sx={{
                                    borderColor: T.teal,
                                    color: (t) =>
                                      t.palette.mode === "dark"
                                        ? "#5eead4"
                                        : T.teal,
                                    fontWeight: 600,
                                  }}
                                />
                              ))}
                            </Stack>
                          </Box>
                        )}

                        {c.gatepass?.length > 0 && (
                          <Box sx={{ mt: 1.5 }}>
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              color={T.grey600}
                              sx={{
                                textTransform: "uppercase",
                                letterSpacing: 0.5,
                              }}
                            >
                              Gatepass ({c.gatepass.length})
                            </Typography>
                            <Stack
                              direction="row"
                              flexWrap="wrap"
                              gap={1.5}
                              sx={{ mt: 0.75 }}
                            >
                              {c.gatepass.map((g, gi) => (
                                <Stack
                                  key={g.id || gi}
                                  alignItems="center"
                                  spacing={0.25}
                                >
                                  <Box
                                    component="img"
                                    src={g.url}
                                    alt="gatepass"
                                    onClick={() =>
                                      setPreviewFile({
                                        ...g,
                                        mimetype: g.mimetype || "image/png",
                                      })
                                    }
                                    sx={{
                                      width: 56,
                                      height: 56,
                                      objectFit: "cover",
                                      borderRadius: 1,
                                      border: `1px solid ${T.grey200}`,
                                      cursor: "pointer",
                                      "&:hover": {
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                                      },
                                    }}
                                  />
                                  <Tooltip title="Download">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        handleDownloadFile({
                                          ...g,
                                          originalname:
                                            g.originalname ||
                                            `Gatepass_${selectedOrder.booking_ref}_${gi + 1}.png`,
                                        })
                                      }
                                      sx={{ color: T.orange }}
                                    >
                                      <DownloadIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    );
  };

const jobStat = (label, value, color) => (
  <Box
    sx={{
      border: 1,
      borderColor: "divider",
      borderRadius: 2,
      p: 2,
      bgcolor: "action.hover",
    }}
  >
    <Typography variant="caption" color="text.secondary">
      {label}
    </Typography>
    <Typography
      sx={{ fontWeight: 700, fontSize: 18, color: color || "text.primary" }}
    >
      {value}
    </Typography>
  </Box>
);

const renderEventTimeline = (events, hideRefs = false) => (
  <Box
    sx={{
      position: "relative",
      ml: 1,
      pl: 3,
      borderLeft: `2px solid ${T.grey200}`,
    }}
  >
    {events.map((e, i) => {
      const prev = events[i + 1];
      const took = prev ? elapsedText(prev.created_time, e.created_time) : null;
      const linkSx = {
        color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
        fontWeight: 600,
      };
      return (
        <Box
          key={`${e.id}-${i}`}
          sx={{
            position: "relative",
            pb: i === events.length - 1 ? 0 : 1.75,
          }}
        >
          <Box
            sx={{
              position: "absolute",
              left: -31,
              top: 5,
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: i === 0 ? T.teal : T.white,
              border: `2px solid ${T.teal}`,
            }}
          />
          <Box
            sx={{
              display: "flex",
              alignItems: "baseline",
              gap: 1.5,
              flexWrap: "wrap",
            }}
          >
            <Typography sx={{ fontWeight: 700, fontSize: 14, color: T.text }}>
              {e.status || "-"}
            </Typography>
            <Typography variant="caption" color={T.grey600}>
              {dayjs(e.created_time).isValid()
                ? dayjs(e.created_time).format("DD MMM YYYY, hh:mm A")
                : "-"}
              {took ? ` · +${took}` : ""}
            </Typography>
            {etaText(e.status, e.eta) && (
              <Typography
                variant="caption"
                sx={{ color: T.tealDark, fontWeight: 700 }}
              >
                {etaText(e.status, e.eta)}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              flexWrap: "wrap",
              mt: 0.25,
            }}
          >
            {e.by && e.by !== "-" && (
              <Typography variant="caption" color={T.grey600}>
                By {e.by}
              </Typography>
            )}
            {(hideRefs ? [] : e.consignments).map((c) => (
              <Typography key={c.no} variant="caption" color={T.grey600}>
                Consignment:{" "}
                {c.id ? (
                  <Link
                    href={consignmentHref(c.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                    sx={linkSx}
                  >
                    {c.no}
                  </Link>
                ) : (
                  <b>{c.no}</b>
                )}
              </Typography>
            ))}
            {(hideRefs ? [] : e.containers).map((c) => (
              <Typography key={c} variant="caption" color={T.grey600}>
                Container:{" "}
                <Link
                  href={containerHref(c)}
                  target="_blank"
                  rel="noopener noreferrer"
                  underline="hover"
                  sx={linkSx}
                >
                  {c}
                </Link>
              </Typography>
            ))}
          </Box>
        </Box>
      );
    })}
  </Box>
);

export const makeRenderTracking =
  ({ buildHistoryGroups, groupHeader, expanded }) =>
  () => {
    const groups = buildHistoryGroups();
    if (!groups.length)
      return (
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          No status history for this order.
        </Alert>
      );

    return (
      <Stack spacing={1.5}>
        {groups.map((g) => {
          const key = `h-${g.key}`;
          const itemCount = g.items.filter((i) => i.label).length;
          const times = g.items
            .flatMap((i) => i.events)
            .map((e) => e.created_time)
            .filter((t) => dayjs(t).isValid())
            .sort((a, b) => new Date(a) - new Date(b));
          const trip =
            g.key !== "order" && times.length > 1
              ? elapsedText(times[0], times[times.length - 1])
              : null;

          return (
            <Card
              key={key}
              variant="outlined"
              sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
            >
              {groupHeader(
                key,
                T.tealLight,
                T.tealMid,
                <>
                  <Typography
                    fontWeight={700}
                    color={T.tealDark}
                    sx={{ fontSize: 16 }}
                  >
                    {g.name}
                  </Typography>
                  {itemCount > 0 && (
                    <Typography variant="caption" color={T.grey600}>
                      {itemCount} item{itemCount > 1 ? "s" : ""}
                    </Typography>
                  )}
                  <Box sx={{ flex: 1 }} />
                  {trip && (
                    <Typography variant="body2" color={T.grey600}>
                      Trip duration: <b>{trip}</b>
                    </Typography>
                  )}
                  {g.latest?.status && (
                    <Typography variant="body2" color={T.grey600}>
                      Latest:{" "}
                      <b style={{ color: T.tealDark }}>{g.latest.status}</b>
                      {etaText(g.latest.status, g.latest.eta)
                        ? ` · ${etaText(g.latest.status, g.latest.eta)}`
                        : ""}
                    </Typography>
                  )}
                </>,
              )}

              <Collapse in={!!expanded[key]} unmountOnExit>
                <Stack
                  spacing={2}
                  sx={{ p: 2.5 }}
                  divider={<Divider flexItem />}
                >
                  {g.items.map((it) => {
                    const cur = it.events[0];
                    const shipments = it.shipments;
                    return (
                      <Box key={it.key}>
                        {it.label && (
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "baseline",
                              gap: 1,
                              flexWrap: "wrap",
                              mb: 1.5,
                            }}
                          >
                            <Typography fontWeight={700} color={T.text}>
                              {it.label}
                            </Typography>
                            {!String(it.ref).startsWith("id-") && (
                              <Typography variant="caption" color={T.grey600}>
                                {it.ref}
                              </Typography>
                            )}
                            <Box sx={{ flex: 1 }} />
                            <Typography variant="caption" color={T.grey600}>
                              {shipments
                                ? `Partial shipment · ${shipments.length} containers`
                                : `${cur ? `${cur.status} · ` : ""}${cur && etaText(cur.status, cur.eta) ? `${etaText(cur.status, cur.eta)} · ` : ""}${it.events.length} update${it.events.length !== 1 ? "s" : ""}`}
                            </Typography>
                          </Box>
                        )}
                        {shipments ? (
                          <Stack spacing={2}>
                            {shipments.map((sh) => (
                              <Box
                                key={sh.key}
                                sx={{
                                  p: 1.5,
                                  borderRadius: 2,
                                  border: `1px solid ${T.grey200}`,
                                  bgcolor: T.grey50,
                                }}
                              >
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "baseline",
                                    gap: 1.5,
                                    flexWrap: "wrap",
                                    mb: 1.25,
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      fontWeight: 700,
                                      fontSize: 13,
                                      color: T.tealDark,
                                    }}
                                  >
                                    Shipment {sh.index} of {shipments.length}
                                  </Typography>
                                  {sh.container && (
                                    <Typography
                                      variant="caption"
                                      color={T.grey600}
                                    >
                                      Container:{" "}
                                      <Link
                                        href={containerHref(sh.container)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        underline="hover"
                                        sx={{
                                          color: (t) =>
                                            t.palette.mode === "dark"
                                              ? "#5eead4"
                                              : T.teal,
                                          fontWeight: 600,
                                        }}
                                      >
                                        {sh.container}
                                      </Link>
                                    </Typography>
                                  )}
                                  {sh.consignment.no && (
                                    <Typography
                                      variant="caption"
                                      color={T.grey600}
                                    >
                                      Consignment:{" "}
                                      {sh.consignment.id ? (
                                        <Link
                                          href={consignmentHref(
                                            sh.consignment.id,
                                          )}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          underline="hover"
                                          sx={{
                                            color: (t) =>
                                              t.palette.mode === "dark"
                                                ? "#5eead4"
                                                : T.teal,
                                            fontWeight: 600,
                                          }}
                                        >
                                          {sh.consignment.no}
                                        </Link>
                                      ) : (
                                        <b>{sh.consignment.no}</b>
                                      )}
                                    </Typography>
                                  )}
                                  <Box sx={{ flex: 1 }} />
                                  <Typography
                                    variant="caption"
                                    color={T.grey600}
                                  >
                                    {sh.events[0]
                                      ? `${sh.events[0].status} · `
                                      : ""}
                                    {sh.events[0] &&
                                    etaText(
                                      sh.events[0].status,
                                      sh.events[0].eta,
                                    )
                                      ? `${etaText(sh.events[0].status, sh.events[0].eta)} · `
                                      : ""}
                                    {sh.events.length} update
                                    {sh.events.length !== 1 ? "s" : ""}
                                  </Typography>
                                </Box>
                                {sh.events.length ? (
                                  renderEventTimeline(sh.events, true)
                                ) : (
                                  <Typography variant="body2" color={T.grey600}>
                                    No status history recorded.
                                  </Typography>
                                )}
                              </Box>
                            ))}
                          </Stack>
                        ) : it.events.length ? (
                          renderEventTimeline(it.events)
                        ) : (
                          <Typography variant="body2" color={T.grey600}>
                            No status history recorded for this item.
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              </Collapse>
            </Card>
          );
        })}
      </Stack>
    );
  };

export const makeJobTable =
  ({
    groupByForm,
    selectedOrder,
    getOrderRfd,
    expanded,
    setExpanded,
    pdfLoadingId,
    openDocPdf,
    canViewFinanceTotals,
  }) =>
  (docs, partyLabel, partyKey, kind) => {
    const groups = groupByForm(docs);
    const live = docs.filter((d) => d.status !== "void");
    const grandTotal = sumBy(live, docTotalAed);
    const grandBalance = sumBy(live, docBalanceAed);
    const grandPaid = sumBy(live, docPaidAed);
    const headCell = { bgcolor: T.teal, color: "#fff", fontWeight: "bold" };
    const rfdDate = selectedOrder?.rfd_date || getOrderRfd();
    const rfdTxt = rfdDate ? dayjs(rfdDate).format("MMM DD, YYYY") : "-";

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
                  const open = expanded[k] ?? false;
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
                      onClick={() => setExpanded((p) => ({ ...p, [k]: !open }))}
                      sx={{ cursor: "pointer", bgcolor: T.grey100 }}
                    >
                      <TableCell sx={{ fontWeight: 700, color: T.tealDark }}>
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <ExpandMoreIcon
                            fontSize="small"
                            sx={{
                              color: (t) =>
                                t.palette.mode === "dark" ? "#5eead4" : T.teal,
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
                            bgcolor: T.tealMid,
                            color: T.tealDark,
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
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!open ? rfdTxt : ""}
                      </TableCell>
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
                              {rfdTxt}
                              {overdueNote(d, kind, rfdDate)}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={statusLabel(d, rfdDate)}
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
                {canViewFinanceTotals && (
                  <TableRow sx={{ bgcolor: T.tealLight }}>
                    <TableCell
                      colSpan={6}
                      align="right"
                      sx={{ fontWeight: 700, color: T.tealDark }}
                    >
                      Grand Total
                    </TableCell>
                    <TableCell />
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: T.tealDark }}
                    >
                      {fmtMoney(grandPaid, "AED")}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: T.tealDark }}
                    >
                      {fmtMoney(grandBalance, "AED")}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ fontWeight: 700, color: T.tealDark }}
                    >
                      {fmtMoney(grandTotal, "AED")}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                )}
              </>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

export const makeRenderJobDetails =
  ({
    billing,
    billingLoading,
    syncingZoho,
    financeView,
    canViewFinanceTotals,
    setFinanceView,
    jobTable,
  }) =>
  () => {
    if (!billing) {
      return (
        <Typography variant="body2" color="text.secondary">
          {billingLoading || syncingZoho
            ? "Loading billing data..."
            : "No invoices or bills found for this order. Click Sync Zoho to fetch them."}
        </Typography>
      );
    }
    const netProfit =
      Number(billing.invoiceTotal || 0) - Number(billing.vendorTotal || 0);
    const margin =
      billing.invoiceTotal > 0
        ? `${((netProfit / billing.invoiceTotal) * 100).toFixed(1)}%`
        : "-";
    const invoices = billing.invoices || [];
    const bills = billing.vendorBills || [];
    const isInvoices = financeView === "invoices";

    return (
      <Stack spacing={3}>
        {billing.rateMissing ? (
          <Alert severity="warning">
            Some documents have no exchange rate yet. Click "Sync Zoho" to load
            it.
          </Alert>
        ) : canViewFinanceTotals ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, 1fr)",
                sm: "repeat(3, 1fr)",
                lg: "repeat(5, 1fr)",
              },
              gap: 1.5,
            }}
          >
            <FinStatCard
              color="#2563eb"
              icon={<DescriptionOutlinedIcon />}
              value={fmtMoney(billing.invoiceTotal, "AED")}
              label="Total Invoice"
              sub={`${invoices.filter((d) => d.status !== "void").length} Invoices`}
            />
            <FinStatCard
              color="#d97706"
              icon={<ReceiptLongOutlinedIcon />}
              value={fmtMoney(billing.vendorTotal, "AED")}
              label="Total Bills"
              sub={`${bills.filter((d) => d.status !== "void").length} Bills`}
            />
            <FinStatCard
              color="#16a34a"
              icon={<AccountBalanceWalletOutlinedIcon />}
              value={fmtMoney(billing.received, "AED")}
              label="Total Received"
              sub={`${
                invoices.filter((d) => d.status !== "void" && docPaidAed(d) > 0)
                  .length
              } Receipts`}
            />
            <FinStatCard
              color="#7c3aed"
              icon={<CreditCardOutlinedIcon />}
              value={fmtMoney(billing.paidOut, "AED")}
              label="Total Bills Paid"
              sub={`${
                bills.filter((d) => d.status !== "void" && docPaidAed(d) > 0)
                  .length
              } Payments`}
            />
            <FinStatCard
              color="#059669"
              icon={<TrendingUpIcon />}
              value={fmtMoney(netProfit, "AED")}
              label="Net Profit"
              sub={`${margin} Margin`}
            />
          </Box>
        ) : null}

        {canViewFinanceTotals && <Divider />}

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <ToggleButtonGroup
            size="small"
            exclusive
            value={financeView}
            onChange={(_, v) => v && setFinanceView(v)}
          >
            <ToggleButton
              value="invoices"
              sx={{ textTransform: "none", px: 2.5 }}
            >
              Invoices ({invoices.length})
            </ToggleButton>
            <ToggleButton value="bills" sx={{ textTransform: "none", px: 2.5 }}>
              Bills ({bills.length})
            </ToggleButton>
          </ToggleButtonGroup>
          <Typography variant="caption" color="text.secondary">
            Click a form number to collapse or expand. Void documents are
            excluded from totals.
          </Typography>
        </Box>

        {isInvoices
          ? jobTable(invoices, "Customer", "customer", "Invoice")
          : jobTable(bills, "Vendor", "vendor", "Bill")}
      </Stack>
    );
  };

export const makeTabs = ({ isReadOnlyRole, canViewJobDetails }) => [
  {
    label: "Overview",
    icon: (
      <InfoIcon
        sx={{
          fontSize: 18,
          color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
        }}
      />
    ),
  },
  {
    label: "Parties",
    icon: (
      <PersonIcon
        sx={{
          fontSize: 18,
          color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
        }}
      />
    ),
  },
  {
    label: "Shipping",
    icon: (
      <InventoryIcon
        sx={{
          fontSize: 18,
          color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
        }}
      />
    ),
  },
  ...(isReadOnlyRole
    ? []
    : [
        {
          label: "History",
          icon: (
            <HistoryIcon
              sx={{
                fontSize: 18,
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              }}
            />
          ),
        },
        {
          label: "Transport",
          icon: (
            <DriveEtaIcon
              sx={{
                fontSize: 18,
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              }}
            />
          ),
        },
        {
          label: "Files",
          icon: (
            <AttachFileIcon
              sx={{
                fontSize: 18,
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              }}
            />
          ),
        },
      ]),
  ...(canViewJobDetails
    ? [
        {
          label: "Finance",
          icon: (
            <PaymentsIcon
              sx={{
                fontSize: 18,
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              }}
            />
          ),
        },
      ]
    : []),
];
