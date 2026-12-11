import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import {
  Business as BusinessIcon,
  Send as SendIcon,
} from "@mui/icons-material";
import { useEffect, useState } from "react";
import { COMPANIES } from "../../utils/customers/KycCustomers.helpers";

export function CompanySelectorModal({ open, targets, onConfirm, onClose }) {
  const [selectedCompany, setSelectedCompany] = useState("");

  useEffect(() => {
    if (open) setSelectedCompany("");
  }, [open]);

  const chosen = COMPANIES.find((c) => c.value === selectedCompany);
  const isBulk = targets?.length > 1;

  const handleConfirm = () => {
    if (!selectedCompany) return;
    onConfirm(selectedCompany);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: chosen
                ? chosen.primary
                : (t) => (t.palette.mode === "dark" ? "#1d3b5f" : "#e2e8f0"),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background 0.2s",
            }}
          >
            <BusinessIcon sx={{ color: "#fff", fontSize: 20 }} />
          </Box>
          <Box>
            <Typography fontWeight={700} fontSize="1rem">
              Send KYC Email
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {isBulk
                ? `Sending to ${targets.length} customers`
                : `Sending to ${targets?.[0]?.name || "customer"}`}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2.5, pb: 1 }}>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Choose which company brand this KYC email should be sent under.
        </Typography>

        <FormControl fullWidth size="small">
          <InputLabel>Select Company</InputLabel>
          <Select
            value={selectedCompany}
            label="Select Company"
            onChange={(e) => setSelectedCompany(e.target.value)}
            sx={{ borderRadius: 2 }}
          >
            {COMPANIES.map((c) => (
              <MenuItem key={c.value} value={c.value}>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      bgcolor: c.primary,
                      flexShrink: 0,
                    }}
                  />
                  <Typography variant="body2">{c.label}</Typography>
                </Stack>
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {chosen && (
          <Box
            sx={{
              mt: 2,
              borderRadius: 2,
              overflow: "hidden",
              border: (t) => `1px solid ${t.palette.divider}`,
              display: "flex",
              height: 8,
            }}
          >
            <Box sx={{ flex: 1, bgcolor: chosen.primary }} />
            <Box sx={{ flex: 1, bgcolor: chosen.accent }} />
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5 }}>
        <Button
          onClick={onClose}
          color="inherit"
          sx={{ borderRadius: 2, textTransform: "none" }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!selectedCompany}
          onClick={handleConfirm}
          startIcon={<SendIcon />}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 600,
            bgcolor: chosen?.primary || undefined,
            "&:hover": {
              bgcolor: chosen?.primary || undefined,
              filter: "brightness(0.88)",
            },
          }}
        >
          Confirm & Queue
        </Button>
      </DialogActions>
    </Dialog>
  );
}
