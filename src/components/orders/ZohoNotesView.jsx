import { Box, Typography } from "@mui/material";

const ZohoNotesView = ({ notes, loading }) => {
  if (!loading && !notes) return null;
  return (
    <Box
      sx={{
        border: "1px dashed",
        borderColor: "divider",
        borderRadius: 1,
        px: 2,
        py: 1.5,
        bgcolor: (t) => (t.palette.mode === "dark" ? "#243044" : "#fafafa"),
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 600, letterSpacing: 0.5, display: "block", mb: 0.5 }}
      >
        Zoho Remarks (read only)
      </Typography>
      {loading ? (
        <Typography variant="body2" color="text.secondary">
          Fetching from Zoho...
        </Typography>
      ) : (
        <Typography
          variant="body2"
          sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
        >
          {notes}
        </Typography>
      )}
    </Box>
  );
};

export default ZohoNotesView;
