import { Box, Typography, Tabs, Tab, Badge, Button, Paper } from "@mui/material";
import { teal, orange } from "../../utils/consignments/ConsignmentShared.helpers";
import { tealText, tintBg } from "../../utils/orders/AddOrder.styles";

export const FormSection = ({ title, actions, children, sx }) => (
  <Box component="section" sx={{ minWidth: 0, ...sx }}>
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        pb: 0.75,
        mb: 1.5,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Typography component="h2" sx={{ fontWeight: 600, color: tealText }}>
        {title}
      </Typography>
      {actions}
    </Box>
    {children}
  </Box>
);

export const RecordCard = ({ title, actions, children, nested }) => (
  <Box
    sx={{
      border: 1,
      borderColor: "divider",
      borderRadius: 2,
      overflow: "hidden",
      minWidth: 0,
    }}
  >
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        px: 1.5,
        py: 0.5,
        minHeight: 42,
        bgcolor: tintBg,
        borderBottom: 1,
        borderColor: "divider",
        borderLeft: nested ? 0 : `4px solid ${teal}`,
      }}
    >
      <Typography
        sx={{
          fontWeight: 600,
          fontSize: nested ? 13 : 15,
          color: tealText,
        }}
      >
        {title}
      </Typography>
      <Box sx={{ display: "flex", gap: 0.5 }}>{actions}</Box>
    </Box>
    <Box sx={{ p: { xs: 1.25, sm: 1.75 } }}>{children}</Box>
  </Box>
);

export const OrderTabs = ({ tab, onChange, items }) => (
  <Tabs
    value={tab}
    onChange={(_, value) => onChange(value)}
    variant="scrollable"
    scrollButtons="auto"
    allowScrollButtonsMobile
    TabIndicatorProps={{ sx: { display: "none" } }}
    sx={{
      bgcolor: teal,
      borderRadius: "10px 10px 0 0",
      px: 0.75,
      pt: 0.75,
      minHeight: 0,
      "& .MuiTabs-scrollButtons": { color: "#cfe6e6", width: 28 },
      "& .MuiTab-root": {
        color: "#cfe6e6",
        textTransform: "none",
        fontWeight: 500,
        fontSize: 14,
        minHeight: 42,
        minWidth: 0,
        px: 1.75,
        borderRadius: "8px 8px 0 0",
        "&:hover": { bgcolor: "rgba(255,255,255,.1)" },
      },
      "& .MuiTab-root.Mui-selected": {
        bgcolor: "background.paper",
        color: tealText,
        fontWeight: 600,
      },
    }}
  >
    {items.map((item) => (
      <Tab
        key={item.value}
        value={item.value}
        label={
          <Badge
            color="error"
            variant="dot"
            invisible={!item.hasError}
            sx={{ "& .MuiBadge-badge": { right: -6, top: 2 } }}
          >
            {item.label}
            {item.count > 0 ? ` (${item.count})` : ""}
          </Badge>
        }
      />
    ))}
  </Tabs>
);

export const OrderActions = ({ isLoading, onImport, onCancel, onSave, sx }) => (
  <Box sx={{ display: "flex", gap: 1, ...sx }}>
    <Button
      variant="outlined"
      onClick={onImport}
      disabled={isLoading}
      sx={{ borderColor: teal, color: tealText }}
    >
      Import From Form
    </Button>
    <Button
      variant="outlined"
      onClick={onCancel}
      disabled={isLoading}
      sx={{ borderColor: orange, color: orange }}
    >
      Cancel
    </Button>
    <Button
      variant="contained"
      onClick={onSave}
      disabled={isLoading}
      sx={{
        bgcolor: teal,
        color: "#fff",
        px: 3,
        "&:hover": { bgcolor: teal },
      }}
    >
      {isLoading ? "Saving..." : "Save"}
    </Button>
  </Box>
);

export const MobileActionBar = (props) => (
  <Paper
    elevation={8}
    sx={{
      display: { xs: "block", sm: "none" },
      position: "fixed",
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: (theme) => theme.zIndex.appBar,
      borderRadius: 0,
      px: 1,
      pt: 1,
      pb: "calc(8px + env(safe-area-inset-bottom))",
    }}
  >
    <OrderActions
      {...props}
      sx={{
        "& .MuiButton-root": {
          flex: "1 1 0",
          minWidth: 0,
          px: 0.5,
          lineHeight: 1.2,
        },
      }}
    />
  </Paper>
);
