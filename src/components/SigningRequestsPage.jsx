import React, { useState } from "react";
import { Box, Tab, Tabs, Typography } from "@mui/material";
import SigningTracker from "./DocumentTracker";

const SigningRequestsPage = () => {
  const [tab, setTab] = useState("booking");
  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
        Signed documents
      </Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 1 }}>
        <Tab value="booking" label="Booking confirmations" />
        <Tab value="undertaking" label="Undertakings" />
      </Tabs>
      <SigningTracker key={tab} kind={tab} />
    </Box>
  );
};

export default SigningRequestsPage;
