import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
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
import { ItemRow, ReceiverProgress } from "./TrackingPage.parts";
import { fmtDate, stepIndex } from "../../utils/tracking/TrackingPage.helpers";

export const OrderDetailedLayout = ({ trackingData, timelineSteps = [] }) => {
  const {
    tracking_id,
    rgl_booking_number,
    created_at,
    receivers = [],
  } = trackingData;

  const senderName = trackingData.sender_name || trackingData.sender || "—";
  const lastIdx = timelineSteps.length - 1;
  const rankOf = (status) => Math.max(stepIndex(timelineSteps, status), 0);

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto", px: 2 }}>
      <Paper
        elevation={4}
        sx={{
          p: { xs: 4, md: 5 },
          mb: 6,
          borderRadius: 3,
          background: "linear-gradient(135deg, #0d6c6a 0%, #1b263b 100%)",
          color: "#fff",
          textAlign: "center",
        }}
      >
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Tracking ID: {tracking_id || "—"}
        </Typography>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={3}
          justifyContent="center"
          sx={{ mt: 2, opacity: 0.95 }}
        >
          <Typography>
            Form No: <strong>{rgl_booking_number || "—"}</strong>
          </Typography>
          <Typography>
            Sender: <strong>{senderName}</strong>
          </Typography>
          <Typography>
            Created: <strong>{fmtDate(created_at)}</strong>
          </Typography>
          {trackingData.transport_type && (
            <Typography>
              Mode: <strong>{trackingData.transport_type}</strong>
            </Typography>
          )}
        </Stack>
      </Paper>

      <Typography
        variant="h5"
        fontWeight={700}
        sx={{ mb: 3, textAlign: "center" }}
      >
        Delivery Destinations ({receivers.length})
      </Typography>

      {receivers.map((receiver, idx) => {
        const items = receiver.shippingDetails || [];

        const leastItem = items.reduce(
          (min, it) =>
            !min || rankOf(it.status) < rankOf(min.status) ? it : min,
          null,
        );
        const currentIndex = leastItem ? rankOf(leastItem.status) : 0;
        const deliveredCount = items.filter(
          (i) => rankOf(i.status) === lastIdx,
        ).length;

        return (
          <Accordion
            key={receiver.id}
            defaultExpanded={idx === 0}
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
                background: "linear-gradient(135deg, #1b263b 0%, #0d6c6a 100%)",
              }}
            >
              <Box sx={{ width: "100%" }}>
                <Typography variant="h6" fontWeight={700}>
                  Receiver {idx + 1}: {receiver.receiverName || "—"}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  {receiver.receiverAddress || "—"}
                  {receiver.receiverEmail && ` • ${receiver.receiverEmail}`}
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ mt: 1, flexWrap: "wrap" }}
                >
                  <Chip
                    size="small"
                    label={`${items.length} item${items.length === 1 ? "" : "s"}`}
                    sx={{
                      bgcolor: "#1976d2",
                      color: "#fff",
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    size="small"
                    label={`${deliveredCount}/${items.length} delivered`}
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
            </AccordionSummary>

            <AccordionDetails
              sx={{ p: { xs: 2, md: 3 }, bgcolor: "background.paper" }}
            >
              {timelineSteps.length > 0 && items.length > 0 && (
                <>
                  <Typography variant="subtitle2" color="text.secondary">
                    Overall progress (based on the least advanced item
                    {leastItem?.trackingId ? `: ${leastItem.trackingId}` : ""})
                  </Typography>
                  <ReceiverProgress
                    steps={timelineSteps}
                    currentIndex={currentIndex}
                  />
                </>
              )}

              <TableContainer
                component={Paper}
                sx={{
                  border: (t) => `1px solid ${t.palette.divider}`,
                  borderRadius: 2,
                  mt: 1,
                }}
              >
                <Table size="medium">
                  <TableHead>
                    <TableRow
                      sx={{
                        bgcolor: (t) =>
                          t.palette.mode === "dark" ? "#243044" : "#f8fafc",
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
                        <strong>Qty</strong>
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
                      <TableCell>
                        <strong>Consignment</strong>
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {items.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} align="center">
                          No items found for this receiver.
                        </TableCell>
                      </TableRow>
                    ) : (
                      items.map((item) => (
                        <ItemRow
                          key={item.id}
                          item={item}
                          steps={timelineSteps}
                        />
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {receiver.dropOffDetails?.length > 0 && (
                <Paper
                  variant="outlined"
                  sx={{
                    p: { xs: 1.5, sm: 3 },
                    mt: 3,
                    bgcolor: (t) =>
                      t.palette.mode === "dark" ? "#523e35" : "#fffbeb",
                    border: (t) =>
                      t.palette.mode === "dark"
                        ? "1px solid rgba(245,130,32,0.4)"
                        : "1px solid #fde68a",
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                    Pickup / Drop-off Schedule
                  </Typography>
                  <Stack spacing={2}>
                    {receiver.dropOffDetails.map((d, i) => (
                      <Box key={i}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {d.drop_method || "—"}
                        </Typography>
                        <Typography variant="body2">
                          {d.dropoff_name} • {d.drop_off_mobile || "—"}
                          {d.plate_no && ` • Vehicle: ${d.plate_no}`}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Date: {fmtDate(d.drop_date)}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              )}
            </AccordionDetails>
          </Accordion>
        );
      })}

      <Paper
        elevation={4}
        sx={{
          mt: 8,
          p: { xs: 4, md: 6 },
          textAlign: "center",
          borderRadius: 4,
          background: "linear-gradient(135deg, #0d6c6a 0%, #1b263b 100%)",
          color: "white",
        }}
      >
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Need Help with Pickup or Delivery?
        </Typography>
        <Typography
          variant="body1"
          sx={{ mb: 4, opacity: 0.9, maxWidth: 600, mx: "auto" }}
        >
          Contact support for scheduling, status updates, or questions.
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
