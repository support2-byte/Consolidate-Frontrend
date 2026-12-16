import { useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EditIcon from "@mui/icons-material/Edit";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import RefreshIcon from "@mui/icons-material/Refresh";
import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";
import CloseIcon from "@mui/icons-material/Close";
import EventIcon from "@mui/icons-material/Event";
import { T, copyText } from "../../utils/orders/OrderModalView.helpers";
import { getStatusColors } from "../../utils/orders/Orders.helpers";
import {
  aed,
  fmtDateTime,
  fmtDay,
  freeDaysTone,
  summarizeStorage,
} from "../../utils/orders/OrderView.helpers";

const tealText = (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal);

export const Section = ({ icon, title, count, action, children, sx }) => (
  <Paper
    variant="outlined"
    sx={{
      borderRadius: 2,
      overflow: "hidden",
      bgcolor: "background.paper",
      ...sx,
    }}
  >
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.25}
      sx={{
        px: 2.5,
        py: 1.5,
        borderBottom: (t) => `1px solid ${t.palette.divider}`,
      }}
    >
      {icon && <Box sx={{ display: "flex", color: tealText }}>{icon}</Box>}
      <Typography variant="subtitle1" fontWeight={700}>
        {title}
      </Typography>
      {count != null && (
        <Chip
          size="small"
          label={count}
          sx={{ bgcolor: T.tealMid, color: T.tealDark, fontWeight: 700 }}
        />
      )}
      {action && <Box sx={{ ml: "auto !important" }}>{action}</Box>}
    </Stack>
    <Box sx={{ p: 2.5 }}>{children}</Box>
  </Paper>
);

export const DetailList = ({ rows, cols = 2 }) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: {
        xs: "minmax(0, 1fr)",
        md: `repeat(${cols}, minmax(0, 1fr))`,
      },
      columnGap: 4,
    }}
  >
    {rows.map(([label, value, opts = {}]) => {
      const has = value !== null && value !== undefined && value !== "";
      return (
        <Stack
          key={label}
          direction="row"
          spacing={2}
          sx={{
            py: 1.1,
            borderBottom: (t) => `1px dashed ${t.palette.divider}`,
            alignItems: "flex-start",
          }}
        >
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ width: 130, flexShrink: 0 }}
          >
            {label}
          </Typography>
          <Stack
            direction="row"
            spacing={0.5}
            alignItems="flex-start"
            sx={{ minWidth: 0, flex: 1 }}
          >
            <Typography
              variant="body2"
              fontWeight={600}
              sx={{ wordBreak: "break-word", whiteSpace: "pre-wrap" }}
              color={has ? "text.primary" : "text.disabled"}
            >
              {has ? value : "—"}
            </Typography>
            {has && opts.copy && (
              <Tooltip title="Copy">
                <IconButton
                  size="small"
                  onClick={() => copyText(String(value))}
                  sx={{ p: 0.25 }}
                >
                  <ContentCopyIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        </Stack>
      );
    })}
  </Box>
);

export const IdTiles = ({ ids }) => {
  const tiles = [
    ["CNIC", ids?.cnic],
    ["Emirates ID", ids?.emiratesId],
    ["Passport", ids?.passport],
  ];
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(3, minmax(0, 1fr))",
        },
        gap: 1.5,
      }}
    >
      {tiles.map(([label, value]) => (
        <Box
          key={label}
          onClick={value ? () => copyText(String(value)) : undefined}
          title={value ? "Click to copy" : undefined}
          sx={{
            p: 1.5,
            borderRadius: 1.5,
            border: (t) => `1px solid ${t.palette.divider}`,
            bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
            cursor: value ? "pointer" : "default",
            "&:hover": value ? { borderColor: T.orange } : undefined,
          }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              fontWeight: 700,
              letterSpacing: 0.5,
              textTransform: "uppercase",
            }}
          >
            {label}
          </Typography>
          <Typography
            variant="body2"
            fontWeight={700}
            color={value ? "text.primary" : "text.disabled"}
            sx={{
              wordBreak: "break-all",
              fontFamily: value ? "monospace" : undefined,
            }}
          >
            {value || "Not provided"}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

export const StatusPill = ({ status, sx }) => {
  const colors = getStatusColors(status);
  return (
    <Chip
      size="small"
      label={status || "Created"}
      sx={{
        bgcolor: colors.bg,
        color: colors.text,
        fontWeight: 700,
        ...sx,
      }}
    />
  );
};

export const PartyCard = ({
  index,
  roleLabel,
  name,
  status,
  eta,
  etd,
  rows,
  ids,
  containers = [],
  payment,
}) => (
  <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
    <Stack
      direction="row"
      alignItems="center"
      flexWrap="wrap"
      gap={1.25}
      sx={{
        px: 2.5,
        py: 1.5,
        bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : T.tealLight),
        borderBottom: (t) => `1px solid ${t.palette.divider}`,
      }}
    >
      <Avatar sx={{ width: 30, height: 30, bgcolor: T.teal, fontSize: 13 }}>
        {index}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            fontWeight: 700,
            letterSpacing: 0.5,
            textTransform: "uppercase",
          }}
        >
          {roleLabel}
        </Typography>
        <Typography variant="subtitle1" fontWeight={700} noWrap>
          {name || "—"}
        </Typography>
      </Box>
      <Stack
        direction="row"
        spacing={1}
        flexWrap="wrap"
        sx={{ ml: "auto !important" }}
      >
        {status && <StatusPill status={status} />}
        {payment && (
          <Chip
            size="small"
            variant="outlined"
            label={payment}
            sx={{ fontWeight: 600 }}
          />
        )}
        {eta && (
          <Chip
            size="small"
            icon={<EventIcon sx={{ fontSize: 14 }} />}
            label={`ETA ${fmtDay(eta)}`}
            sx={{ fontWeight: 600 }}
          />
        )}
        {etd && (
          <Chip
            size="small"
            icon={<EventIcon sx={{ fontSize: 14 }} />}
            label={`ETD ${fmtDay(etd)}`}
            sx={{ fontWeight: 600 }}
          />
        )}
      </Stack>
    </Stack>
    <Box sx={{ p: 2.5 }}>
      <DetailList rows={rows} />
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          display: "block",
          mt: 2.5,
          mb: 1,
          fontWeight: 700,
          letterSpacing: 0.5,
          textTransform: "uppercase",
        }}
      >
        Identity documents
      </Typography>
      <IdTiles ids={ids} />
      {containers.length > 0 && (
        <>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: "block",
              mt: 2.5,
              mb: 1,
              fontWeight: 700,
              letterSpacing: 0.5,
              textTransform: "uppercase",
            }}
          >
            Containers
          </Typography>
          <Stack direction="row" gap={0.75} flexWrap="wrap">
            {containers.map((c) => (
              <Chip
                key={c}
                size="small"
                variant="outlined"
                label={c}
                onClick={() => copyText(c)}
                sx={{ borderColor: T.teal, color: tealText, fontWeight: 600 }}
              />
            ))}
          </Stack>
        </>
      )}
    </Box>
  </Paper>
);

export const KpiStrip = ({ totals }) => {
  const kpis = [
    ["Packages", totals.packages.toLocaleString(), T.teal],
    [
      "Weight",
      `${totals.weight.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`,
      "#0277bd",
    ],
    ["Containers", totals.containers, "#7b1fa2"],
    ["Receivers", totals.receivers, T.orange],
    ["Collected", `${totals.pct}%`, "#16a34a"],
  ];
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(3, minmax(0, 1fr))",
          xl: "repeat(5, minmax(0, 1fr))",
        },
        gap: 1.5,
      }}
    >
      {kpis.map(([label, value, color]) => (
        <Paper
          key={label}
          variant="outlined"
          sx={{
            p: 1.75,
            borderRadius: 2,
            borderLeft: `4px solid ${color}`,
          }}
        >
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            {label}
          </Typography>
          <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.2 }}>
            {value}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
};

export const OrderHeader = ({
  order,
  tabs,
  tabValue,
  onTab,
  onBack,
  onEdit,
  onPdf,
  onCollections,
  onDocuments,
  onRefresh,
  pdfBusy,
  readOnly,
  tabProps,
}) => {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);
  const run = (fn) => () => {
    close();
    fn();
  };
  return (
    <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
      <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 1 }}>
          <IconButton size="small" onClick={onBack}>
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <Typography variant="body2" color="text.secondary">
            Orders
          </Typography>
        </Stack>
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "flex-start", md: "center" }}
          justifyContent="space-between"
          gap={2}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              alignItems="center"
              gap={1.25}
              flexWrap="wrap"
            >
              <Typography variant="h5" fontWeight={800} noWrap>
                {order.rgl_booking_number || "Order"}
              </Typography>
              {order.rgl_booking_number && (
                <Tooltip title="Copy form number">
                  <IconButton
                    size="small"
                    onClick={() => copyText(order.rgl_booking_number)}
                  >
                    <ContentCopyIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
              <StatusPill status={order.status} />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Created {fmtDateTime(order.created_at)}
              {order.booking_ref ? ` · Booking Ref ${order.booking_ref}` : ""}
            </Typography>
          </Box>
          <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
            {!readOnly && (
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={onEdit}
                sx={{
                  bgcolor: T.teal,
                  boxShadow: "none",
                  "&:hover": { bgcolor: T.tealDark, boxShadow: "none" },
                }}
              >
                Edit
              </Button>
            )}
            {!readOnly && (
              <Button
                variant="outlined"
                startIcon={<LocalShippingOutlinedIcon />}
                onClick={onCollections}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  borderColor: T.orange,
                  color: T.orange,
                  "&:hover": {
                    borderColor: T.orangeDark,
                    bgcolor: T.orangeLight,
                  },
                }}
              >
                Collection
              </Button>
            )}
            {!readOnly && (
              <Button
                variant="outlined"
                startIcon={<DescriptionOutlinedIcon />}
                onClick={onDocuments}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  borderColor: T.teal,
                  color: tealText,
                }}
              >
                Documents
              </Button>
            )}
            {!readOnly && (
              <Button
                variant="outlined"
                disabled={pdfBusy}
                startIcon={
                  pdfBusy ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <PictureAsPdfIcon />
                  )
                }
                onClick={onPdf}
                sx={{
                  display: { xs: "none", md: "inline-flex" },
                  borderColor: T.teal,
                  color: tealText,
                }}
              >
                PDF
              </Button>
            )}
            <IconButton
              onClick={(e) => setAnchor(e.currentTarget)}
              sx={{ border: (t) => `1px solid ${t.palette.divider}` }}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
            <Menu anchorEl={anchor} open={!!anchor} onClose={close}>
              {!readOnly && (
                <MenuItem
                  onClick={run(onCollections)}
                  sx={{ display: { md: "none" } }}
                >
                  <LocalShippingOutlinedIcon
                    fontSize="small"
                    sx={{ mr: 1.5 }}
                  />
                  New collection
                </MenuItem>
              )}
              {!readOnly && (
                <MenuItem
                  onClick={run(onDocuments)}
                  sx={{ display: { md: "none" } }}
                >
                  <DescriptionOutlinedIcon fontSize="small" sx={{ mr: 1.5 }} />
                  Documents
                </MenuItem>
              )}
              {!readOnly && (
                <MenuItem onClick={run(onPdf)} sx={{ display: { md: "none" } }}>
                  <PictureAsPdfIcon fontSize="small" sx={{ mr: 1.5 }} />
                  Export PDF
                </MenuItem>
              )}
              <MenuItem onClick={run(onRefresh)}>
                <RefreshIcon fontSize="small" sx={{ mr: 1.5 }} />
                Refresh
              </MenuItem>
              {order.tracking_id && (
                <MenuItem onClick={run(() => copyText(order.tracking_id))}>
                  <ContentCopyIcon fontSize="small" sx={{ mr: 1.5 }} />
                  Copy tracking ID
                </MenuItem>
              )}
            </Menu>
          </Stack>
        </Stack>
      </Box>
      <Divider />
      <Tabs
        value={tabValue}
        onChange={(_, v) => onTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          px: { xs: 1, sm: 2 },
          minHeight: 48,
          "& .MuiTab-root": {
            minHeight: 48,
            textTransform: "none",
            fontSize: 14,
            fontWeight: 600,
            gap: 0.75,
          },
          "& .Mui-selected": { color: `${T.teal} !important` },
        }}
        TabIndicatorProps={{
          style: {
            backgroundColor: T.teal,
            height: 3,
            borderRadius: "3px 3px 0 0",
          },
        }}
      >
        {tabs.map((t, i) => (
          <Tab
            key={t.label}
            label={t.label}
            icon={t.icon}
            iconPosition="start"
            {...tabProps(i)}
          />
        ))}
      </Tabs>
    </Paper>
  );
};

const SideBlock = ({ title, children, action }) => (
  <Box sx={{ px: 2.5, py: 2 }}>
    <Stack direction="row" alignItems="center" sx={{ mb: 1.25 }}>
      <Typography
        variant="caption"
        sx={{ fontWeight: 800, letterSpacing: 0.6, textTransform: "uppercase" }}
        color="text.secondary"
      >
        {title}
      </Typography>
      {action && <Box sx={{ ml: "auto" }}>{action}</Box>}
    </Stack>
    {children}
  </Box>
);

const SideRow = ({ label, value, copy }) => (
  <Stack
    direction="row"
    justifyContent="space-between"
    alignItems="flex-start"
    gap={1}
    sx={{ py: 0.5 }}
  >
    <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
      {label}
    </Typography>
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.25}
      sx={{ minWidth: 0 }}
    >
      <Typography
        variant="body2"
        fontWeight={600}
        sx={{ textAlign: "right", wordBreak: "break-word" }}
      >
        {value || "—"}
      </Typography>
      {copy && value && (
        <IconButton
          size="small"
          sx={{ p: 0.25 }}
          onClick={() => copyText(String(value))}
        >
          <ContentCopyIcon sx={{ fontSize: 13 }} />
        </IconButton>
      )}
    </Stack>
  </Stack>
);

export const SummaryPanel = ({
  order,
  totals,
  storage,
  storageLoading,
  canSeeStorage,
  placeName,
  payments,
  readOnly,
  onCollections,
  onStorage,
}) => {
  const st = summarizeStorage(storage);
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2,
        overflow: "hidden",
        position: { lg: "sticky" },
        top: { lg: 16 },
      }}
    >
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          bgcolor: T.teal,
          color: "#fff",
        }}
      >
        <Typography variant="subtitle1" fontWeight={700}>
          Order summary
        </Typography>
      </Box>
      <SideBlock title="Details">
        <SideRow label="Form No" value={order.rgl_booking_number} copy />
        <SideRow label="Tracking ID" value={order.tracking_id} copy />
        <SideRow label="Booking Ref" value={order.booking_ref} />
        <SideRow label="From" value={placeName(order.place_of_loading)} />
        <SideRow label="To" value={placeName(order.place_of_delivery)} />
      </SideBlock>
      <Divider />
      <SideBlock title="Cargo">
        <SideRow label="Packages" value={totals.packages.toLocaleString()} />
        <SideRow
          label="Weight"
          value={`${totals.weight.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`}
        />
        <SideRow label="Containers" value={totals.containers} />
        <SideRow label="Parties" value={totals.receivers} />
      </SideBlock>
      <Divider />
      <SideBlock
        title="Collection"
        action={
          !readOnly && (
            <Button
              size="small"
              onClick={onCollections}
              sx={{ textTransform: "none", fontWeight: 700, color: T.orange }}
            >
              + Add
            </Button>
          )
        }
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="baseline"
        >
          <Typography variant="body2" fontWeight={800}>
            {totals.collected.toLocaleString()}
            <Typography component="span" variant="body2" color="text.secondary">
              {" "}
              / {totals.packages.toLocaleString()} pkgs
            </Typography>
          </Typography>
          <Typography variant="body2" fontWeight={800}>
            {totals.pct}%
          </Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={totals.pct}
          sx={{
            my: 1,
            height: 8,
            borderRadius: 4,
            bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e3ecea"),
            "& .MuiLinearProgress-bar": {
              borderRadius: 4,
              bgcolor: totals.pct >= 100 ? "#16a34a" : T.teal,
            },
          }}
        />
        <Typography variant="caption" color="text.secondary">
          {totals.packages > 0 && totals.left === 0
            ? "Everything has been collected"
            : `${totals.left.toLocaleString()} pkgs still to be collected`}
        </Typography>
      </SideBlock>
      {canSeeStorage && (
        <>
          <Divider />
          <SideBlock
            title="Storage"
            action={
              st && (
                <Button
                  size="small"
                  onClick={onStorage}
                  sx={{
                    textTransform: "none",
                    fontWeight: 700,
                    color: tealText,
                  }}
                >
                  Reminder log
                </Button>
              )
            }
          >
            {storageLoading && !storage ? (
              <CircularProgress size={18} />
            ) : !st ? (
              <Typography variant="body2" color="text.secondary">
                No cargo in storage
              </Typography>
            ) : (
              <Stack spacing={1}>
                <Chip
                  size="small"
                  variant="outlined"
                  label={
                    st.expiredCount
                      ? `${st.expiredCount} item${st.expiredCount === 1 ? "" : "s"} past free days`
                      : st.tone.label
                  }
                  sx={{
                    alignSelf: "flex-start",
                    bgcolor: st.expiredCount ? "#fdecea" : st.tone.bg,
                    color: st.expiredCount ? "#c62828" : st.tone.text,
                    borderColor: st.expiredCount ? "#c62828" : st.tone.text,
                    fontWeight: 700,
                  }}
                />
                <SideRow
                  label="In storage"
                  value={`${st.qty.toLocaleString()} pkgs`}
                />
                <SideRow label="Per day now" value={aed(st.dailyCharge)} />
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="baseline"
                  sx={{
                    mt: 0.5,
                    p: 1.25,
                    borderRadius: 1.5,
                    bgcolor: T.orangeLight,
                  }}
                >
                  <Typography
                    variant="body2"
                    fontWeight={700}
                    color={T.orangeDark}
                  >
                    Accrued
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    fontWeight={800}
                    color={T.orangeDark}
                  >
                    {aed(st.accrued)}
                  </Typography>
                </Stack>
                <SideRow label="Reminders sent" value={st.sent} />
              </Stack>
            )}
          </SideBlock>
        </>
      )}
      {payments.length > 0 && (
        <>
          <Divider />
          <SideBlock title="Payment">
            <Stack spacing={0.75}>
              {payments.map((p) => (
                <Stack
                  key={p.id}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  gap={1}
                >
                  <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>
                    {p.name}
                  </Typography>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={p.label}
                    sx={{ fontWeight: 600 }}
                  />
                </Stack>
              ))}
            </Stack>
          </SideBlock>
        </>
      )}
    </Paper>
  );
};

export const StorageSection = ({ storage, loading, onOpenLog }) => {
  const items = storage?.items || [];
  const settings = storage?.settings;
  return (
    <Section
      icon={<WarehouseOutlinedIcon fontSize="small" />}
      title="Storage & free days"
      count={items.length}
      action={
        storage && (
          <Button
            size="small"
            onClick={() => onOpenLog("all")}
            sx={{ textTransform: "none", fontWeight: 700, color: tealText }}
          >
            Reminder log ({storage.totals?.sent || 0})
          </Button>
        )
      }
    >
      {loading && !storage ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
          <CircularProgress size={26} />
        </Box>
      ) : !items.length ? (
        <Typography variant="body2" color="text.secondary">
          Nothing is waiting in storage. Items appear here once they are Ready
          for Delivery and not yet fully collected.
        </Typography>
      ) : (
        <>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 880 }}>
              <TableHead>
                <TableRow>
                  {[
                    "Item",
                    "Pending",
                    "RFD date",
                    "Days",
                    "Free days",
                    "Billable",
                    "Rate / unit / day",
                    "Accrued",
                    "Reminders",
                  ].map((h) => (
                    <TableCell
                      key={h}
                      sx={{
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        fontSize: 12,
                      }}
                    >
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((row) => {
                  const tone = freeDaysTone(row);
                  return (
                    <TableRow key={row.itemId} hover>
                      <TableCell sx={{ maxWidth: 220 }}>
                        <Tooltip title={row.itemRef || ""}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {row.item}
                          </Typography>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        {row.qty.toLocaleString()} {row.unit}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {fmtDay(row.rfdDate)}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {row.elapsedDays}
                      </TableCell>
                      <TableCell>
                        <Tooltip
                          title={`Free until ${fmtDay(row.freeEndDate)}`}
                        >
                          <Chip
                            size="small"
                            variant="outlined"
                            label={tone.label}
                            sx={{
                              bgcolor: tone.bg,
                              color: tone.text,
                              borderColor: tone.text,
                              fontWeight: 600,
                            }}
                          />
                        </Tooltip>
                      </TableCell>
                      <TableCell>{row.billableDays}</TableCell>
                      <TableCell>{aed(row.rate)}</TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color={
                            row.accrued > 0 ? T.orangeDark : "text.secondary"
                          }
                          noWrap
                        >
                          {aed(row.accrued)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          clickable={row.sentCount > 0}
                          onClick={
                            row.sentCount > 0
                              ? () => onOpenLog(row.itemId)
                              : undefined
                          }
                          label={`${row.sentCount} sent`}
                          sx={{
                            fontWeight: 600,
                            bgcolor: row.sentCount ? T.tealMid : "action.hover",
                            color: row.sentCount
                              ? T.tealDark
                              : "text.secondary",
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            gap={1}
            sx={{ mt: 2 }}
          >
            <Typography variant="caption" color="text.secondary">
              {settings
                ? `Defaults: ${aed(settings.rate)} per unit per day, ${settings.freeDays} free days. This order may override them.`
                : ""}
            </Typography>
            <Stack direction="row" spacing={2} alignItems="baseline">
              <Typography variant="body2" color="text.secondary">
                Total accrued
              </Typography>
              <Typography variant="h6" fontWeight={800} color={T.orangeDark}>
                {aed(storage.totals?.accrued)}
              </Typography>
            </Stack>
          </Stack>
        </>
      )}
    </Section>
  );
};

export const StorageLogDialog = ({ open, onClose, storage, itemId }) => {
  const rows = (storage?.log || []).filter(
    (r) => itemId === "all" || Number(r.order_item_id) === Number(itemId),
  );
  const itemName = (id) =>
    (storage?.items || []).find((i) => Number(i.itemId) === Number(id))?.item ||
    "—";
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography fontWeight={700}>Storage reminders sent</Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0, height: "60vh", overflowY: "auto" }}>
        {rows.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ p: 3 }}>
            No reminders have been sent yet.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {["Sent at", "To", "Role", "Item", "Billable", "Accrued"].map(
                    (h) => (
                      <TableCell key={h} sx={{ fontWeight: 700 }}>
                        {h}
                      </TableCell>
                    ),
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id} hover>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {fmtDateTime(r.sent_at)}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {r.recipient_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {r.recipient_email}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ textTransform: "capitalize" }}>
                      {r.recipient_type}
                    </TableCell>
                    <TableCell>{itemName(r.order_item_id)}</TableCell>
                    <TableCell>{r.billable_days}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {aed(r.accrued_amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
};
