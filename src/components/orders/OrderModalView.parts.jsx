import { Avatar, Box, Chip, Grid, Grow, Typography } from "@mui/material";
import { T, copyText, overdueDays } from "../../utils/orders/OrderModalView.helpers";

export const SectionHeader = ({ icon, title, count, action, mb = 2.5 }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb }}>
    <Avatar sx={{ bgcolor: T.tealLight, width: 36, height: 36 }}>{icon}</Avatar>
    <Typography variant="h6" fontWeight={700} color="var(--rg-tealText)">
      {title}
    </Typography>
    {count != null && (
      <Chip
        label={count}
        size="small"
        sx={{ bgcolor: T.tealMid, color: T.tealDark, fontWeight: 700 }}
      />
    )}
    {action && <Box sx={{ ml: "auto" }}>{action}</Box>}
  </Box>
);

export const FieldCard = ({
  label,
  value,
  accent = false,
  copyable = false,
}) => {
  const canCopy = copyable && value && value !== "N/A";
  return (
    <Box
      onClick={canCopy ? () => copyText(value) : undefined}
      title={canCopy ? "Click to copy" : undefined}
      sx={{
        p: 1.75,
        borderRadius: 2,
        border: `1px solid ${accent ? T.orange + "55" : T.grey200}`,
        bgcolor: accent ? T.orangeLight : T.grey50,
        height: "100%",
        cursor: canCopy ? "pointer" : "default",
        transition: "box-shadow 0.2s",
        "&:hover": { boxShadow: "0 3px 10px rgba(0,0,0,0.07)" },
      }}
    >
      <Typography
        variant="caption"
        sx={{
          color: T.grey600,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: 0.5,
          display: "block",
          mb: 0.4,
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        fontWeight={600}
        color={value && value !== "N/A" ? T.text : T.grey600}
      >
        {value || "N/A"}
      </Typography>
    </Box>
  );
};

export const FieldGrid = ({ data, cols = 3, copyKeys = [] }) => (
  <Grid container spacing={1.5}>
    {Object.entries(data).map(([key, val]) => (
      <Grid sx={{ width: { xs: "100%", sm: "auto" } }} item xs={12} sm={6} md={12 / cols} key={key}>
        <FieldCard label={key} value={val} copyable={copyKeys.includes(key)} />
      </Grid>
    ))}
  </Grid>
);

export function TabPanel({ children, value, index }) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && (
        <Grow in timeout={400}>
          <Box sx={{ pt: 2.5 }}>{children}</Box>
        </Grow>
      )}
    </div>
  );
}

export const overdueNote = (d, kind, rfd) => {
  const n = kind === "Invoice" ? overdueDays(d, rfd) : null;
  if (!n) return null;
  return (
    <Typography
      variant="caption"
      display="block"
      sx={{ color: "error.main", fontWeight: 600, mt: 0.25 }}
    >
      Overdue by {n} {n === 1 ? "day" : "days"} · late charges may apply
    </Typography>
  );
};
