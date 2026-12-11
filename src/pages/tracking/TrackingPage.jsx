import { useState } from "react";
import { Box, Paper, Typography, TextField, Button, Select, MenuItem, FormControl, InputLabel, Stack, CircularProgress, Alert } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { api } from "../../libs/client";
import { useContext } from "react";
import { AppContext } from "../../context/AppContext";
import { ConsignmentLayout } from "../../components/tracking/ConsignmentLayout";
import { ItemRefLayout } from "../../components/tracking/ItemRefLayout";
import { OrderDetailedLayout } from "../../components/tracking/OrderDetailedLayout";
import { stepIndex } from "../../utils/tracking/TrackingPage.helpers";

const TrackingPage = () => {
  const { places, statuses } = useContext(AppContext);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [trackingData, setTrackingData] = useState(null);
  const [trackType, setTrackType] = useState("item_tracking");

  const EXCLUDED_TIMELINE_STATUSES = ["Rejected", "Canceled", "Cancelled"];

  const orderedStatuses = (statuses || [])
    .filter((s) => s.status)
    .filter((s) => !EXCLUDED_TIMELINE_STATUSES.includes(s.order_status))
    .sort((a, b) => a.sorting_number - b.sorting_number)
    .map((s) => s.order_status);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!value.trim()) return;

    setLoading(true);
    setError("");
    setTrackingData(null);

    const reference = value.trim().toUpperCase();

    const typeToEndpoint = {
      item_tracking: "item",
      order_tracking: "order",
      rglBookingNo: "rgl",
      consignment_no: "consignment_no",
    };

    const endpoint = typeToEndpoint[trackType];
    if (!endpoint) {
      setError("Invalid tracking type");
      setLoading(false);
      return;
    }
    const url = `/api/orders/track/${endpoint}/${encodeURIComponent(reference)}`;

    try {
      const res = await api.get(url);
      let rawData = res.data?.data ?? res.data;
      let trackingDataToSet;

      if (trackType === "consignment_no") {
        if (!rawData?.orders?.length) {
          setError("No orders found for this consignment");
          setLoading(false);
          return;
        }

        trackingDataToSet = {
          consignment: rawData.consignment || {},
          orders: rawData.orders || [],
          summary: rawData.summary || {},
        };

        if (!trackingDataToSet.consignment?.number) {
          setError("Consignment number is missing in response");
          setLoading(false);
          return;
        }
      } else {
        const mainOrder = rawData.orders?.[0] || rawData;
        trackingDataToSet = {
          order_id: mainOrder.order_id || rawData.order_id || "—",

          tracking_id: mainOrder.tracking_id || rawData.tracking_id || null,

          booking_ref: mainOrder.booking_ref || rawData.booking_ref || "—",
          rgl_booking_number:
            mainOrder.rgl_booking_number || rawData.rgl_booking_number || "-",
          place_of_delivery:
            mainOrder.place_of_delivery || rawData.place_of_delivery || "",
          place_of_loading:
            mainOrder.place_of_loading || rawData.place_of_loading || "",

          created_at: mainOrder.created_at || rawData.created_at || "—",
          status: mainOrder.status || rawData.status || "In Process",
          overall_status:
            mainOrder.overall_status || rawData.overall_status || "In Process",
          eta:
            mainOrder.receivers?.[0]?.eta ||
            rawData.eta ||
            rawData.consignment?.eta ||
            "—",
          sender: mainOrder.sender_name || rawData.sender_name || null,
          sender_email: mainOrder.sender_email || rawData.sender_email || null,
          sender_contact:
            mainOrder.sender_contact || rawData.sender_contact || null,
          sender_name: mainOrder.sender_name || rawData.sender_name || null,
          transport_type:
            mainOrder.transport_type || rawData.transport_type || null,
          collection_scope:
            mainOrder.collection_scope || rawData.collection_scope || null,
          receivers: mainOrder.receivers || rawData.receivers || [],
          total_assigned_qty:
            mainOrder.total_assigned_qty || rawData.total_assigned_qty || 0,

          consignment: rawData.consignment
            ? {
                number: rawData.consignment.number,
                status: rawData.consignment.status,
                eta: rawData.consignment.eta,
                origin: rawData.consignment.origin,
                destination: rawData.consignment.destination,
                vessel: rawData.consignment.vessel,
                voyage: rawData.consignment.voyage,
                containers: rawData.consignment.containers,
              }
            : null,
        };
      }

      if (trackType === "consignment_no") {
        if (!trackingDataToSet.orders?.length) {
          setError("No valid orders found in consignment");
          setLoading(false);
          return;
        }
      } else {
        if (!trackingDataToSet.receivers?.length) {
          setError(
            "No receivers/tracking information found for this reference",
          );
          setLoading(false);
          return;
        }
      }

      setTrackingData(trackingDataToSet);
    } catch (err) {
      let msg = "Failed to load tracking details";
      if (err.response) {
        switch (err.response.status) {
          case 404:
            msg = "No shipment found for this reference";
            break;
          case 400:
            msg = err.response.data?.message || "Invalid reference format";
            break;
          case 500:
            msg = "Server error – please try again later";
            break;
          default:
            msg = err.response.data?.message || msg;
        }
      }
      setError(msg);
      console.error("Tracking error:", err);
    } finally {
      setLoading(false);
    }
  };

  const isItemTrackingLayout = trackType === "item_tracking";
  const isOrderLayout = ["order_tracking", "rglBookingNo"].includes(trackType);
  const isConsignmentLayout = trackType === "consignment_no";

  const receiver = trackingData?.receivers?.[0];

  const currentStatus =
    receiver?.current_status ||
    receiver?.status ||
    trackingData?.status ||
    orderedStatuses[0];

  const currentStepIndex = stepIndex(orderedStatuses, currentStatus);
  const completedSteps = currentStepIndex >= 0 ? currentStepIndex + 1 : 1;
  const progressPercent = (completedSteps / orderedStatuses.length) * 100;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: (t) => t.palette.mode === "dark" ? "#243044" : "#f8f9fa", pb: 8 }}>
      <Box
        sx={{
          backgroundColor: "#0d6c6a",
          color: "white",
          borderRadius: { xs: 0, md: 3 },
          p: { xs: 4, md: 6 },
          mb: 6,
          height: 300,
          textAlign: "center",
        }}
      >
        <Typography variant="h3" fontWeight={800} sx={{ mt: 2 }}>
          Track Shipment
        </Typography>

        <Paper sx={{ p: 3, maxWidth: 800, mx: "auto", borderRadius: 3, mt: 4 }}>
          <form onSubmit={handleSearch}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems="center"
            >
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>Track by</InputLabel>
                <Select
                  value={trackType}
                  label="Track by"
                  color="#000"
                  onChange={(e) => setTrackType(e.target.value)}
                  disabled={loading}
                >
                  <MenuItem value="item_tracking">Item Tracking ID</MenuItem>
                  <MenuItem value="order_tracking">Order Tracking ID</MenuItem>
                  <MenuItem value="rglBookingNo">Form No</MenuItem>
                  <MenuItem value="consignment_no">Consignment No</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                placeholder={
                  trackType === "item_tracking"
                    ? "e.g. RGSL-ORD-K7M4PX"
                    : trackType === "order_tracking"
                      ? "e.g. RGSL-ORD-XWS2LMV2"
                      : trackType === "consignment_no"
                        ? "e.g. 24xxxx"
                        : "e.g. 24xxxx"
                }
                value={value}
                onChange={(e) => setValue(e.target.value.trim())}
                InputProps={{
                  startAdornment: (
                    <SearchIcon sx={{ color: "action.active", mr: 1 }} />
                  ),
                }}
                disabled={loading}
              />

              <Button
                type="submit"
                variant="contained"
                disabled={loading || !value.trim()}
                sx={{
                  minWidth: 140,
                  py: 2.5,
                  color: "#fff",
                  fontWeight: "bold",
                }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  "Track"
                )}
              </Button>
            </Stack>
          </form>
        </Paper>
      </Box>

      {loading && (
        <Box sx={{ textAlign: "center", mt: 10 }}>
          <CircularProgress size={60} />
          <Typography variant="h6" sx={{ mt: 3 }}>
            Searching shipment...
          </Typography>
        </Box>
      )}

      {error && !loading && (
        <Alert severity="error" sx={{ maxWidth: 700, mx: "auto", mt: 5 }}>
          {error}
        </Alert>
      )}

      {!trackingData && !loading && !error && (
        <Box sx={{ textAlign: "center", mt: 10, color: "text.secondary" }}>
          <Typography variant="h6">
            Enter your reference number above to track your shipment
          </Typography>
        </Box>
      )}

      {trackingData && !loading && (
        <Box sx={{ maxWidth: 1400, mx: "auto", px: { xs: 2, md: 4 } }}>
          {isItemTrackingLayout && (
            <ItemRefLayout
              trackingData={trackingData}
              progressPercent={progressPercent}
              currentStatus={currentStatus}
              timelineSteps={orderedStatuses}
              places={places}
            />
          )}
          {isOrderLayout && (
            <OrderDetailedLayout
              trackingData={trackingData}
              timelineSteps={orderedStatuses}
            />
          )}
          {isConsignmentLayout && (
            <ConsignmentLayout
              trackingData={trackingData}
              timelineSteps={orderedStatuses}
            />
          )}
        </Box>
      )}
    </Box>
  );
};

export default TrackingPage;
