import { Box, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

export const FinStatCard = ({ icon, value, label, sub, color }) => (
  <Box
    sx={{
      bgcolor: alpha(color, 0.1),
      borderRadius: 2.5,
      px: 1.75,
      py: 1.5,
    }}
  >
    <Box sx={{ color, display: "flex", mb: 0.5, "& svg": { fontSize: 18 } }}>
      {icon}
    </Box>
    <Typography sx={{ color, fontWeight: 700, fontSize: 20, lineHeight: 1.2 }}>
      {value}
    </Typography>
    <Typography
      sx={{ fontWeight: 600, fontSize: 13, color: "text.primary", mt: 0.25 }}
    >
      {label}
    </Typography>
    <Typography sx={{ color, fontWeight: 600, fontSize: 12 }}>{sub}</Typography>
  </Box>
);
