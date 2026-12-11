import {
  Box,
  Card,
  Chip,
  LinearProgress,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import Tooltip from "@mui/material/Tooltip";
import { styled } from "@mui/material/styles";
import {
  etaLabelFor,
  fmtEtaDMY,
  getStatusColors,
  statusPulse,
} from "../../utils/orders/Orders.helpers";

export const StyledTooltip = styled(Tooltip)(({ theme }) => ({
  [`& .MuiTooltip-tooltip`]: {
    borderRadius: theme.shape.borderRadius,
    fontSize: theme.typography.body2.fontSize,
    width: 600,
  },
  [`& .MuiTooltip-arrow`]: {},
}));

export const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "&:nth-of-type(odd)": { backgroundColor: theme.palette.action.hover },
  "&:last-child td, &:last-child th": { border: 0 },
  "&:hover": { backgroundColor: theme.palette.action.selected },
}));

export const StyledTableCell = styled(TableCell)(({ theme }) => ({
  borderBottom: `1px solid ${theme.palette.divider}`,
  fontSize: "12px",
  padding: theme.spacing(1.5, 2),
}));

export const StyledTableHeadCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  fontWeight: "bold",
  fontSize: "0.875rem",
  padding: theme.spacing(1.5, 2),
  borderBottom: `2px solid ${theme.palette.primary.dark}`,
}));

const ProgressBar = ({ value, color = "#0d6c6a", height = 8 }) => (
  <LinearProgress
    variant="determinate"
    value={value}
    sx={{
      height,
      borderRadius: height / 2,
      bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e3ecea"),
      "& .MuiLinearProgress-bar": {
        borderRadius: height / 2,
        bgcolor: color,
      },
    }}
  />
);

const CollectionHover = ({ progress }) => (
  <Card
    variant="outlined"
    sx={{
      p: 2,
      borderRadius: 2,
      borderColor: "divider",
      bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
      width: 420,
      boxShadow: 6,
      color: "text.primary",
    }}
  >
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      sx={{ pb: 1, mb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}
    >
      <Typography
        variant="subtitle2"
        sx={{ fontWeight: "bold", color: "#f58220" }}
      >
        Collection Progress
      </Typography>
      <Chip
        label="Partially collected"
        size="small"
        sx={{
          height: 20,
          fontSize: "0.65rem",
          fontWeight: 700,
          bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff4e8"),
          color: (t) => (t.palette.mode === "dark" ? "#ebba8e" : "#d96f10"),
        }}
      />
    </Stack>

    <Box
      sx={{
        p: 1.5,
        borderRadius: 1.5,
        bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#eef6f5"),
        mb: 1.5,
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="baseline"
      >
        <Typography
          variant="body2"
          fontWeight={800}
          sx={{
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
          }}
        >
          {progress.collected.toLocaleString()} collected
        </Typography>
        <Typography
          variant="body2"
          fontWeight={800}
          sx={{
            color: (t) => (t.palette.mode === "dark" ? "#ebba8e" : "#d96f10"),
          }}
        >
          {progress.left.toLocaleString()} left
        </Typography>
      </Stack>
      <Box sx={{ my: 0.75 }}>
        <ProgressBar value={progress.pct} height={10} />
      </Box>
      <Typography variant="caption" color="text.secondary">
        {progress.pct}% of {progress.total.toLocaleString()} packages collected
      </Typography>
    </Box>

    <Typography
      variant="caption"
      sx={{
        fontWeight: 800,
        letterSpacing: 0.6,
        textTransform: "uppercase",
        color: "text.secondary",
      }}
    >
      By item
    </Typography>
    <Stack spacing={1} sx={{ mt: 0.75, maxHeight: 280, overflow: "auto" }}>
      {progress.rows.map((it, i) => {
        const pct =
          it.total > 0 ? Math.round((it.delivered / it.total) * 100) : 0;
        const c = getStatusColors(it.status);
        const done = it.left === 0;
        return (
          <Box
            key={it.key ?? i}
            sx={{
              p: 1.25,
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  noWrap
                  display="block"
                >
                  {it.receiver}
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {it.category}
                  {it.subcategory ? ` - ${it.subcategory}` : ""}
                </Typography>
              </Box>
              <Box sx={{ textAlign: "right" }}>
                <Chip
                  label={it.status || "N/A"}
                  size="small"
                  sx={{
                    height: 18,
                    fontSize: "0.6rem",
                    bgcolor: c.bg,
                    color: c.text,
                  }}
                />
                {it.dates.map((dt) => (
                  <Typography
                    key={dt}
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    display="block"
                    sx={{ lineHeight: 1.4, mt: 0.25 }}
                  >
                    {fmtEtaDMY(dt)}
                  </Typography>
                ))}
              </Box>
            </Stack>
            <Box sx={{ my: 0.75 }}>
              <ProgressBar
                value={pct}
                height={6}
                color={done ? "#16a34a" : "#0d6c6a"}
              />
            </Box>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" fontWeight={700}>
                {it.delivered.toLocaleString()} / {it.total.toLocaleString()}{" "}
                collected
              </Typography>
              <Typography
                variant="caption"
                fontWeight={700}
                sx={{
                  color: done
                    ? (t) => (t.palette.mode === "dark" ? "#8eebb1" : "#16a34a")
                    : (t) =>
                        t.palette.mode === "dark" ? "#ebba8e" : "#d96f10",
                }}
              >
                {done ? "Fully collected" : `${it.left.toLocaleString()} left`}
              </Typography>
            </Stack>
            {(it.containers > 1 || it.notShipped > 0) && (
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                sx={{ mt: 0.25 }}
              >
                {it.containers > 1
                  ? `Split across ${it.containers} containers`
                  : ""}
                {it.containers > 1 && it.notShipped > 0 ? " · " : ""}
                {it.notShipped > 0
                  ? `${it.notShipped.toLocaleString()} not yet shipped`
                  : ""}
              </Typography>
            )}
          </Box>
        );
      })}
    </Stack>
  </Card>
);

export const PartialPulse = ({ status, children }) => {
  const colors = getStatusColors(status);
  const ring =
    typeof colors.text === "function"
      ? colors.text({ palette: { mode: "light" } })
      : colors.text;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        borderRadius: "16px",
        ml: 2,
        cursor: "help",
        "--pulse-a": `${ring}aa`,
        "--pulse-b": `${ring}00`,
        animation: `${statusPulse} 1.6s ease-out infinite`,
        "& > .MuiChip-root": { marginLeft: 0 },
      }}
    >
      {children}
    </Box>
  );
};

const ItemsStatusHover = ({ items }) => (
  <Card
    variant="outlined"
    sx={{
      p: 2,
      borderRadius: 2,
      borderColor: "divider",
      bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
      width: 420,
      boxShadow: 6,
      color: "text.primary",
    }}
  >
    <Typography
      variant="subtitle2"
      sx={{
        fontWeight: "bold",
        color: "#f58220",
        pb: 1,
        mb: 1.5,
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      Items ({items.length})
    </Typography>
    <Stack spacing={1} sx={{ maxHeight: 260, overflow: "auto" }}>
      {items.map((it, i) => {
        const lines = it.containerLines.length
          ? it.containerLines
          : [
              {
                key: "x",
                no: null,
                status: it.shippingDetailStatus,
                eta: it.eta,
              },
            ];
        return (
          <Box
            key={it.key ?? i}
            sx={{
              p: 1.25,
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              display="block"
            >
              {it.receiver}
            </Typography>
            <Typography variant="body2" fontWeight="bold" sx={{ mb: 0.5 }}>
              {it.category}
              {it.subcategory ? ` - ${it.subcategory}` : ""}
            </Typography>
            {lines.map((ln) => {
              const c = getStatusColors(ln.status);
              return (
                <Stack
                  key={ln.key}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  spacing={1}
                  sx={{ mt: 0.25 }}
                >
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    <Chip
                      label={ln.status || "N/A"}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: "0.6rem",
                        bgcolor: c.bg,
                        color: c.text,
                      }}
                    />
                    {ln.no && (
                      <Typography variant="caption" color="text.secondary">
                        {ln.no}
                      </Typography>
                    )}
                  </Stack>
                  {ln.eta && fmtEtaDMY(ln.eta) && (
                    <Typography variant="caption" fontWeight={700}>
                      {etaLabelFor(ln.status)}: {fmtEtaDMY(ln.eta)}
                    </Typography>
                  )}
                </Stack>
              );
            })}
          </Box>
        );
      })}
    </Stack>
  </Card>
);

export const StatusHover = ({ items, progress, children }) => (
  <Tooltip
    placement="left"
    title={
      <Stack spacing={1}>
        <ItemsStatusHover items={items} />
        {progress && <CollectionHover progress={progress} />}
      </Stack>
    }
    slotProps={{
      tooltip: {
        sx: {
          bgcolor: "transparent",
          p: 0,
          maxWidth: "none",
          boxShadow: "none",
        },
      },
    }}
  >
    <Box component="span" sx={{ display: "inline-block", cursor: "help" }}>
      {children}
    </Box>
  </Tooltip>
);

export const StatusChip = ({ status, height, size, eta }) => {
  const colors = getStatusColors(status);
  return (
    <Chip
      label={
        eta ? (
          <Box
            sx={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}
          >
            <span>{status}</span>
            <span
              style={{ fontSize: "0.6rem", fontWeight: 600, opacity: 0.85 }}
            >
              {eta}
            </span>
          </Box>
        ) : (
          status
        )
      }
      size={size}
      sx={{
        height: eta ? "auto" : height,
        py: eta ? 0.5 : 0,
        fontSize: "0.65rem",
        marginLeft: 2,
        backgroundColor: colors.bg,
        color: colors.text,
        "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
      }}
    />
  );
};
