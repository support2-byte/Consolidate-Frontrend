import { Box, Tab, Tabs } from "@mui/material";
import { useSearchParams } from "react-router-dom";
import CustomersAll from "./CustomersAll";
import PartyList from "./PartyList";
import { T } from "../../utils/orders/OrderModalView.helpers";

const TABS = [
  { key: "all", label: "All Customers" },
  { key: "senders", label: "Senders" },
  { key: "receivers", label: "Receivers" },
];

export default function Customers() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const tab = TABS.some((t) => t.key === requested) ? requested : "all";

  return (
    <Box>
      <Box
        sx={{ borderBottom: 1, borderColor: "divider", px: { xs: 2, md: 3 } }}
      >
        <Tabs
          value={tab}
          onChange={(_, v) => setParams({ tab: v }, { replace: true })}
          sx={{
            "& .MuiTab-root": {
              textTransform: "none",
              fontWeight: 600,
              fontSize: 14,
              color: T.grey600,
            },
            "& .Mui-selected": { color: `${T.teal} !important` },
          }}
          TabIndicatorProps={{
            style: { backgroundColor: T.teal, height: 3 },
          }}
        >
          {TABS.map((t) => (
            <Tab key={t.key} value={t.key} label={t.label} />
          ))}
        </Tabs>
      </Box>
      {tab === "senders" && <PartyList key="sender" role="sender" />}
      {tab === "receivers" && <PartyList key="receiver" role="receiver" />}
      {tab === "all" && <CustomersAll />}
    </Box>
  );
}
