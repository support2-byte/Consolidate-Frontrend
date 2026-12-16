import React, { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  CssBaseline,
  Box,
  IconButton,
  Divider,
  Tooltip,
  Slide,
  Avatar,
  Menu,
  Collapse,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import {
  Menu as MenuIcon,
  Brightness4 as Brightness4Icon,
  Brightness7 as Brightness7Icon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Logout as LogoutIcon,
  Dashboard as DashboardIcon,
  TrackChanges as TrackChangesIcon,
  History as HistoryIcon,
  ShoppingCart as ShoppingCartIcon,
  People as PeopleIcon,
  Fingerprint as FingerPrintIcon,
  Settings as SettingsIcon,
  ExpandLess as ExpandLessIcon,
  ExpandMore as ExpandMoreIcon,
  Person as PersonIcon,
  Payment as PaymentIcon,
  AccountBalance as AccountBalanceIcon,
  Print as PrintIcon,
  CalendarMonth as CalendarMonthIcon,
  Category as CategoryIcon,
  DirectionsBoat as DirectionsBoatIcon,
  LocationOn as LocationOnIcon,
  Notifications as NotificationsIcon,
  Business as BusinessIcon,
  Article as ArticleIcon,
  Lock,
  LockReset as LockResetIcon,
  Chat as ChatIcon,
  AddToHomeScreen,
  Book as BookIcon,
} from "@mui/icons-material";
import { Link as RouterLink } from "react-router-dom";
import { useThemeContext } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import AdminResetPasswordDialog from "../auth/ResetPassword";
import {
  BugIcon,
  Container,
  Cuboid,
  Ship,
  UserKey,
  Truck,
  Receipt,
  Settings,
  Monitor,
  FileChartColumn,
} from "lucide-react";
import black_logo from "../../assets/logo.png";
import white_logo from "../../assets/logo-2.png";

const layoutHeight = "95vh";

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, toggleTheme } = useThemeContext();
  const { user, logout, can } = useAuth();

  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedPref, setCollapsed] = useState(false);
  const collapsed = collapsedPref && !isMobile;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMobile) setMobileOpen(false);
  }, [isMobile]);
  const [openAdmin, setOpenAdmin] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [forgetPasswordOpen, setForgetPasswordOpen] = useState(false);

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  const handleProfileClick = (e) => setProfileAnchorEl(e.currentTarget);
  const handleProfileClose = () => setProfileAnchorEl(null);
  const handleForgetClose = () => setForgetPasswordOpen(false);

  const toggleGroup = (key) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleLogoutClick = () => {
    setProfileAnchorEl(null);
    setLogoutDialogOpen(true);
  };

  const confirmLogout = () => {
    logout();
    setLogoutDialogOpen(false);
    navigate("/login");
  };

  const isVisible = (item) => !item.module || can(item.module, "view");

  const navConfig = [
    {
      type: "item",
      label: "Dashboard",
      path: "/",
      icon: <DashboardIcon />,
      module: "dashboard",
    },
    {
      type: "group",
      key: "customers",
      label: "Customers",
      icon: <PeopleIcon />,
      children: [
        {
          label: "Customer List",
          path: "/customers",
          icon: <PeopleIcon />,
          module: "customers",
        },
        {
          label: "Authorize App Customers",
          path: "/authorize-app-customers",
          icon: <UserKey />,
          module: "authorize-mobile-customers",
        },
        {
          label: "Customer Request",
          path: "/customer-request",
          icon: <AddToHomeScreen />,
          module: "customer-request",
        },
        {
          label: "KYC",
          path: "/kyc",
          icon: <FingerPrintIcon />,
          module: "kyc",
        },
        {
          label: "Vendors",
          path: "/vendors",
          icon: <PeopleIcon />,
          module: "vendors",
        },
      ],
    },
    {
      type: "group",
      key: "user-management",
      label: "Users",
      icon: <PersonIcon />,
      children: [
        {
          label: "Users",
          path: "/users",
          icon: <PersonIcon />,
          module: "users",
        },
        {
          label: "Role Permissions",
          path: "/role-permissions",
          icon: <Lock />,
          module: "role-permissions",
        },
      ],
    },
    {
      type: "group",
      key: "orders-management",
      label: "Orders",
      icon: <ShoppingCartIcon />,
      children: [
        {
          label: "Orders",
          path: "/orders",
          icon: <ShoppingCartIcon />,
          module: "orders",
        },
        {
          label: "Bookings",
          path: "/booking-confirmations",
          icon: <BookIcon />,
          module: "booking-confirmations",
        },
        {
          label: "Tracking",
          path: "/tracking",
          icon: <TrackChangesIcon />,
          module: "tracking",
        },
        {
          label: "Status History",
          path: "/tracking-history",
          icon: <HistoryIcon />,
          module: "order-tracking",
        },
        {
          label: "ETA Monitoring",
          path: "/eta-monitoring",
          icon: <Monitor />,
          module: "eta-monitoring",
        },
      ],
    },
    {
      type: "group",
      key: "container-management",
      label: "Containers",
      icon: <Container />,
      children: [
        {
          label: "Containers",
          path: "/containers",
          icon: <Container />,
          module: "containers",
        },
        {
          label: "Container Releases",
          path: "/containers/release",
          icon: <Cuboid />,
          module: "release",
        },
      ],
    },
    {
      type: "item",
      label: "Consignments",
      path: "/consignments",
      icon: <Ship />,
      module: "consignments",
    },
    {
      type: "group",
      key: "finance-management",
      label: "Finance",
      icon: <Receipt />,
      children: [
        {
          label: "Dashboard",
          path: "/finance",
          icon: <Receipt />,
          module: "finance",
        },
        {
          label: "Invoices",
          path: "/invoices",
          icon: <Receipt />,
          module: "invoices",
        },
        {
          label: "Zoho Books",
          path: "/zoho-invoices",
          icon: <Receipt />,
          module: "zoho-invoices",
        },
      ],
    },
    {
      type: "item",
      label: "Reports",
      path: "/order-report",
      icon: <FileChartColumn />,
      module: "order-report",
    },
    {
      type: "item",
      label: "Email Notifications",
      path: "/notifications",
      icon: <NotificationsIcon />,
      module: "notifications",
    },
  ];

  const navEntries = navConfig
    .map((entry) =>
      entry.type === "group"
        ? { ...entry, children: entry.children.filter(isVisible) }
        : entry,
    )
    .filter((entry) =>
      entry.type === "group" ? entry.children.length > 0 : isVisible(entry),
    );

  const adminSubItems = [
    {
      text: "Companies",
      icon: <BusinessIcon />,
      path: "/admin/companies",
      module: "companies",
    },
    {
      text: "Document Templates",
      icon: <ArticleIcon />,
      path: "/admin/document-templates",
      module: "document-templates",
    },
    {
      text: "Payment Types",
      icon: <PaymentIcon />,
      path: "/admin/payment-types",
      module: "payment-types",
    },
    {
      text: "Categories",
      icon: <CategoryIcon />,
      path: "/admin/categories",
      module: "categories",
    },
    {
      text: "Vessels",
      icon: <DirectionsBoatIcon />,
      path: "/admin/vessels",
      module: "vessels",
    },
    {
      text: "Places",
      icon: <LocationOnIcon />,
      path: "/admin/places",
      module: "places",
    },
    {
      text: "Banks",
      icon: <AccountBalanceIcon />,
      path: "/admin/banks",
      module: "banks",
    },
    {
      text: "ETA Setup",
      icon: <CalendarMonthIcon />,
      path: "/admin/eta-setup",
      module: "eta-setup",
    },
    {
      text: "System Settings",
      icon: <Settings />,
      path: "/admin/system-settings",
      module: "system-settings",
    },
    {
      text: "3rd Parties",
      icon: <PeopleIcon />,
      path: "/admin/third-parties",
      module: "third-parties",
    },
    {
      text: "Drivers",
      icon: <Truck />,
      path: "/admin/drivers",
      module: "drivers",
    },
    {
      text: "Bug Report",
      icon: <BugIcon />,
      path: "/admin/bug-report",
      module: "bug-report",
    },
    {
      text: "Chat Support",
      icon: <ChatIcon />,
      path: "/admin/chat-support",
      module: "chat-support",
    },
    {
      text: "Barcode Print",
      icon: <PrintIcon />,
      path: "/admin/barcode-print",
      module: "barcode-print",
    },
  ].filter((item) => !item.module || can(item.module, "view"));

  const drawerWidth = collapsed ? 80 : 260;

  const linkSx = (extra = {}) => ({
    minHeight: 48,
    borderRadius: 2,
    mb: 0.5,
    justifyContent: collapsed ? "center" : "flex-start",
    "&.Mui-selected": {
      background: "#f58220",
      color: "#fff",
      "&:hover": {
        background: "#ff9940",
      },
    },
    "&:hover": {
      background: mode === "dark" ? "#1e293b" : "#ffca89",
    },
    ...extra,
  });

  const renderNavLink = (item, nested = false) => (
    <Tooltip
      key={item.path}
      title={collapsed ? item.label : ""}
      placement="right"
      arrow
    >
      <ListItemButton
        component={RouterLink}
        to={item.path}
        selected={location.pathname === item.path}
        sx={linkSx(nested ? { pl: 4, minHeight: 42 } : {})}
      >
        <ListItemIcon
          sx={{
            minWidth: collapsed ? 0 : 40,
            color: "inherit",
            justifyContent: "center",
          }}
        >
          {item.icon}
        </ListItemIcon>

        {!collapsed && (
          <ListItemText
            primary={item.label}
            primaryTypographyProps={{
              fontSize: nested ? 13 : 14,
              fontWeight: nested ? 500 : 600,
            }}
          />
        )}
      </ListItemButton>
    </Tooltip>
  );

  const renderNavGroup = (group) => {
    const isOpen = !!openGroups[group.key];
    const hasActiveChild = group.children.some(
      (c) => location.pathname === c.path,
    );

    const handleGroupClick = () => {
      if (collapsed) {
        setCollapsed(false);
        setOpenGroups((prev) => ({ ...prev, [group.key]: true }));
      } else {
        toggleGroup(group.key);
      }
    };

    return (
      <React.Fragment key={group.key}>
        <Tooltip title={collapsed ? group.label : ""} placement="right" arrow>
          <ListItemButton
            onClick={handleGroupClick}
            sx={{
              minHeight: 48,
              borderRadius: 2,
              mb: 0.5,
              justifyContent: collapsed ? "center" : "flex-start",
              color: hasActiveChild ? "#f58220" : "inherit",
              "&:hover": {
                background: mode === "dark" ? "#1e293b" : "#ffca89",
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: collapsed ? 0 : 40,
                color: "inherit",
                justifyContent: "center",
              }}
            >
              {group.icon}
            </ListItemIcon>

            {!collapsed && (
              <>
                <ListItemText
                  primary={group.label}
                  primaryTypographyProps={{
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                />
                {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </>
            )}
          </ListItemButton>
        </Tooltip>

        <Collapse in={isOpen && !collapsed} timeout="auto" unmountOnExit>
          <List disablePadding>
            {group.children.map((child) => renderNavLink(child, true))}
          </List>
        </Collapse>
      </React.Fragment>
    );
  };

  const drawerContent = (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Toolbar
        sx={{
          minHeight: 72,
          px: collapsed ? 0 : 2,
          justifyContent: collapsed ? "center" : "flex-start",
        }}
      >
        <Box
          component="img"
          src={mode === "dark" ? black_logo : white_logo}
          alt="logo"
          sx={{
            width: collapsed ? 48 : 180,
            height: 48,
            objectFit: "contain",
            transition: "all .3s ease",
          }}
        />
      </Toolbar>

      <Divider />

      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          px: collapsed ? 0 : 1,
          py: 1,
        }}
      >
        <List>
          {navEntries.map((entry) =>
            entry.type === "group"
              ? renderNavGroup(entry)
              : renderNavLink(entry),
          )}

          {adminSubItems.length > 0 && (
            <>
              <ListItemButton
                onClick={() => setOpenAdmin(!openAdmin)}
                sx={{
                  mt: 2,
                  minHeight: 48,
                  borderRadius: 2,
                  color: "#f58220",
                  justifyContent: collapsed ? "center" : "flex-start",
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: collapsed ? 0 : 40,
                    color: "#f58220",
                  }}
                >
                  <SettingsIcon />
                </ListItemIcon>

                {!collapsed && (
                  <>
                    <ListItemText
                      primary="Admin Settings"
                      primaryTypographyProps={{
                        fontWeight: 600,
                        fontSize: 14,
                      }}
                    />

                    {openAdmin ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  </>
                )}
              </ListItemButton>

              <Collapse in={openAdmin && !collapsed}>
                <List disablePadding>
                  {adminSubItems.map((item) => (
                    <ListItemButton
                      key={item.path}
                      component={RouterLink}
                      to={item.path}
                      selected={location.pathname === item.path}
                      sx={{
                        pl: 4,
                        minHeight: 42,
                        borderRadius: 2,
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 40,
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>

                      <ListItemText
                        primary={item.text}
                        primaryTypographyProps={{
                          fontSize: 13,
                        }}
                      />
                    </ListItemButton>
                  ))}
                </List>
              </Collapse>
            </>
          )}
        </List>
      </Box>

      <Divider />

      <Box
        sx={{
          p: 1.5,
          display: "flex",
          justifyContent: collapsed ? "center" : "space-around",
          alignItems: "center",
        }}
      >
        <Tooltip title="Theme">
          <IconButton onClick={toggleTheme}>
            {mode === "dark" ? <Brightness7Icon /> : <Brightness4Icon />}
          </IconButton>
        </Tooltip>

        {!isMobile && (
          <Tooltip title={collapsed ? "Expand" : "Collapse"}>
            <IconButton onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: ["100vh", "100dvh"],
        height: ["100vh", "100dvh"],
        overflow: "hidden",
        bgcolor: mode === "dark" ? "#0f172a" : "#f8fafc",
      }}
    >
      <CssBaseline />

      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: (theme) =>
            isMobile ? theme.zIndex.appBar : theme.zIndex.drawer + 1,
          background:
            mode === "dark"
              ? "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)"
              : "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
          color: mode === "dark" ? "#e2e8f0" : "#1e293b",
          borderBottom: `1px solid ${mode === "dark" ? "#334155" : "#e2e8f0"}`,
          left: {
            md: collapsed ? 80 : 260,
          },
          width: {
            xs: "100%",
            md: `calc(100% - ${collapsed ? 80 : 260}px)`,
          },
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between", minHeight: 64 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <IconButton
              color="inherit"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { md: "none" } }}
            >
              <MenuIcon />
            </IconButton>

            <Typography
              variant="h6"
              component="div"
              sx={{
                fontWeight: "bold",
                letterSpacing: 1.2,
                fontSize: {
                  xs: "0.95rem",
                  sm: "1.1rem",
                  md: "1.35rem",
                },
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                background: "linear-gradient(90deg, #f58220, #e65100)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Consolidate
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Tooltip
              title={`Switch to ${mode === "dark" ? "Light" : "Dark"} Mode`}
            >
              <IconButton onClick={toggleTheme} color="inherit" size="medium">
                {mode === "dark" ? <Brightness7Icon /> : <Brightness4Icon />}
              </IconButton>
            </Tooltip>

            {user && (
              <>
                <Tooltip title={user.email}>
                  <IconButton
                    onClick={handleProfileClick}
                    size="medium"
                    sx={{ p: 0 }}
                  >
                    <Avatar
                      sx={{
                        bgcolor: "#f58220",
                        width: { xs: 34, md: 40 },
                        height: { xs: 34, md: 40 },
                        fontSize: { xs: "0.9rem", md: "1.1rem" },
                        fontWeight: "bold",
                      }}
                    >
                      {user.email?.charAt(0)?.toUpperCase()}
                    </Avatar>
                  </IconButton>
                </Tooltip>

                <Menu
                  anchorEl={profileAnchorEl}
                  open={Boolean(profileAnchorEl)}
                  onClose={handleProfileClose}
                  PaperProps={{
                    elevation: 4,
                    sx: (theme) => ({
                      mt: 1,
                      minWidth: 240,
                      borderRadius: 2,
                      overflow: "hidden",
                      border: `1px solid ${theme.palette.divider}`,
                    }),
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      px: 2,
                      py: 1.5,
                      bgcolor: (theme) =>
                        theme.palette.mode === "dark"
                          ? "rgba(15,118,110,0.12)"
                          : "rgba(15,118,110,0.06)",
                    }}
                  >
                    <Avatar
                      sx={{
                        bgcolor: "primary.main",
                        width: 36,
                        height: 36,
                        fontSize: 14,
                        mr: 1,
                      }}
                    >
                      {(user.email || "?").slice(0, 2).toUpperCase()}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        sx={{
                          color: "#f58220",
                          fontWeight: 700,
                          letterSpacing: 0.4,
                        }}
                      >
                        {user.roleName?.toUpperCase() || "USER"}
                      </Typography>
                      <Typography
                        variant="body2"
                        noWrap
                        title={user.email}
                        sx={{ fontWeight: 500 }}
                      >
                        {user.email}
                      </Typography>
                    </Box>
                  </Box>

                  <MenuItem
                    onClick={() => setForgetPasswordOpen(true)}
                    sx={{ py: 1.5 }}
                  >
                    <LockResetIcon
                      fontSize="small"
                      sx={{ mr: 1.5, color: "secondary.main" }}
                    />
                    Change Password
                  </MenuItem>

                  <MenuItem
                    onClick={handleLogoutClick}
                    sx={{
                      py: 1.5,
                      color: "error.main",
                      "&:hover": { bgcolor: "error.main", color: "#fff" },
                    }}
                  >
                    <LogoutIcon fontSize="small" sx={{ mr: 1.5 }} />
                    Logout
                  </MenuItem>
                </Menu>
              </>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      <AdminResetPasswordDialog
        open={forgetPasswordOpen}
        userEmail={user?.email}
        onClose={handleForgetClose}
      />

      <Drawer
        variant="permanent"
        sx={{
          display: {
            xs: "none",
            md: "block",
          },
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            transition: "width .3s ease",
            boxSizing: "border-box",
            height: ["100vh", "100dvh"],
            overflow: "hidden",
            background: mode === "dark" ? " #0f172a" : "#f8fafc",
            borderRight:
              mode === "dark"
                ? "1px solid #334155"
                : (t) => `1px solid ${t.palette.divider}`,
            boxShadow:
              mode === "dark"
                ? "4px 0 20px rgba(0,0,0,.5)"
                : "4px 0 20px rgba(0,0,0,.08)",
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: {
            xs: "block",
            md: "none",
          },
          "& .MuiDrawer-paper": {
            width: 260,
            maxWidth: "85vw",
            height: ["100vh", "100dvh"],
            background: mode === "dark" ? "#0f172a" : "#f8fafc",
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: {
            xs: 1.5,
            sm: 2,
            md: 3,
          },
          mt: { xs: 8, md: 9 },
          width: "100%",
          maxWidth: "100%",
          mx: { md: "auto" },
          height: {
            xs: ["calc(100vh - 64px)", "calc(100dvh - 64px)"],
            md: layoutHeight,
          },
          pb: {
            xs: "calc(12px + env(safe-area-inset-bottom))",
            md: 3,
          },
          overflowY: "auto",
          overflowX: { xs: "auto", md: "hidden" },
          WebkitOverflowScrolling: "touch",
          overscrollBehaviorY: { xs: "contain", md: "auto" },
          background: mode === "dark" ? "#0f172a" : "#f8fafc",
          transition: "margin 0.3s, padding 0.3s",
          borderRadius: { xs: 0, md: 3 },
        }}
      >
        <Slide direction="up" in mountOnEnter unmountOnExit timeout={600}>
          <Box sx={{ height: "100%" }}>
            <Outlet />
          </Box>
        </Slide>
      </Box>

      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
      >
        <DialogTitle>Logout</DialogTitle>
        <DialogContent>Are you sure you want to log out?</DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmLogout} color="error" variant="contained">
            Logout
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
