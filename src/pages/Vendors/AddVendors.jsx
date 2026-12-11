import { useEffect, useState } from "react";
import CrudPage from "../../components/common/CrudPage";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";

export default function Vendors() {
  const { isAdmin, isSuperAdmin } = useAuth();

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState(null);

  const loadLastSync = async () => {
    try {
      const { data } = await api.get("/api/vendors/last-sync");
      setLastSync(data);
    } catch {
      setLastSync(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const { data } = await api.get("/api/vendors");
        if (!cancelled) setVendors(data);
      } catch (err) {
        console.error("Failed to load vendors", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    loadLastSync();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleReloadZoho = async (mode = "recent") => {
    const { data } = await api.get(`/api/vendors/vendorpanel?mode=${mode}`);
    setVendors(data);
    await loadLastSync();
  };

  const handleDelete = async (zohoId) => {
    await api.delete(`/api/vendors/${zohoId}`);
    setVendors((prev) => prev.filter((v) => v.zoho_id !== zohoId));
  };

  return (
    <CrudPage
      title="Vendors"
      rows={vendors}
      loading={loading}
      onDelete={handleDelete}
      onReloadZoho={handleReloadZoho}
      lastSync={lastSync}
      canFullSync={isAdmin() || isSuperAdmin()}
      columns={[
        { key: "zoho_id", label: "Zoho ID" },
        { key: "email", label: "Email" },
        { key: "contact_name", label: "Company" },
        { key: "created_by", label: "Created By" },
        { key: "modified_by", label: "Modified By" },
        { key: "status", label: "Status" },
      ]}
    />
  );
}
