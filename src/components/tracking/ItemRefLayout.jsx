import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DirectionsBoatFilledIcon from "@mui/icons-material/DirectionsBoatFilled";
import PhoneIcon from "@mui/icons-material/Phone";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import { ShipmentBlock } from "./TrackingPage.parts";
import {
  earliestEta,
  fmtDateTime,
  normalizeShipments,
  stepIndex,
} from "../../utils/tracking/TrackingPage.helpers";

export const ItemRefLayout = ({ trackingData, timelineSteps }) => {
  const receiver = trackingData.receivers?.[0] || {};
  const item = receiver.items?.[0] || {};

  const shipments = normalizeShipments(item, timelineSteps);
  const partial = shipments.length > 1;
  const etaValue = (partial ? earliestEta(shipments) : null) || receiver.eta;

  const pol = trackingData.place_of_loading;
  const pod = trackingData.place_of_delivery;

  const currentStatus = receiver.status || timelineSteps[0];

  let currentIndex = stepIndex(timelineSteps, currentStatus);

  if (currentIndex === -1) currentIndex = 0;

  const progressPercent = Math.round(
    ((currentIndex + 1) / timelineSteps.length) * 100,
  );

  const history = (receiver.status_history || [])
    .filter((h) => h.status)
    .map((h) => ({
      status: h.status,
      time: fmtDateTime(h.time),
      notes: h.notes?.trim() || "",
    }))
    .reverse();

  const hasIssue = history.some(
    (h) =>
      h.notes?.toLowerCase().includes("reverse") ||
      h.notes?.toLowerCase().includes("issue"),
  );

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto" }}>
      <Box sx={{ textAlign: "center", m: 5 }}>
        <Typography
          variant="h4"
          fontWeight={800}
          sx={{
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
            letterSpacing: "-0.5px",
            display: "block",
            mt: 3,
          }}
        >
          Track Shipment
        </Typography>

        <Typography variant="subtitle1" color="text.secondary">
          Last updated on: {new Date().toLocaleDateString("en-GB")}{" "}
        </Typography>
      </Box>

      <Paper
        elevation={4}
        sx={{
          p: { xs: 5, md: 6 },
          borderRadius: 3,
          backgroundColor: "#0d6c6a",
          mb: 5,
          boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
        }}
      >
        <Typography
          variant="h5"
          fontWeight={700}
          align="center"
          sx={{
            mb: 3,
            color: "#fff",
            letterSpacing: "1px",
          }}
        >
          {pol} → {pod}
        </Typography>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          justifyContent="center"
          flexWrap="nowrap"
          sx={{ mb: 5 }}
        >
          <Chip
            label={
              <Box sx={{ textAlign: "center", py: 1, color: "#fff" }}>
                <Typography
                  sx={{
                    fontSize: "0.75rem",
                    color: "text.primary",
                    fontWeight: "bold",
                  }}
                >
                  TRACKING ID
                </Typography>

                <Typography variant="body1" color="#000" fontWeight={600}>
                  {item.tracking_id || "—"}
                </Typography>
              </Box>
            }
            variant="filled"
            sx={{
              background: "background.paper",
              width: 310,
              height: "auto",
              py: 1.5,
            }}
          />

          <Chip
            label={
              <Box sx={{ textAlign: "center", py: 0.5 }}>
                <Typography
                  variant="caption"
                  sx={{ fontSize: "0.75rem", fontWeight: "bold" }}
                >
                  Booking Ref
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {trackingData.booking_ref || "—"}
                </Typography>
              </Box>
            }
            variant="outlined"
            sx={{
              width: 180,
              background: "background.paper",
              height: "auto",
              py: 1.5,
            }}
          />

          <Chip
            label={
              <Box sx={{ textAlign: "center", py: 0.5 }}>
                <Typography
                  variant="caption"
                  sx={{ fontSize: "0.75rem", fontWeight: "bold" }}
                >
                  QUANTITY
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {item.total_number?.toLocaleString() || 0} Packages
                </Typography>
              </Box>
            }
            variant="outlined"
            sx={{
              width: 180,
              background: "background.paper",
              height: "auto",
              py: 1.5,
            }}
          />

          <Chip
            label={
              <Box sx={{ textAlign: "center", py: 0.5 }}>
                <Typography
                  variant="caption"
                  sx={{ fontSize: "0.75rem", fontWeight: "bold" }}
                >
                  WEIGHT
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {item.weight || 0} KG
                </Typography>
              </Box>
            }
            variant="outlined"
            sx={{
              width: 180,
              background: "background.paper",
              height: "auto",
              py: 1.5,
            }}
          />

          <Chip
            label={
              <Box sx={{ textAlign: "center", py: 0.5 }}>
                <Typography
                  variant="caption"
                  sx={{ fontSize: "0.75rem", fontWeight: "bold" }}
                >
                  ETA
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {etaValue
                    ? new Date(etaValue).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "—"}
                </Typography>
              </Box>
            }
            variant="outlined"
            sx={{
              width: 180,
              background: "background.paper",
              height: "auto",
              py: 1.5,
            }}
          />
        </Stack>
        {partial ? (
          <Stack spacing={2} sx={{ my: 3 }}>
            {shipments.map((sh, n) => (
              <ShipmentBlock
                key={n}
                sh={sh}
                n={n}
                total={shipments.length}
                steps={timelineSteps}
              />
            ))}
          </Stack>
        ) : (
          <>
            <Box sx={{ position: "relative", my: 3 }}>
              <Box
                sx={{
                  position: "absolute",
                  top: "50%",
                  left: 0,
                  right: 0,
                  height: 8,
                  bgcolor: (t) =>
                    t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0",
                  borderRadius: 4,
                  transform: "translateY(-50%)",
                  marginBottom: 5,
                }}
              />
              <Box
                sx={{
                  position: "absolute",
                  top: "50%",
                  left: 0,
                  height: 8,
                  background:
                    "linear-gradient(90deg, #16a34a 0%, #f58220 100%)",
                  borderRadius: 4,
                  transform: "translateY(-50%)",
                  width: `${progressPercent}%`,
                  transition: "width 0.8s ease",
                  marginBottom: 5,
                }}
              />

              <Stack
                direction="row"
                justifyContent="space-between"
                sx={{
                  position: "relative",
                  zIndex: 1,
                  pt: 1,
                  mt: 2,
                }}
              >
                {timelineSteps.map((step, idx) => {
                  const isCompleted = idx < currentIndex;
                  const isCurrent = idx === currentIndex;

                  return (
                    <Box key={step} sx={{ textAlign: "center", flex: 1 }}>
                      {isCurrent ? (
                        <Box sx={{ position: "relative" }}>
                          <RadioButtonCheckedIcon
                            sx={{ color: "#f58220", fontSize: 30, mb: 1 }}
                          />
                          <Box
                            sx={{
                              position: "absolute",
                              top: -2,
                              left: "50%",
                              transform: "translateX(-50%)",
                              width: 38,
                              height: 38,
                              borderRadius: "50%",
                              bgcolor: "background.paper",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              border: "3px solid #f58220",
                              zIndex: 3,

                              boxShadow: "0 4px 14px rgba(245, 130, 32, 0.35)",

                              "&::before": {
                                content: '""',
                                position: "absolute",
                                inset: -3,
                                borderRadius: "50%",
                                border: "2px solid #f58220",
                                animation: "shipPulse 2s ease-out infinite",
                              },

                              "@keyframes shipPulse": {
                                "0%": {
                                  transform: "scale(1)",
                                  opacity: 0.7,
                                },
                                "70%": {
                                  transform: "scale(1.55)",
                                  opacity: 0,
                                },
                                "100%": {
                                  transform: "scale(1.55)",
                                  opacity: 0,
                                },
                              },

                              "@keyframes shipFloat": {
                                "0%, 100%": {
                                  transform: "translateY(0)",
                                },
                                "50%": {
                                  transform: "translateY(-3px)",
                                },
                              },
                            }}
                          >
                            <DirectionsBoatFilledIcon
                              sx={{
                                fontSize: 23,
                                color: (t) =>
                                  t.palette.mode === "dark"
                                    ? "#8eebe9"
                                    : "#0d6c6a",
                                animation:
                                  "shipFloat 2.2s ease-in-out infinite",
                              }}
                            />
                          </Box>
                        </Box>
                      ) : isCompleted ? (
                        <CheckCircleIcon
                          sx={{
                            color: (t) =>
                              t.palette.mode === "dark" ? "#8eebb1" : "#16a34a",
                            fontSize: 30,
                            mb: 1,
                          }}
                        />
                      ) : (
                        <RadioButtonUncheckedIcon
                          sx={{ color: "text.disabled", fontSize: 30, mb: 1 }}
                        />
                      )}

                      <Typography
                        variant="body2"
                        fontWeight={isCurrent ? 800 : isCompleted ? 600 : 400}
                        color={
                          isCurrent
                            ? "#FF8A00"
                            : isCompleted
                              ? "#FFFFFF"
                              : "rgba(255,255,255,0.65)"
                        }
                        sx={{ fontSize: "14px", mt: 5 }}
                      >
                        {step}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>
            </Box>

            <Typography
              variant="h6"
              fontWeight={600}
              color="#fff"
              textAlign={"center"}
              sx={{ mt: 3, mb: 2 }}
            >
              {currentStatus === "Shipment Delivered"
                ? "Shipment Delivered Successfully!"
                : `Your order is being prepared for ${currentStatus.toLowerCase()}.`}
            </Typography>
          </>
        )}

        {hasIssue && (
          <Paper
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
              textAlign: "center",
            }}
          >
            <Typography variant="body1" color="amber.800" fontWeight={500}>
              Due to an issue, we had to reverse the status. We apologize for
              any inconvenience.
            </Typography>
          </Paper>
        )}
      </Paper>

      {!partial && history.length > 0 && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 4,
            position: "relative",
            overflow: "hidden",
            bgcolor: "background.paper",
            border: (t) => `1px solid ${t.palette.divider}`,
            boxShadow: "0 10px 35px rgba(0,0,0,0.06)",

            "@keyframes historyPulse": {
              "0%": {
                transform: "scale(1)",
                opacity: 0.65,
              },
              "70%": {
                transform: "scale(1.8)",
                opacity: 0,
              },
              "100%": {
                transform: "scale(1.8)",
                opacity: 0,
              },
            },

            "@keyframes historyFloat": {
              "0%, 100%": {
                transform: "translateY(0)",
              },
              "50%": {
                transform: "translateY(-2px)",
              },
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 4,
            }}
          >
            <Box>
              <Typography
                variant="h5"
                fontWeight={800}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                }}
              >
                Shipment Status History
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Follow your shipment's journey
              </Typography>
            </Box>

            <Chip
              label="Live Tracking"
              size="small"
              sx={{
                bgcolor: "rgba(22,163,74,0.10)",
                color: (t) =>
                  t.palette.mode === "dark" ? "#8eebb1" : "#16a34a",
                fontWeight: 700,
                border: "1px solid rgba(22,163,74,0.25)",
              }}
            />
          </Box>

          <Box sx={{ position: "relative" }}>
            <Box
              sx={{
                position: "absolute",
                left: 17,
                top: 20,
                bottom: 20,
                width: 3,
                bgcolor: (t) =>
                  t.palette.mode === "dark" ? "#1d3b5f" : "#e2e8f0",
                borderRadius: 10,
              }}
            />

            {history.map((entry, idx) => {
              const isCurrent = idx === history.length - 1;
              const isLast = idx === history.length - 1;

              return (
                <Box
                  key={idx}
                  sx={{
                    position: "relative",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 3,
                    pb: isLast ? 0 : 4,
                  }}
                >
                  <Box
                    sx={{
                      position: "relative",
                      width: 36,
                      height: 36,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 2,
                    }}
                  >
                    {isCurrent ? (
                      <Box
                        sx={{
                          position: "relative",
                          width: 35,
                          height: 35,
                          borderRadius: "50%",
                          bgcolor: "background.paper",
                          border: "3px solid #f58220",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 4px 14px rgba(245,130,32,0.30)",

                          "&::before": {
                            content: '""',
                            position: "absolute",
                            inset: -4,
                            borderRadius: "50%",
                            border: "2px solid #f58220",
                            animation: "historyPulse 2s ease-out infinite",
                          },
                        }}
                      >
                        <DirectionsBoatFilledIcon
                          sx={{
                            fontSize: 20,
                            color: (t) =>
                              t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                            animation: "historyFloat 2.2s ease-in-out infinite",
                          }}
                        />
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          width: 30,
                          height: 30,
                          borderRadius: "50%",
                          bgcolor: "#16a34a",
                          border: (t) =>
                            `4px solid ${t.palette.background.paper}`,
                          boxShadow: "0 0 0 2px rgba(22,163,74,0.20)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <CheckCircleIcon
                          sx={{
                            fontSize: 14,
                            color: "#fff",
                          }}
                        />
                      </Box>
                    )}
                  </Box>

                  <Box
                    sx={{
                      flex: 1,
                      p: 2,
                      mt: 0,
                      borderRadius: 3,

                      bgcolor: isCurrent
                        ? "rgba(245,130,32,0.06)"
                        : "transparent",

                      border: isCurrent
                        ? "1px solid rgba(245,130,32,0.20)"
                        : "1px solid transparent",

                      transition: "all 0.25s ease",

                      "&:hover": {
                        bgcolor: isCurrent
                          ? "rgba(245,130,32,0.09)"
                          : (t) =>
                              t.palette.mode === "dark" ? "#243044" : "#f8fafc",
                        transform: "translateX(4px)",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: {
                          xs: "flex-start",
                          sm: "center",
                        },
                        justifyContent: "space-between",
                        flexDirection: {
                          xs: "column",
                          sm: "row",
                        },
                        gap: 1,
                      }}
                    >
                      <Box>
                        <Typography
                          variant="subtitle1"
                          fontWeight={700}
                          sx={{
                            color: isCurrent ? "#f58220" : "text.primary",
                          }}
                        >
                          {entry.status}
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mt: 0.4 }}
                        >
                          {entry.time}
                        </Typography>
                      </Box>

                      {isCurrent && (
                        <Chip
                          label="Current"
                          size="small"
                          sx={{
                            bgcolor: "#f58220",
                            color: "#fff",
                            fontWeight: 700,
                            fontSize: "0.7rem",
                          }}
                        />
                      )}
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>

          {receiver.eta && (
            <Box
              sx={{
                mt: 5,
                p: 2.5,
                borderRadius: 3,
                bgcolor: "rgba(13,108,106,0.06)",
                border: "1px solid rgba(13,108,106,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Expected Arrival
              </Typography>

              <Typography
                variant="body1"
                fontWeight={700}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                }}
              >
                {new Date(receiver.eta).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </Typography>
            </Box>
          )}
        </Paper>
      )}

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
          Need to Schedule Pickup or Delivery?
        </Typography>
        <Typography
          variant="body1"
          sx={{ mb: 4, opacity: 0.9, maxWidth: 600, mx: "auto" }}
        >
          Contact our team for assistance with scheduling, updates, or any
          questions.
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
