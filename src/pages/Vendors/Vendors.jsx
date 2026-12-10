import CrudPage from "../../components/common/CrudPage";

export default function Vendors() {
  return (
  <CrudPage
  title="Vendors"
  endpoint="/api/vendors"
  columns={[
    { key: "zoho_id", label: "Zoho ID" },
    { key: "email", label: "Email" },
    { key: "contact_name", label: "Company" },
    { key: "created_by", label: "Created By" },
    { key: "modified_by", label: "Modified By" },
       { key: "status", label: "Status" },
  ]}

      formFields={[
        { key: "Full_Name", label: "Full Name" },
        { key: "Email", label: "Email" },
        { key: "Mobile", label: "Mobile" },
      ]}
    />
  );
}
