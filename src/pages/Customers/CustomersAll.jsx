import { useContext, useEffect, useMemo, useState } from "react";
import { Button, Chip, Stack, Switch } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import CrudPage from "../../components/common/CrudPage";
import { AppContext } from "../../context/AppContext";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";

const KYC_LABELS = {
  approved: "Verified",
  rejected: "Rejected",
  pending: "Pending Review",
};
const NOT_SUBMITTED = "Not Submitted";

const KYC_CHIP_STYLES = {
  Verified: {
    color: (t) => (t.palette.mode === "dark" ? "#92e8dd" : "#1a7a6e"),
    bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e6f3f1"),
  },
  Rejected: {
    color: (t) => (t.palette.mode === "dark" ? "#e79b93" : "#c0392b"),
    bgcolor: (t) => (t.palette.mode === "dark" ? "#492a38" : "#fbebea"),
  },
  "Pending Review": {
    color: "#e07b2a",
    bgcolor: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fdf1e6"),
  },
  [NOT_SUBMITTED]: {
    color: "text.secondary",
    bgcolor: (t) => (t.palette.mode === "dark" ? "#2f3b52" : "#eeeeee"),
  },
};

export default function CustomersAll() {
  const navigate = useNavigate();
  const { isAdmin, isSuperAdmin } = useAuth();
  const { customers, customersLoading, setCustomers } = useContext(AppContext);

  const [lastSync, setLastSync] = useState(null);
  const [kycStatusMap, setKycStatusMap] = useState({});
  const [togglingId, setTogglingId] = useState(null);

  const loadLastSync = async () => {
    try {
      const { data } = await api.get("/api/customers/last-sync");
      setLastSync(data);
    } catch {
      setLastSync(null);
    }
  };

  const loadKycStatusMap = async () => {
    try {
      const { data } = await api.get("/api/kyc/customer-status-map");
      if (data?.success) setKycStatusMap(data.statusMap || {});
    } catch (err) {
      console.error("Failed to load KYC status map", err);
    }
  };

  useEffect(() => {
    loadLastSync();
    loadKycStatusMap();
  }, []);

  const rowsWithKyc = useMemo(() => {
    if (!Array.isArray(customers)) return customers;
    return customers.map((c) => ({
      ...c,
      kyc_status: KYC_LABELS[kycStatusMap[c.zoho_id]] || NOT_SUBMITTED,
    }));
  }, [customers, kycStatusMap]);

  const handleDelete = async (zohoId) => {
    await api.delete(`/api/customers/${zohoId}`);
    setCustomers((prev) => prev.filter((c) => c.zoho_id !== zohoId));
  };

  const handleReloadZoho = async (mode = "recent") => {
    const { data } = await api.get(
      `/api/customers/customerpanel?limit=5000&mode=${mode}`,
    );
    setCustomers(data);
    await loadLastSync();
    await loadKycStatusMap();
  };

  const handleToggleStatus = async (row) => {
    const next = !row.status;
    setTogglingId(row.zoho_id);
    try {
      await api.patch(`/api/customers/${row.zoho_id}/status`, { status: next });
      setCustomers((prev) =>
        prev.map((c) =>
          c.zoho_id === row.zoho_id ? { ...c, status: next } : c,
        ),
      );
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to update status");
    } finally {
      setTogglingId(null);
    }
  };

  const handleSyncRow = async (zohoId) => {
    const { data } = await api.post(`/api/customers/${zohoId}/sync`);
    setCustomers((prev) => prev.map((c) => (c.zoho_id === zohoId ? data : c)));
  };

  const handleImportComplete = async () => {
    const { data } = await api.get("/api/customers?limit=5000");
    setCustomers(data);
  };

  const columns = useMemo(
    () => [
      { key: "zoho_id", label: "Zoho ID" },
      { key: "email", label: "Email" },
      { key: "contact_name", label: "Company" },
      { key: "created_by", label: "Created By" },
      { key: "modified_by", label: "Modified By" },
      {
        key: "status",
        label: "Status",
        render: (row) => (
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <Switch
              size="small"
              color="success"
              checked={!!row.status}
              disabled={togglingId === row.zoho_id}
              onChange={() => handleToggleStatus(row)}
            />
            <span>{row.status ? "Active" : "Inactive"}</span>
          </Stack>
        ),
      },
      {
        key: "kyc_status",
        label: "KYC Status",
        render: (row) => (
          <Chip
            label={row.kyc_status}
            size="small"
            sx={{ fontWeight: 600, ...KYC_CHIP_STYLES[row.kyc_status] }}
          />
        ),
      },
      {
        key: "profile",
        label: "Profile",
        render: (row) => (
          <Button
            size="small"
            onClick={() =>
              navigate(`/customers/party/${encodeURIComponent(row.zoho_id)}`)
            }
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Open
          </Button>
        ),
      },
    ],
    [togglingId, navigate],
  );

  const kycFilter = useMemo(
    () => ({
      key: "kyc_status",
      label: "KYC Status",
      options: [...Object.values(KYC_LABELS), NOT_SUBMITTED],
    }),
    [],
  );

  return (
    <CrudPage
      title="Customers"
      rows={rowsWithKyc}
      loading={customersLoading}
      onDelete={handleDelete}
      onReloadZoho={handleReloadZoho}
      onSyncRow={handleSyncRow}
      lastSync={lastSync}
      canFullSync={isAdmin() || isSuperAdmin()}
      enableImportFromDoc
      onImportComplete={handleImportComplete}
      columns={columns}
      extraFilter={kycFilter}
    />
  );
}
