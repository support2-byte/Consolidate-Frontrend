export const COMPANIES = [
  {
    value: "RGSL",
    label: "Royal Gulf Shipping & Logistics",
    primary: "#097D76",
    accent: "#F38120",
  },
  {
    value: "MF",
    label: "Messiah Freight",
    primary: "#34419F",
    accent: "#F46A17",
  },
  {
    value: "CAS",
    label: "Cargo Aviation System",
    primary: "#04274a",
    accent: "#d91423",
  },
];

export const statusColor = (status) => {
  if (status === "Email Sent") return "success";
  if (status === "Queued") return "warning";
  if (status === "Failed") return "error";
  return "default";
};

export const kycRowColor = (kycStatus) => {
  if (kycStatus === "approved")
    return {
      bg: (t) => (t.palette.mode === "dark" ? "#223d39" : "#eaf7ee"),
      hoverBg: (t) =>
        t.palette.mode === "dark" ? "rgba(46,125,50,0.3)" : "#d9f0e0",
      border: "#2e7d32",
    };
  if (kycStatus === "rejected")
    return {
      bg: (t) => (t.palette.mode === "dark" ? "#492a38" : "#fdecea"),
      hoverBg: (t) =>
        t.palette.mode === "dark" ? "rgba(211,47,47,0.3)" : "#fbdad7",
      border: "#c62828",
    };
  if (kycStatus === "pending")
    return {
      bg: (t) => (t.palette.mode === "dark" ? "#523e35" : "#fff9e6"),
      hoverBg: (t) =>
        t.palette.mode === "dark" ? "rgba(245,158,11,0.3)" : "#fff3c4",
      border: "#b7860b",
    };
  return null;
};
