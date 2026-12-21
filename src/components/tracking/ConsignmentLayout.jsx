import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PhoneIcon from "@mui/icons-material/Phone";
import { ConsignmentItemRow, ReceiverProgress } from "./TrackingPage.parts";
import {
  fmtDate,
  fmtDateTime,
  normalizeShipments,
  stepIndex,
} from "../../utils/tracking/TrackingPage.helpers";

export const ConsignmentLayout = ({ trackingData, timelineSteps = [] }) => {
  if (!trackingData) {
    return (
      <Alert severity="info" sx={{ maxWidth: 800, mx: "auto", mt: 4 }}>
        No consignment data received. Please try searching again.
      </Alert>
    );
  }

  const cons = trackingData.consignment || {};
  const orders = trackingData.orders || [];
  const summary = trackingData.summary || {};

  const allShipments = orders.flatMap((o) =>
    (o.receivers || []).flatMap((r) =>
      (r.shippingDetails || []).flatMap((it) =>
        normalizeShipments(it, timelineSteps),
      ),
    ),
  );
  const deliveredShipments = allShipments.filter((s) => s.delivered).length;
  const progressPercent = allShipments.length
    ? Math.round((deliveredShipments / allShipments.length) * 100)
    : 0;

  const containerList = cons.containers?.length
    ? cons.containers.map((c) => c.containerNo).filter(Boolean)
    : summary.active_containers || [];

  const vesselName = cons.vessel ? `Vessel ${cons.vessel}` : "—";

  const stats = [
    { label: "Orders", value: summary.order_count ?? orders.length },
    { label: "Items", value: summary.item_count },
    {
      label: "Packages in this consignment",
      value: summary.total_assigned,
    },
    {
      label: "Total Weight",
      value: summary.total_weight_kg,
      suffix: " kg",
    },
  ];

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto", px: { xs: 2, md: 3 } }}>
      <Paper
        elevation={5}
        sx={{
          p: { xs: 4, md: 6 },
          mb: 6,
          borderRadius: 3,
          background: "linear-gradient(135deg, #0d6c6a 0%, #1b263b 100%)",
          color: "white",
        }}
      >
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Consignment: {cons.number || "Not available"}
        </Typography>
        <Typography variant="h6" sx={{ opacity: 0.9, mb: 4 }}>
          Status: <strong>{cons.status || "Unknown"}</strong>
        </Typography>

        <Grid container spacing={3}>
          <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={3}>
            <Typography variant="subtitle2" color="grey.400">
              Route
            </Typography>
            <Typography variant="h6">
              {cons.origin || "—"} → {cons.destination || "—"}
            </Typography>
          </Grid>
          <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={3}>
            <Typography variant="subtitle2" color="grey.400">
              Vessel / Voyage
            </Typography>
            <Typography variant="h6">
              {vesselName} / {cons.voyage || "—"}
            </Typography>
          </Grid>
          <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={3}>
            <Typography variant="subtitle2" color="grey.400">
              ETA
            </Typography>
            <Typography variant="h6">{fmtDate(cons.eta)}</Typography>
          </Grid>
          <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={3}>
            <Typography variant="subtitle2" color="grey.400">
              Containers
            </Typography>
            <Typography variant="h6" sx={{ wordBreak: "break-all" }}>
              {containerList.join(", ") || "—"}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      <Paper
        elevation={2}
        sx={{
          p: { xs: 3, md: 5 },
          mb: 6,
          borderRadius: 3,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#f8fafc"),
          border: (t) =>
            t.palette.mode === "dark"
              ? "1px solid rgba(25,118,210,0.4)"
              : "1px solid #e0e7ff",
        }}
      >
        <Typography variant="h5" fontWeight={700} sx={{ mb: 4 }}>
          Consignment Overview
        </Typography>

        {orders.length > 0 ? (
          <>
            <Grid container spacing={4}>
              {stats.map((s) => (
                <Grid sx={{ width: { xs: "calc(50% - 8px)", sm: "auto" } }} item xs={6} sm={3} key={s.label}>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    {s.label}
                  </Typography>
                  <Typography variant="h5" fontWeight={600}>
                    {s.value != null
                      ? `${Number(s.value).toLocaleString()}${s.suffix || ""}`
                      : "—"}
                  </Typography>
                </Grid>
              ))}
            </Grid>

            <Box sx={{ mt: 4 }}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">
                  Delivery progress
                </Typography>
                <Typography variant="subtitle2" fontWeight={700}>
                  {deliveredShipments}/{allShipments.length} shipments delivered
                  ({progressPercent}%)
                </Typography>
              </Stack>
              <Box
                sx={{
                  mt: 1,
                  height: 8,
                  borderRadius: 4,
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0",
                  overflow: "hidden",
                }}
              >
                <Box
                  sx={{
                    height: "100%",
                    width: `${progressPercent}%`,
                    bgcolor: "#16a34a",
                    transition: "width 0.6s ease",
                  }}
                />
              </Box>
              {summary.latest_activity && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 1, display: "block" }}
                >
                  Last activity: {fmtDateTime(summary.latest_activity)}
                </Typography>
              )}
            </Box>
          </>
        ) : (
          <Box sx={{ py: 6, textAlign: "center", color: "text.secondary" }}>
            <Typography variant="h6" gutterBottom>
              No cargo assigned yet
            </Typography>
            <Typography variant="body1">
              Details will appear once items are assigned to this consignment.
            </Typography>
          </Box>
        )}
      </Paper>

      {orders.length > 0 && (
        <>
          <Typography
            variant="h5"
            fontWeight={700}
            sx={{ mb: 3, textAlign: "center" }}
          >
            Associated Orders ({orders.length})
          </Typography>

          {orders.map((order, oIdx) => (
            <Accordion
              key={order.order_id}
              defaultExpanded={oIdx === 0}
              sx={{
                mb: 2,
                borderRadius: 2,
                overflow: "hidden",
                "&:before": { display: "none" },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon sx={{ color: "#fff" }} />}
                sx={{
                  color: "#fff",
                  background:
                    "linear-gradient(135deg, #0d6c6a 0%, #1b263b 100%)",
                }}
              >
                <Box sx={{ width: "100%" }}>
                  <Typography variant="h6" fontWeight={700}>
                    Order #{order.rgl_booking_number || "—"} •{" "}
                    {order.booking_ref || "—"}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    Tracking ID: {order.tracking_id || "—"}
                    {order.sender_name && ` • Sender: ${order.sender_name}`}
                    {order.transport_type && ` • ${order.transport_type}`}
                  </Typography>
                </Box>
              </AccordionSummary>

              <AccordionDetails
                sx={{ p: { xs: 2, md: 3 }, bgcolor: "background.paper" }}
              >
                <Stack spacing={3}>
                  {(order.receivers || []).map((receiver, idx) => {
                    const items = receiver.shippingDetails || [];

                    const lastIdx = timelineSteps.length - 1;
                    const rankOf = (status) =>
                      Math.max(stepIndex(timelineSteps, status), 0);

                    const progressItems = receiver.allItems?.length
                      ? receiver.allItems
                      : items.map((it) => {
                          const sh = normalizeShipments(it, timelineSteps);
                          const least = sh.reduce(
                            (min, s) => (!min || s.idx < min.idx ? s : min),
                            null,
                          );
                          return {
                            trackingId: it.trackingId,
                            status: least?.status || it.status,
                          };
                        });

                    const leastItem = progressItems.reduce(
                      (min, it) =>
                        !min || rankOf(it.status) < rankOf(min.status)
                          ? it
                          : min,
                      null,
                    );
                    const currentIndex = leastItem
                      ? rankOf(leastItem.status)
                      : 0;
                    const deliveredCount = progressItems.filter(
                      (it) => rankOf(it.status) === lastIdx,
                    ).length;

                    return (
                      <Paper
                        key={receiver.id}
                        variant="outlined"
                        sx={{ borderRadius: 2, overflow: "hidden" }}
                      >
                        <Box
                          sx={{
                            background:
                              "linear-gradient(135deg, #1b263b 0%, #0d6c6a 100%)",
                            color: "#fff",
                            p: { xs: 1.5, sm: 3 },
                          }}
                        >
                          <Typography variant="h6" fontWeight={700}>
                            Receiver {idx + 1}: {receiver.receiverName || "—"}
                          </Typography>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>
                            {receiver.receiverAddress || "—"}
                            {receiver.receiverEmail &&
                              ` • ${receiver.receiverEmail}`}
                          </Typography>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ mt: 1, flexWrap: "wrap" }}
                          >
                            <Chip
                              size="small"
                              label={`${items.length} of ${progressItems.length} item${progressItems.length === 1 ? "" : "s"} in this consignment`}
                              sx={{
                                bgcolor: "#1976d2",
                                color: "#fff",
                                fontWeight: 600,
                              }}
                            />
                            <Chip
                              size="small"
                              label={`${deliveredCount}/${progressItems.length} delivered`}
                              sx={{
                                bgcolor: "#16a34a",
                                color: "#fff",
                                fontWeight: 600,
                              }}
                            />
                            {leastItem && (
                              <Chip
                                size="small"
                                label={`Current: ${leastItem.status}`}
                                sx={{
                                  bgcolor: "#f58220",
                                  color: "#fff",
                                  fontWeight: 600,
                                }}
                              />
                            )}
                          </Stack>
                        </Box>

                        {timelineSteps.length > 0 && items.length > 0 && (
                          <Box
                            sx={{ px: 3, pt: 2, bgcolor: "background.paper" }}
                          >
                            <Typography
                              variant="subtitle2"
                              color="text.secondary"
                            >
                              Overall progress (based on the least advanced item
                              {leastItem?.trackingId
                                ? `: ${leastItem.trackingId}`
                                : ""}
                              )
                            </Typography>
                            <ReceiverProgress
                              steps={timelineSteps}
                              currentIndex={currentIndex}
                            />
                          </Box>
                        )}

                        <TableContainer>
                          <Table size="medium">
                            <TableHead>
                              <TableRow
                                sx={{
                                  bgcolor: (t) =>
                                    t.palette.mode === "dark"
                                      ? "#243044"
                                      : "#f8fafc",
                                }}
                              >
                                <TableCell />
                                <TableCell>
                                  <strong>Tracking ID</strong>
                                </TableCell>
                                <TableCell>
                                  <strong>Description</strong>
                                </TableCell>
                                <TableCell align="right">
                                  <strong>In this consignment</strong>
                                </TableCell>
                                <TableCell align="right">
                                  <strong>Total Qty</strong>
                                </TableCell>
                                <TableCell align="right">
                                  <strong>Remaining</strong>
                                </TableCell>
                                <TableCell align="right">
                                  <strong>Weight</strong>
                                </TableCell>
                                <TableCell>
                                  <strong>Status</strong>
                                </TableCell>
                                <TableCell>
                                  <strong>ETA</strong>
                                </TableCell>
                                <TableCell>
                                  <strong>Container</strong>
                                </TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {items.map((item) => (
                                <ConsignmentItemRow
                                  key={item.id}
                                  item={item}
                                  steps={timelineSteps}
                                />
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>

                        {receiver.dropOffDetails?.length > 0 && (
                          <Box
                            sx={{
                              p: { xs: 1.5, sm: 3 },
                              bgcolor: (t) =>
                                t.palette.mode === "dark"
                                  ? "#523e35"
                                  : "#fffbeb",
                              borderTop: (t) =>
                                t.palette.mode === "dark"
                                  ? "1px solid rgba(245,130,32,0.4)"
                                  : "1px solid #fde68a",
                            }}
                          >
                            <Typography
                              variant="subtitle1"
                              fontWeight={600}
                              gutterBottom
                            >
                              Pickup / Drop-off Schedule
                            </Typography>
                            <Stack spacing={2}>
                              {receiver.dropOffDetails.map((d, i) => (
                                <Box key={i}>
                                  <Typography
                                    variant="subtitle2"
                                    fontWeight={600}
                                  >
                                    {d.drop_method || "—"}
                                  </Typography>
                                  <Typography variant="body2">
                                    {d.dropoff_name} •{" "}
                                    {d.drop_off_mobile || "—"}
                                    {d.plate_no && ` • Vehicle: ${d.plate_no}`}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Date: {fmtDate(d.drop_date)}
                                  </Typography>
                                </Box>
                              ))}
                            </Stack>
                          </Box>
                        )}
                      </Paper>
                    );
                  })}
                </Stack>
              </AccordionDetails>
            </Accordion>
          ))}
        </>
      )}

      <Paper
        sx={{
          mt: 8,
          p: { xs: 4, md: 6 },
          textAlign: "center",
          background: "linear-gradient(135deg, #0d6c6a 0%, #1b263b 100%)",
          color: "white",
          borderRadius: 3,
        }}
      >
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Questions about this consignment?
        </Typography>
        <Typography variant="body1" sx={{ mb: 4, opacity: 0.9 }}>
          Contact our team for status updates, documentation, or delivery
          scheduling.
        </Typography>
        <Button
          variant="contained"
          size="large"
          startIcon={<PhoneIcon />}
          sx={{
            px: 6,
            py: 1.8,
            fontSize: "1.1rem",
            color: "#fff",
            fontWeight: 600,
            borderRadius: 50,
          }}
        >
          Call Now: +971 555 658321
        </Button>
      </Paper>
    </Box>
  );
};
