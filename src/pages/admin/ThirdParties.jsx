import { useState, useContext, useMemo } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Paper,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormControl,
  FormLabel,
  Alert,
  CircularProgress,
  Chip,
  Tooltip,
  InputAdornment,
  MenuItem,
} from "@mui/material";
import { api } from "../../libs/client";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import IconButton from "@mui/material/IconButton";
import SearchIcon from "@mui/icons-material/Search";
import { AppContext } from "../../context/AppContext";
import { toast } from "react-toastify";

const ThirdParties = () => {
  const {
    thirdParties,
    thirdPartiesLoading,
    fetchThirdParties,
    setThirdParties,
  } = useContext(AppContext);

  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedParty, setSelectedParty] = useState(null);
  const [formData, setFormData] = useState({
    company_name: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    address: "",
    type: "",
  });

  const [dialogLoading, setDialogLoading] = useState(false);
  const [error] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");

  const isActive = (p) => p.is_active !== false;

  const filteredParties = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (thirdParties || []).filter((p) => {
      const matchesType = typeFilter === "all" || p.type === typeFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? isActive(p) : !isActive(p));
      const matchesSearch =
        !q ||
        [
          p.company_name,
          p.contact_name,
          p.contact_email,
          p.contact_phone,
          p.address,
        ].some((v) => (v || "").toLowerCase().includes(q));
      return matchesType && matchesStatus && matchesSearch;
    });
  }, [thirdParties, searchTerm, typeFilter, statusFilter]);

  const validateForm = () => {
    if (!formData.company_name.trim()) {
      toast.warning("Company name is required.");
      return false;
    }
    if (!formData.contact_name.trim()) {
      toast.warning("Contact name is required.");
      return false;
    }
    if (!formData.address.trim()) {
      toast.warning("Address is required.");
      return false;
    }
    if (!formData.type) {
      toast.warning("Type is required.");
      return false;
    }
    return true;
  };

  const handleOpenDialog = (party = null) => {
    setEditMode(!!party);
    setSelectedParty(party);
    if (party) {
      setFormData({
        company_name: party.company_name || "",
        contact_name: party.contact_name || "",
        contact_email: party.contact_email || "",
        contact_phone: party.contact_phone || "",
        address: party.address || "",
        type: party.type || "",
      });
    } else {
      setFormData({
        company_name: "",
        contact_name: "",
        contact_email: "",
        contact_phone: "",
        address: "",
        type: "",
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedParty(null);
    setFormData({
      company_name: "",
      contact_name: "",
      contact_email: "",
      contact_phone: "",
      address: "",
      type: "",
    });
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      setDialogLoading(true);
      let response;
      if (editMode) {
        response = await api.put(`api/options/thirdParty/${selectedParty.id}`, {
          company_name: formData.company_name,
          contact_name: formData.contact_name,
          contact_email: formData.contact_email,
          contact_phone: formData.contact_phone,
          address: formData.address,
          type: formData.type,
        });
      } else {
        response = await api.post("api/options/thirdParty", {
          company_name: formData.company_name,
          contact_name: formData.contact_name,
          contact_email: formData.contact_email,
          contact_phone: formData.contact_phone,
          address: formData.address,
          type: formData.type,
        });
      }
      if (response.status >= 400) {
        const errorData = response.data;
        throw new Error(errorData.error || "Failed to save third party");
      }

      await fetchThirdParties({ silent: true });
      handleCloseDialog();
      toast.success(
        editMode
          ? "Third party updated successfully!"
          : "Third party added successfully!",
      );
    } catch (err) {
      console.error("Error saving third party:", err);
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to save third party.",
      );
    } finally {
      setDialogLoading(false);
    }
  };

  const handleToggleActive = async (party) => {
    const activate = !isActive(party);
    if (
      !window.confirm(
        activate
          ? `Activate "${party.company_name}"?`
          : `Deactivate "${party.company_name}"? It will no longer be selectable in new records.`,
      )
    ) {
      return;
    }
    try {
      const res = await api.patch(`api/options/thirdParty/${party.id}/status`, {
        is_active: activate,
      });
      const updated = res.data.third_party;
      setThirdParties((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p)),
      );
      toast.success(
        activate
          ? "Third party activated successfully!"
          : "Third party deactivated successfully!",
      );
    } catch (err) {
      console.error("Error updating status:", err);
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to update status.",
      );
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case "shipper":
        return "Shipper";
      case "consignee":
        return "Consignee";
      case "transport_company":
        return "Transport Company";
      default:
        return "None";
    }
  };

  const renderEmptyState = () => (
    <Box sx={{ textAlign: "center", py: 4 }}>
      <Typography variant="h6" color="textSecondary" gutterBottom>
        No third parties found
      </Typography>
      <Typography variant="body2" color="textSecondary">
        Click "Add New" to get started.
      </Typography>
      <Button
        variant="outlined"
        startIcon={<AddIcon />}
        onClick={() => handleOpenDialog()}
        sx={{ mt: 2 }}
      >
        Add Your First Third Party
      </Button>
    </Box>
  );

  return (
    <Box sx={{ p: { xs: 0.5, sm: 3 } }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
          flexWrap: { xs: "wrap", sm: "nowrap" },
          gap: { xs: 1.5, sm: 0 },
        }}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            gutterBottom
            sx={{ color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a" }}
          >
            Manage Third Parties
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          size="large"
        >
          Add New Third Party
        </Button>
      </Box>

      <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
        <TextField
          size="small"
          placeholder="Search company, contact, email, phone, address..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ minWidth: { xs: 0, sm: 320 }, flex: 1 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          select
          size="small"
          label="Type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="all">All Types</MenuItem>
          <MenuItem value="shipper">Shipper</MenuItem>
          <MenuItem value="consignee">Consignee</MenuItem>
          <MenuItem value="transport_company">Transport Company</MenuItem>
        </TextField>
        <TextField
          select
          size="small"
          label="Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
          <MenuItem value="all">All</MenuItem>
        </TextField>
      </Box>

      <Paper sx={{ p: 2, overflowX: "auto", position: "relative" }}>
        {thirdPartiesLoading && (
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          >
            <CircularProgress />
          </Box>
        )}
        {error && !thirdPartiesLoading && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}.{" "}
            <Button size="small" onClick={fetchThirdParties}>
              Retry
            </Button>
          </Alert>
        )}
        <Box sx={{ width: "100%", overflowX: "auto" }}>
        <Table sx={{ minWidth: { xs: 640, md: 0 } }}>
          <TableHead sx={{ background: "#0d6c6a", color: "#fff" }}>
            <TableRow>
              <TableCell sx={{ color: "#fff" }}>
                <strong>ID</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Company Name</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Contact Name</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Email</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Phone</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Address</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Type</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Status</strong>
              </TableCell>
              <TableCell sx={{ background: "#0d6c6a", color: "#fff" }}>
                <strong>Actions</strong>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredParties.length === 0 && !thirdPartiesLoading ? (
              <TableRow>
                <TableCell colSpan={8}>
                  {thirdParties.length === 0 ? (
                    renderEmptyState()
                  ) : (
                    <Typography
                      align="center"
                      color="textSecondary"
                      sx={{ py: 3 }}
                    >
                      No results match your search/filter.
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredParties.map((party) => (
                <TableRow
                  key={party.id}
                  hover
                  sx={{
                    "&:last-child td, &:last-child th": { border: 0 },
                    opacity: isActive(party) ? 1 : 0.55,
                  }}
                >
                  <TableCell>{party.id}</TableCell>
                  <TableCell>
                    <Typography variant="body1" fontWeight="medium">
                      {party.company_name}
                    </Typography>
                  </TableCell>
                  <TableCell>{party.contact_name || "N/A"}</TableCell>
                  <TableCell>{party.contact_email || "N/A"}</TableCell>
                  <TableCell>{party.contact_phone || "N/A"}</TableCell>
                  <TableCell sx={{ maxWidth: 200 }}>
                    <Tooltip title={party.address || "N/A"}>
                      <Typography variant="body2" noWrap>
                        {party.address || "N/A"}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={getTypeLabel(party.type)}
                      size="small"
                      color={
                        party.type === "transport_company"
                          ? "secondary"
                          : "primary"
                      }
                      variant={party.type === "" ? "outlined" : "filled"}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={isActive(party) ? "Active" : "Inactive"}
                      size="small"
                      color={isActive(party) ? "success" : "default"}
                      variant={isActive(party) ? "filled" : "outlined"}
                    />
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Tooltip title="Edit Third Party">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(party)}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip
                      title={isActive(party) ? "Deactivate" : "Activate"}
                    >
                      <IconButton
                        size="small"
                        color={isActive(party) ? "error" : "success"}
                        onClick={() => handleToggleActive(party)}
                      >
                        {isActive(party) ? <BlockIcon /> : <CheckCircleIcon />}
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        </Box>
      </Paper>

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ background: "#0d6c6a", color: "#fff" }}>
          {editMode ? "Edit Third Party" : "Add New Third Party"}
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            {editMode
              ? "Update the details below."
              : "Enter third party details. Required fields are marked with *."}
          </Typography>
          <TextField
            fullWidth
            label="Company Name *"
            value={formData.company_name}
            onChange={(e) =>
              setFormData({ ...formData, company_name: e.target.value })
            }
            sx={{ mt: 1 }}
            required
            error={!formData.company_name.trim()}
            helperText={!formData.company_name.trim() ? "Required field" : ""}
          />
          <TextField
            fullWidth
            label="Contact Name *"
            value={formData.contact_name}
            onChange={(e) =>
              setFormData({ ...formData, contact_name: e.target.value })
            }
            sx={{ mt: 2 }}
            required
            error={!formData.contact_name.trim()}
            helperText={!formData.contact_name.trim() ? "Required field" : ""}
          />
          <TextField
            fullWidth
            label="Contact Email"
            type="email"
            value={formData.contact_email}
            onChange={(e) =>
              setFormData({ ...formData, contact_email: e.target.value })
            }
            sx={{ mt: 2 }}
            helperText="Optional"
          />
          <TextField
            fullWidth
            label="Contact Phone"
            type="tel"
            value={formData.contact_phone}
            onChange={(e) =>
              setFormData({ ...formData, contact_phone: e.target.value })
            }
            sx={{ mt: 2 }}
            helperText="Optional (e.g., +1-234-567-8900)"
          />
          <TextField
            fullWidth
            label="Address *"
            multiline
            rows={3}
            value={formData.address}
            onChange={(e) =>
              setFormData({ ...formData, address: e.target.value })
            }
            sx={{ mt: 2 }}
            required
            error={!formData.address.trim()}
            helperText={
              !formData.address.trim()
                ? "Required field (include plot, street, city, etc.)"
                : ""
            }
          />
          <FormControl sx={{ mt: 2 }} required error={!formData.type}>
            <FormLabel>Type *</FormLabel>
            <RadioGroup
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              row
            >
              <FormControlLabel
                value="shipper"
                control={<Radio />}
                label="Shipper"
              />
              <FormControlLabel
                value="consignee"
                control={<Radio />}
                label="Consignee"
              />
              <FormControlLabel
                value="transport_company"
                control={<Radio />}
                label="Transport Company"
              />
            </RadioGroup>
            {!formData.type && (
              <Typography variant="caption" color="error">
                Required field
              </Typography>
            )}
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={dialogLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={
              dialogLoading ||
              !formData.company_name.trim() ||
              !formData.contact_name.trim() ||
              !formData.address.trim() ||
              !formData.type
            }
          >
            {dialogLoading ? <CircularProgress size={20} /> : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ThirdParties;
