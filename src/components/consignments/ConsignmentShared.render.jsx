import {
  overdueDays,
  orange,
  docPaidAed,
  fmtMoney,
} from "../../utils/consignments/ConsignmentShared.helpers";
import { Typography, Box } from "@mui/material";
import { FinStatCard } from "./ConsignmentShared.parts";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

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

export const makeSectionTitle =
  ({ tealText }) =>
  (text) => (
    <Typography
      sx={{
        gridColumn: "span 12",
        mt: 1.5,
        pb: 0.75,
        fontWeight: 600,
        color: tealText,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      {text}
    </Typography>
  );

export const tabLabel = (text, count) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
    {text}
    {count !== undefined && (
      <Box
        component="span"
        sx={{
          bgcolor: orange,
          color: "#fff",
          borderRadius: "10px",
          fontSize: 11,
          px: "7px",
          lineHeight: "18px",
        }}
      >
        {count}
      </Box>
    )}
  </Box>
);

export const makeFinanceCards =
  ({ allInvoices, allBills, netMargin, billingTotals, netProfit }) =>
  () => {
    const liveInv = allInvoices.filter((d) => d.status !== "void");
    const liveBills = allBills.filter((d) => d.status !== "void");
    const receipts = liveInv.filter((d) => docPaidAed(d) > 0).length;
    const payments = liveBills.filter((d) => docPaidAed(d) > 0).length;
    const marginTxt = netMargin === null ? "-" : `${netMargin.toFixed(1)}%`;

    return (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, 1fr)",
            sm: "repeat(3, 1fr)",
            lg: "repeat(5, 1fr)",
          },
          gap: 1.5,
        }}
      >
        <FinStatCard
          color="#2563eb"
          icon={<DescriptionOutlinedIcon />}
          value={fmtMoney(billingTotals.revenue, "AED")}
          label="Total Invoice"
          sub={`${liveInv.length} Invoices`}
        />
        <FinStatCard
          color="#d97706"
          icon={<ReceiptLongOutlinedIcon />}
          value={fmtMoney(billingTotals.cost, "AED")}
          label="Total Bills"
          sub={`${liveBills.length} Bills`}
        />
        <FinStatCard
          color="#16a34a"
          icon={<AccountBalanceWalletOutlinedIcon />}
          value={fmtMoney(billingTotals.received, "AED")}
          label="Total Received"
          sub={`${receipts} Receipts`}
        />
        <FinStatCard
          color="#7c3aed"
          icon={<CreditCardOutlinedIcon />}
          value={fmtMoney(billingTotals.paidOut, "AED")}
          label="Total Bills Paid"
          sub={`${payments} Payments`}
        />
        <FinStatCard
          color="#059669"
          icon={<TrendingUpIcon />}
          value={fmtMoney(netProfit, "AED")}
          label="Net Profit"
          sub={`${marginTxt} Margin`}
        />
      </Box>
    );
  };
