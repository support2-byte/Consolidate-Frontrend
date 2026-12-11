import {
  Box,
  Button,
  Chip,
  Collapse,
  IconButton,
  Paper,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import { useState } from "react";
import {
  earliestEta,
  fmtDate,
  fmtDateTime,
  normalizeShipments,
} from "../../utils/tracking/TrackingPage.helpers";

const StepBar = ({ steps, idx, delivered }) => (
  <Box
    sx={{
      display: "grid",
      gridAutoFlow: "column",
      gridAutoColumns: "1fr",
      gap: 0.5,
      my: 1.5,
    }}
  >
    {steps.map((s, k) => (
      <Box
        key={s}
        title={s}
        sx={{
          height: 8,
          borderRadius: 4,
          bgcolor:
            k < idx || (delivered && k === idx)
              ? "#16a34a"
              : k === idx
                ? "#f58220"
                : (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0"),
        }}
      />
    ))}
  </Box>
);

export const ShipmentBlock = ({ sh, n, total, steps }) => {
  const [open, setOpen] = useState(false);
  const next = sh.delivered ? null : steps[sh.idx + 1];

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 2,
        bgcolor: "background.paper",
        textAlign: "left",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={1}
      >
        <Box>
          <Typography fontWeight={700} sx={{ color: "text.primary" }}>
            Shipment {n + 1} of {total}
            {sh.container && (
              <Typography
                component="span"
                fontWeight={600}
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                }}
              >
                {" "}
                · {sh.container}
              </Typography>
            )}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {sh.qty.toLocaleString()} pkgs
            {sh.weight > 0 && ` · ${sh.weight.toLocaleString()} kg`}
            {!sh.delivered && sh.eta && ` · ETA ${fmtDate(sh.eta)}`}
          </Typography>
        </Box>
        <Chip
          size="small"
          label={sh.status}
          sx={{
            bgcolor: sh.delivered ? "#16a34a" : "#f58220",
            color: "#fff",
            fontWeight: 600,
          }}
        />
      </Stack>

      <StepBar steps={steps} idx={sh.idx} delivered={sh.delivered} />

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        spacing={0.5}
      >
        <Typography variant="body2" color="text.secondary">
          <strong>
            Step {sh.idx + 1} of {steps.length}
          </strong>{" "}
          · {sh.status}
        </Typography>
        {next && (
          <Typography variant="body2" color="text.secondary">
            Next: {next}
          </Typography>
        )}
      </Stack>

      {sh.history.length > 0 && (
        <>
          <Button
            size="small"
            onClick={() => setOpen((o) => !o)}
            sx={{ mt: 1, color: "#f58220", fontWeight: 700, p: 0 }}
            endIcon={open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          >
            {open ? "Hide" : "Show"} updates ({sh.history.length})
          </Button>
          <Collapse in={open} unmountOnExit>
            <Box sx={{ mt: 1 }}>
              {sh.history.map((h, i) => (
                <Box key={i} sx={{ display: "flex", gap: 2, mb: 1 }}>
                  <Box
                    sx={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      mt: 0.7,
                      flexShrink: 0,
                      bgcolor:
                        i === sh.history.length - 1 ? "#f58220" : "#16a34a",
                    }}
                  />
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      {h.status}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {fmtDateTime(h.time)}
                      {h.eta && ` • ETA ${fmtDate(h.eta)}`}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Collapse>
        </>
      )}
    </Paper>
  );
};

export const ReceiverProgress = ({ steps, currentIndex }) => (
  <Box sx={{ overflowX: "auto", py: 2 }}>
    <Stack direction="row" sx={{ minWidth: steps.length * 110 }}>
      {steps.map((step, idx) => {
        const done = idx < currentIndex;
        const current = idx === currentIndex;
        return (
          <Box
            key={step}
            sx={{ flex: 1, textAlign: "center", position: "relative" }}
          >
            {idx > 0 && (
              <Box
                sx={{
                  position: "absolute",
                  top: 14,
                  left: "-50%",
                  width: "100%",
                  height: 4,
                  bgcolor:
                    idx <= currentIndex
                      ? "#16a34a"
                      : (t) =>
                          t.palette.mode === "dark" ? "#2f3b52" : "#e0e0e0",
                  zIndex: 0,
                }}
              />
            )}
            <Box
              sx={{
                position: "relative",
                zIndex: 1,
                bgcolor: "background.paper",
                display: "inline-flex",
                borderRadius: "50%",
              }}
            >
              {done ? (
                <CheckCircleIcon
                  sx={{
                    color: (t) =>
                      t.palette.mode === "dark" ? "#8eebb1" : "#16a34a",
                    fontSize: 30,
                  }}
                />
              ) : current ? (
                <RadioButtonCheckedIcon
                  sx={{ color: "#f58220", fontSize: 30 }}
                />
              ) : (
                <RadioButtonUncheckedIcon
                  sx={{ color: "text.disabled", fontSize: 30 }}
                />
              )}
            </Box>
            <Typography
              variant="caption"
              display="block"
              sx={{
                mt: 0.5,
                px: 0.5,
                fontWeight: current ? 700 : 400,
                color: current
                  ? "#f58220"
                  : done
                    ? (t) => (t.palette.mode === "dark" ? "#8eebb1" : "#16a34a")
                    : "text.secondary",
              }}
            >
              {step}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  </Box>
);

export const ItemRow = ({ item, steps = [] }) => {
  const [open, setOpen] = useState(false);
  const shipments = normalizeShipments(item, steps);
  const partial = shipments.length > 1;
  const etaValue = (partial ? earliestEta(shipments) : null) || item.eta;
  const containers = (item.containerDetails || []).filter(
    (c) =>
      c.container?.container_number &&
      c.container.container_number !== "Unknown",
  );
  const history = [...(item.status_history || [])].reverse();

  return (
    <>
      <TableRow hover>
        <TableCell sx={{ width: 40 }}>
          <IconButton size="small" onClick={() => setOpen((o) => !o)}>
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell>{item.trackingId || "—"}</TableCell>
        <TableCell>
          {item.category}
          {item.subcategory && ` • ${item.subcategory}`}
          {item.type && ` (${item.type})`}
        </TableCell>
        <TableCell align="right">
          {Number(item.totalNumber || 0).toLocaleString()}
        </TableCell>
        <TableCell align="right">
          {Number(item.weight || 0).toLocaleString()} kg
        </TableCell>
        <TableCell>
          <Chip
            label={item.status || "Created"}
            size="small"
            sx={{ bgcolor: "#f58220", color: "#fff", fontWeight: 600 }}
          />
        </TableCell>
        <TableCell>{fmtDate(etaValue)}</TableCell>
        <TableCell>
          {containers.length ? (
            containers.map((c, i) => (
              <Typography key={i} variant="body2">
                {c.container.container_number}
                <Typography
                  component="span"
                  variant="caption"
                  color="text.secondary"
                >
                  {" "}
                  • {Number(c.assign_total_box || 0).toLocaleString()} pkgs
                </Typography>
              </Typography>
            ))
          ) : (
            <Typography variant="body2" color="text.secondary">
              Not Assigned
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {(item.consignments || []).length
            ? item.consignments.map((c, i) => (
                <Typography key={i} variant="body2">
                  {c.number}
                  <Typography
                    component="span"
                    variant="caption"
                    color="text.secondary"
                  >
                    {" "}
                    • {c.status || "—"}
                  </Typography>
                </Typography>
              ))
            : "—"}
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell colSpan={9} sx={{ py: 0, border: open ? undefined : 0 }}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2, pl: 6 }}>
              {partial ? (
                <Stack spacing={1.5}>
                  {shipments.map((sh, n) => (
                    <ShipmentBlock
                      key={n}
                      sh={sh}
                      n={n}
                      total={shipments.length}
                      steps={steps}
                    />
                  ))}
                </Stack>
              ) : (
                <>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    Tracking history
                  </Typography>
                  {history.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      No tracking updates yet.
                    </Typography>
                  ) : (
                    history.map((h, i) => (
                      <Box key={i} sx={{ display: "flex", gap: 2, mb: 1 }}>
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: "50%",
                            mt: 0.7,
                            bgcolor:
                              i === history.length - 1 ? "#f58220" : "#16a34a",
                            flexShrink: 0,
                          }}
                        />
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {h.status}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {fmtDateTime(h.time)}
                            {h.container_number && ` • ${h.container_number}`}
                            {h.consignment_number &&
                              ` • ${h.consignment_number}`}
                            {h.eta && ` • ETA ${fmtDate(h.eta)}`}
                          </Typography>
                        </Box>
                      </Box>
                    ))
                  )}
                </>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
};

export const ConsignmentItemRow = ({ item, steps }) => {
  const [open, setOpen] = useState(false);
  const shipments = normalizeShipments(item, steps);
  const allDelivered =
    shipments.length > 0 && shipments.every((s) => s.delivered);
  const leastAdvanced = shipments.reduce(
    (min, s) => (!min || s.idx < min.idx ? s : min),
    null,
  );
  const etaValue = earliestEta(shipments);

  return (
    <>
      <TableRow hover>
        <TableCell sx={{ width: 40 }}>
          <IconButton size="small" onClick={() => setOpen((o) => !o)}>
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell>{item.trackingId || item.itemRef || "—"}</TableCell>
        <TableCell>
          {item.category}
          {item.subcategory && ` • ${item.subcategory}`}
          {item.type && ` (${item.type})`}
        </TableCell>
        <TableCell align="right">
          {Number(item.assignedHere || 0).toLocaleString()}
        </TableCell>
        <TableCell align="right">
          {Number(item.totalNumber || 0).toLocaleString()}
        </TableCell>
        <TableCell align="right">
          {Number(item.remainingItems || 0).toLocaleString()}
        </TableCell>
        <TableCell align="right">
          {Number(item.assignedWeightHere || 0).toLocaleString()} kg
        </TableCell>
        <TableCell>
          <Chip
            size="small"
            label={
              allDelivered ? "Delivered" : leastAdvanced?.status || "Created"
            }
            sx={{
              bgcolor: allDelivered ? "#16a34a" : "#f58220",
              color: "#fff",
              fontWeight: 600,
            }}
          />
        </TableCell>
        <TableCell>{fmtDate(etaValue)}</TableCell>
        <TableCell>
          {shipments.map((s, i) => (
            <Typography key={i} variant="body2">
              {s.container || "Not Assigned"}
              <Typography
                component="span"
                variant="caption"
                color="text.secondary"
              >
                {" "}
                • {s.qty.toLocaleString()} pkgs
              </Typography>
            </Typography>
          ))}
        </TableCell>
      </TableRow>

      <TableRow>
        <TableCell colSpan={10} sx={{ py: 0, border: open ? undefined : 0 }}>
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2, pl: 6 }}>
              <Stack spacing={1.5}>
                {shipments.map((sh, n) => (
                  <ShipmentBlock
                    key={n}
                    sh={sh}
                    n={n}
                    total={shipments.length}
                    steps={steps}
                  />
                ))}
              </Stack>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
};
