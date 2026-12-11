import { Box, Paper, Typography, alpha } from "@mui/material";

export function StatCard({ icon, label, value, color }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 1,
        borderRadius: 4,
        border: "1px solid",
        borderColor: "divider",
        background: (theme) =>
          `linear-gradient(135deg, ${alpha(theme.palette[color]?.light || theme.palette.primary.light, 0.12)} 0%, ${alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.04)} 100%)`,
        display: "flex",
        alignItems: "center",
        gap: 2,
      }}
    >
      <Box
        sx={{
          width: 45,
          height: 45,
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: (theme) =>
            alpha(
              theme.palette[color]?.main || theme.palette.primary.main,
              0.15,
            ),
          color: `${color}.main`,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="h6">
          {value} {label}
        </Typography>
      </Box>
    </Paper>
  );
}
