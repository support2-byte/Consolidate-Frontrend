import { useReducer, useEffect, useCallback, useMemo } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from "@mui/material";
import {
  Add as AddIcon,
  Close as CloseIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Group as GroupIcon,
  LockReset as LockResetIcon,
  PowerSettingsNew as PowerIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
} from "@mui/icons-material";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import debounce from "lodash/debounce";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import {
  STATUS_VIEWS,
  buildOverrideMap,
  buildRoleMap,
  capitalize,
  formatDate,
  initialState,
  reducer,
} from "../../utils/users/UserModule.helpers";
import {
  EmptyState,
  FormField,
  InlineMeta,
  PermissionMatrix,
  RoleBadge,
  RowActions,
  StatusBadge,
  UserAvatar,
  ViewSwitcher,
  headCellSx,
  pageBg,
} from "../../components/users/UserModule.parts";

export default function UsersManagement() {
  const { can, isAdmin, isSuperAdmin, user } = useAuth();
  const [state, dispatch] = useReducer(reducer, initialState);
  const set = useCallback((payload) => dispatch({ type: "SET", payload }), []);

  const selectedId = state.selectedUser?.id;
  const selectedRoleId = state.selectedUser?.role_id;
  const split = Boolean(state.selectedUser);
  const canEditUsers = can("users", "edit");
  const canEditPerms = canEditUsers && (isAdmin() || isSuperAdmin());
  const canViewCatalog = can("permissions", "view");

  const fetchUsers = useCallback(async () => {
    if (!can("users", "view")) return;
    set({ tableLoading: true });
    try {
      const res = await api.get("/auth/users", {
        params: {
          page: state.page + 1,
          limit: state.rowsPerPage,
          search: state.searchTerm.trim() || undefined,
          roleId: state.roleFilter || undefined,
          active: state.activeFilter || undefined,
        },
      });
      if (res.data?.success) {
        dispatch({
          type: "SET_USERS",
          users: res.data.data || [],
          total: res.data.pagination?.total || 0,
        });
      }
    } catch {
      toast.error("Could not load users");
    } finally {
      set({ tableLoading: false });
    }
  }, [
    state.page,
    state.rowsPerPage,
    state.searchTerm,
    state.roleFilter,
    state.activeFilter,
    can,
    set,
  ]);

  const fetchRoles = useCallback(async () => {
    try {
      const res = await api.get("/auth/roles");
      if (res.data?.success) set({ availableRoles: res.data.data || [] });
    } catch (err) {
      if (err.response?.status !== 403) toast.warn("Could not load roles");
    }
  }, [set]);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await api.get("/auth/rbac/permissions");
      if (res.data?.success) {
        set({
          catalogModules: res.data.data?.modules || [],
          catalogActions: res.data.data?.actions || [],
        });
      }
    } catch {
      toast.warn("Failed to load permission catalog");
    }
  }, [set]);

  const fetchUserPermissions = useCallback(
    async (userId) => {
      set({ permLoading: true });
      try {
        const res = await api.get(`/auth/users/${userId}/permissions`);
        if (res.data?.success) {
          set({
            roleMap: buildRoleMap(res.data.data?.rolePermissions || []),
            overrides: buildOverrideMap(res.data.data?.overrides || []),
          });
        }
      } catch {
        toast.error("Failed to load permissions");
      } finally {
        set({ permLoading: false });
      }
    },
    [set],
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    if (
      selectedId &&
      state.detailTab === 1 &&
      canViewCatalog &&
      state.catalogModules.length === 0
    ) {
      fetchCatalog();
    }
  }, [
    selectedId,
    state.detailTab,
    canViewCatalog,
    state.catalogModules.length,
    fetchCatalog,
  ]);

  useEffect(() => {
    if (selectedId && state.detailTab === 1) {
      fetchUserPermissions(selectedId);
    }
  }, [selectedId, selectedRoleId, state.detailTab, fetchUserPermissions]);

  const debouncedSearch = useMemo(
    () => debounce((value) => set({ searchTerm: value, page: 0 }), 500),
    [set],
  );
  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const toggleActive = async (target) => {
    if (!canEditUsers) return toast.warn("No permission");
    const newActive = !target.active;
    dispatch({ type: "SET_ACTION_LOADING", id: target.id, value: true });
    dispatch({ type: "OPTIMISTIC_TOGGLE", id: target.id, active: newActive });
    try {
      await api.put(`/auth/users/${target.id}`, { active: newActive });
      toast.success(
        `${target.name || target.email} ${newActive ? "activated" : "deactivated"}`,
      );
    } catch {
      dispatch({ type: "REVERT_TOGGLE", id: target.id, active: newActive });
      toast.error("Failed to update status");
    } finally {
      dispatch({ type: "SET_ACTION_LOADING", id: target.id, value: false });
    }
  };

  const handleDelete = (target) => {
    if (!isSuperAdmin()) return toast.warn("Only Super Admin can delete users");
    set({ userToDelete: target, deleteDialogOpen: true });
  };

  const confirmDelete = async () => {
    const target = state.userToDelete;
    try {
      await api.delete(`/auth/users/${target.id}`);
      toast.success("User deleted");
      if (selectedId === target.id) dispatch({ type: "CLOSE_DETAIL" });
      fetchUsers();
    } catch {
      toast.error("Failed to delete user");
    } finally {
      set({ deleteDialogOpen: false, userToDelete: null });
    }
  };

  const handleOpenForm = (target = null) => {
    if (target && !canEditUsers) return toast.warn("No edit permission");
    if (!target && !can("users", "create"))
      return toast.warn("No create permission");
    dispatch({ type: "OPEN_FORM", user: target });
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!state.formName.trim()) return toast.error("Name required");
    if (!state.formEmail.includes("@"))
      return toast.error("Valid email required");
    if (!state.currentUser && state.formPassword.length < 8)
      return toast.error("Password must be at least 8 characters");

    set({ formSubmitting: true });
    const payload = {
      name: state.formName.trim(),
      email: state.formEmail.trim(),
      roleId: state.formRole,
      active: state.formActive,
    };
    if (!state.currentUser) payload.password = state.formPassword;

    try {
      if (state.currentUser) {
        await api.put(`/auth/users/${state.currentUser.id}`, payload);
        toast.success("User updated");
      } else {
        await api.post("/auth/users", payload);
        toast.success("User created");
      }
      fetchUsers();
      dispatch({ type: "CLOSE_FORM" });
    } catch (err) {
      const code = err.response?.data?.error;
      toast.error(
        code === "EMAIL_TAKEN" ? "Email already in use" : "Failed to save user",
      );
    } finally {
      set({ formSubmitting: false });
    }
  };

  const submitResetPassword = async (e) => {
    e.preventDefault();
    if (!state.selectedUser?.id) return;
    if (state.resetPwdValue.length < 8)
      return toast.error("Password must be at least 8 characters");
    set({ resetPwdSubmitting: true });
    try {
      await api.put(`/auth/reset-password/${state.selectedUser.id}`, {
        newPassword: state.resetPwdValue,
      });
      toast.success(`Password reset for ${state.selectedUser.email}`);
      dispatch({ type: "CLOSE_RESET" });
    } catch {
      toast.error("Failed to reset password");
    } finally {
      set({ resetPwdSubmitting: false });
    }
  };

  const roleDefault = (mod, act) =>
    (state.roleMap[mod.code] || []).includes(act.code);

  const isGranted = (mod, act) => {
    const ovr = (state.overrides[mod.code] || {})[act.code];
    return ovr !== undefined ? ovr : roleDefault(mod, act);
  };

  const hasOverride = (mod, act) =>
    (state.overrides[mod.code] || {})[act.code] !== undefined;

  const handlePermissionToggle = async (mod, act) => {
    if (!selectedId) return;
    const newGranted = !isGranted(mod, act);
    const payloadGranted =
      newGranted === roleDefault(mod, act) ? null : newGranted;
    const prevOverrides = state.overrides;
    dispatch({
      type: "SET_OVERRIDE",
      mod: mod.code,
      action: act.code,
      granted: payloadGranted,
    });
    try {
      await api.put(`/auth/users/${selectedId}/permissions`, {
        moduleId: mod.id,
        actionId: act.id,
        granted: payloadGranted,
      });
      toast.success(
        `"${act.code}" on "${mod.code}" ${newGranted ? "granted" : "revoked"}`,
      );
    } catch {
      set({ overrides: prevOverrides });
      toast.error(`Failed to update "${act.code}" on "${mod.code}"`);
    }
  };

  const effectiveByModule = useMemo(() => {
    const out = {};
    const mods = new Set([
      ...Object.keys(state.roleMap),
      ...Object.keys(state.overrides),
    ]);
    for (const m of mods) {
      const acts = new Set(state.roleMap[m] || []);
      for (const [a, g] of Object.entries(state.overrides[m] || {})) {
        if (g) acts.add(a);
        else acts.delete(a);
      }
      if (acts.size) out[m] = [...acts];
    }
    return out;
  }, [state.roleMap, state.overrides]);

  const grantedCount = Object.values(effectiveByModule).reduce(
    (acc, acts) => acc + acts.length,
    0,
  );
  const overrideCount = Object.values(state.overrides).reduce(
    (acc, obj) => acc + Object.keys(obj).length,
    0,
  );

  const menuItems = (target) => {
    if (isSuperAdmin() && user?.id === target.id) return [];
    const items = [];
    if (canEditUsers) {
      items.push({
        label: "Edit",
        icon: <EditIcon fontSize="small" />,
        onClick: () => handleOpenForm(target),
      });
      items.push({
        label: target.active ? "Mark as Inactive" : "Mark as Active",
        icon: <PowerIcon fontSize="small" />,
        disabled: Boolean(state.actionLoading[target.id]),
        onClick: () => toggleActive(target),
      });
    }
    if (isSuperAdmin()) {
      items.push({
        label: "Reset Password",
        icon: <LockResetIcon fontSize="small" />,
        onClick: () => {
          dispatch({ type: "SELECT_USER", user: target });
          dispatch({ type: "OPEN_RESET" });
        },
      });
      items.push({
        label: "Delete",
        icon: <DeleteIcon fontSize="small" />,
        danger: true,
        onClick: () => handleDelete(target),
      });
    }
    return items;
  };

  const selectedRoleObj = state.availableRoles.find(
    (r) => r.id === state.formRole,
  );

  const renderList = () => {
    if (state.tableLoading) {
      return (
        <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (state.users.length === 0) {
      return (
        <EmptyState
          icon={<GroupIcon />}
          title="No users found"
          subtitle="Try adjusting your search or filters"
        />
      );
    }
    if (split) {
      return (
        <Box>
          {state.users.map((u) => {
            const active = u.id === selectedId;
            return (
              <Box
                key={u.id}
                onClick={() => dispatch({ type: "SELECT_USER", user: u })}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  px: 2,
                  py: 1.25,
                  cursor: "pointer",
                  borderLeft: "3px solid",
                  borderLeftColor: active ? "primary.main" : "transparent",
                  borderBottom: "1px solid",
                  borderBottomColor: "divider",
                  bgcolor: (t) =>
                    active
                      ? alpha(t.palette.primary.main, 0.08)
                      : "transparent",
                  "&:hover": {
                    bgcolor: (t) => alpha(t.palette.primary.main, 0.05),
                  },
                }}
              >
                <UserAvatar user={u} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {u.name || "—"}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    component="div"
                  >
                    {u.email}
                  </Typography>
                </Box>
                <Tooltip title={u.active ? "Active" : "Inactive"}>
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: u.active ? "success.main" : "text.disabled",
                    }}
                  />
                </Tooltip>
              </Box>
            );
          })}
        </Box>
      );
    }
    return (
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell sx={headCellSx}>Name</TableCell>
              <TableCell sx={headCellSx}>Email</TableCell>
              <TableCell sx={headCellSx}>Role</TableCell>
              <TableCell sx={headCellSx}>Status</TableCell>
              <TableCell sx={{ ...headCellSx, width: 56 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {state.users.map((u) => (
              <TableRow
                key={u.id}
                hover
                onClick={() => dispatch({ type: "SELECT_USER", user: u })}
                sx={{ cursor: "pointer", "&:last-child td": { border: 0 } }}
              >
                <TableCell>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <UserAvatar user={u} />
                    <Typography variant="body2" fontWeight={600}>
                      {u.name || "—"}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {u.email}
                  </Typography>
                </TableCell>
                <TableCell>
                  <RoleBadge name={u.role_name} />
                </TableCell>
                <TableCell>
                  <StatusBadge active={u.active} />
                </TableCell>
                <TableCell align="right">
                  <RowActions items={menuItems(u)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  };

  const renderPermissions = () => {
    if (state.permLoading) {
      return (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      );
    }
    if (canViewCatalog && state.catalogModules.length > 0) {
      return (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Permissions come from the {capitalize(state.selectedUser.role_name)}{" "}
            role.{" "}
            {canEditPerms
              ? "Change any checkbox to override it for this user; changes save instantly and overrides show an orange dot."
              : "You can view but not change individual permissions."}
          </Typography>
          <PermissionMatrix
            modules={state.catalogModules}
            actions={state.catalogActions}
            isGranted={isGranted}
            onToggle={handlePermissionToggle}
            getMark={hasOverride}
            disabled={!canEditPerms}
            bulk={false}
          />
        </Stack>
      );
    }
    if (canViewCatalog) {
      return (
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          No modules defined in the system yet.
        </Alert>
      );
    }
    if (Object.keys(effectiveByModule).length === 0) {
      return (
        <Typography variant="body2" color="text.secondary">
          No permissions assigned.
        </Typography>
      );
    }
    return (
      <Stack spacing={0}>
        {Object.entries(effectiveByModule).map(([mod, acts]) => (
          <Box
            key={mod}
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              gap: 1.5,
              py: 1.5,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography
              sx={{
                minWidth: 180,
                fontWeight: 600,
                fontSize: 13,
                textTransform: "capitalize",
              }}
            >
              {mod}
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {acts.map((a) => (
                <Chip
                  key={a}
                  label={a}
                  size="small"
                  color="success"
                  variant="outlined"
                  sx={{ borderRadius: 1, fontWeight: 600 }}
                />
              ))}
            </Box>
          </Box>
        ))}
      </Stack>
    );
  };

  const renderDetail = () => {
    const sel = state.selectedUser;
    const items = menuItems(sel);
    const isSelf = isSuperAdmin() && user?.id === sel.id;
    return (
      <Paper
        elevation={0}
        sx={{
          flex: 1,
          minWidth: 0,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <UserAvatar user={sel} size={56} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" fontWeight={700} noWrap>
                {sel.name || sel.email}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {sel.email}
              </Typography>
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={{ mt: 0.75 }}
              >
                <RoleBadge name={sel.role_name} />
                <StatusBadge active={sel.active} />
              </Stack>
            </Box>
            {canEditUsers && !isSelf && (
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => handleOpenForm(sel)}
                sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
              >
                Edit
              </Button>
            )}
            <RowActions items={items.filter((i) => i.label !== "Edit")} />
            <IconButton
              size="small"
              onClick={() => dispatch({ type: "CLOSE_DETAIL" })}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>
        <Tabs
          value={state.detailTab}
          onChange={(_, v) => set({ detailTab: v })}
          sx={{ px: 2, borderBottom: "1px solid", borderColor: "divider" }}
        >
          <Tab
            label="Overview"
            sx={{ textTransform: "none", fontWeight: 600, minHeight: 46 }}
          />
          <Tab
            label={
              state.detailTab === 1 && grantedCount > 0
                ? `Permissions (${grantedCount}${overrideCount ? `, ${overrideCount} custom` : ""})`
                : "Permissions"
            }
            sx={{ textTransform: "none", fontWeight: 600, minHeight: 46 }}
          />
        </Tabs>
        <Box sx={{ p: 2.5 }}>
          {state.detailTab === 0 ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 3,
              }}
            >
              <InlineMeta label="Full Name" value={sel.name || "—"} />
              <InlineMeta label="Email" value={sel.email} />
              <InlineMeta
                label="Role"
                value={<RoleBadge name={sel.role_name} />}
              />
              <InlineMeta
                label="Status"
                value={<StatusBadge active={sel.active} />}
              />
              <InlineMeta
                label="Created On"
                value={formatDate(sel.created_at)}
              />
            </Box>
          ) : (
            renderPermissions()
          )}
        </Box>
      </Paper>
    );
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: pageBg, minHeight: "100vh" }}>
      <ToastContainer
        position="bottom-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="colored"
      />

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        spacing={1.5}
        useFlexGap
        sx={{ mb: 2.5, flexWrap: { xs: "wrap", sm: "nowrap" } }}
      >
        <Box>
          <ViewSwitcher
            value={state.activeFilter}
            options={STATUS_VIEWS}
            onChange={(v) => set({ activeFilter: v, page: 0 })}
          />
          <Typography variant="body2" color="text.secondary">
            Manage accounts, roles and permissions across the platform
          </Typography>
        </Box>
        {can("users", "create") && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenForm()}
            sx={{
              borderRadius: 2,
              px: 2.5,
              fontWeight: 600,
              textTransform: "none",
              boxShadow: "none",
              "&:hover": { boxShadow: "none" },
            }}
          >
            New User
          </Button>
        )}
      </Stack>

      <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
        <Paper
          elevation={0}
          sx={{
            width: split ? { xs: "100%", md: 380 } : "100%",
            flexShrink: 0,
            display: { xs: split ? "none" : "block", md: "block" },
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ p: 1.5, borderBottom: "1px solid", borderColor: "divider" }}
          >
            <TextField
              size="small"
              placeholder="Search users…"
              onChange={(e) => debouncedSearch(e.target.value)}
              sx={{
                flex: 1,
                maxWidth: split ? "none" : 320,
                "& .MuiOutlinedInput-root": { borderRadius: 2 },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: "text.disabled", fontSize: 18 }} />
                  </InputAdornment>
                ),
              }}
            />
            <FormControl size="small" sx={{ minWidth: split ? 110 : 150 }}>
              <Select
                displayEmpty
                value={state.roleFilter}
                onChange={(e) => set({ roleFilter: e.target.value, page: 0 })}
                sx={{ borderRadius: 2 }}
              >
                <MenuItem value="">All Roles</MenuItem>
                {state.availableRoles.map((r) => (
                  <MenuItem key={r.id} value={r.id}>
                    {capitalize(r.name)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Box sx={{ flex: split ? 0 : 1 }} />
            <Tooltip title="Refresh">
              <span>
                <IconButton
                  onClick={fetchUsers}
                  disabled={state.tableLoading}
                  size="small"
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                  }}
                >
                  <RefreshIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>

          {renderList()}

          <TablePagination
            rowsPerPageOptions={split ? [] : [10, 20, 50]}
            component="div"
            count={state.total}
            rowsPerPage={state.rowsPerPage}
            page={state.page}
            onPageChange={(_, newPage) => set({ page: newPage })}
            onRowsPerPageChange={(e) =>
              set({ rowsPerPage: parseInt(e.target.value, 10), page: 0 })
            }
            sx={{ borderTop: "1px solid", borderColor: "divider" }}
          />
        </Paper>

        {split && renderDetail()}
      </Box>

      <Dialog
        open={state.formOpen}
        onClose={() =>
          !state.formSubmitting && dispatch({ type: "CLOSE_FORM" })
        }
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <form onSubmit={handleSaveUser}>
          <DialogTitle
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontWeight: 700,
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            {state.currentUser ? "Edit User" : "New User"}
            <IconButton
              size="small"
              onClick={() => dispatch({ type: "CLOSE_FORM" })}
              disabled={state.formSubmitting}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: 3, "&&": { pt: 3 } }}>
            <Stack spacing={2.5}>
              <FormField label="Name" required>
                <TextField
                  autoFocus
                  size="small"
                  fullWidth
                  value={state.formName}
                  onChange={(e) => set({ formName: e.target.value })}
                  disabled={state.formSubmitting}
                />
              </FormField>
              <FormField label="Email Address" required>
                <TextField
                  size="small"
                  type="email"
                  fullWidth
                  value={state.formEmail}
                  onChange={(e) => set({ formEmail: e.target.value })}
                  disabled={state.formSubmitting}
                />
              </FormField>
              {!state.currentUser && (
                <FormField
                  label="Password"
                  required
                  hint="Minimum 8 characters"
                >
                  <TextField
                    size="small"
                    type="password"
                    fullWidth
                    value={state.formPassword}
                    onChange={(e) => set({ formPassword: e.target.value })}
                    disabled={state.formSubmitting}
                  />
                </FormField>
              )}
              <FormField
                label="Role"
                required
                hint={selectedRoleObj?.description || undefined}
              >
                <Select
                  size="small"
                  fullWidth
                  value={state.formRole}
                  onChange={(e) => set({ formRole: e.target.value })}
                  disabled={state.formSubmitting}
                >
                  {state.availableRoles.map((role) => (
                    <MenuItem key={role.id} value={role.id}>
                      {capitalize(role.name)}
                    </MenuItem>
                  ))}
                </Select>
              </FormField>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Switch
                  checked={state.formActive}
                  onChange={(e) => set({ formActive: e.target.checked })}
                  disabled={state.formSubmitting}
                />
                <Typography variant="body2" fontWeight={500}>
                  {state.formActive ? "Active" : "Inactive"}
                </Typography>
              </Stack>
            </Stack>
          </DialogContent>
          <Divider />
          <DialogActions
            sx={{ px: 3, py: 2, gap: 1, justifyContent: "flex-start" }}
          >
            <Button
              type="submit"
              variant="contained"
              disabled={state.formSubmitting}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                boxShadow: "none",
              }}
            >
              {state.formSubmitting ? "Saving…" : "Save"}
            </Button>
            <Button
              onClick={() => dispatch({ type: "CLOSE_FORM" })}
              disabled={state.formSubmitting}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
            >
              Cancel
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={state.resetOpen}
        onClose={() =>
          !state.resetPwdSubmitting && dispatch({ type: "CLOSE_RESET" })
        }
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <form onSubmit={submitResetPassword}>
          <DialogTitle sx={{ fontWeight: 700 }}>Reset Password</DialogTitle>
          <DialogContent>
            <FormField
              label="New Password"
              required
              hint="Minimum 8 characters. Revokes all active sessions for this user."
            >
              <TextField
                autoFocus
                size="small"
                type="password"
                fullWidth
                value={state.resetPwdValue}
                onChange={(e) => set({ resetPwdValue: e.target.value })}
                disabled={state.resetPwdSubmitting}
              />
            </FormField>
          </DialogContent>
          <DialogActions
            sx={{ px: 3, pb: 2.5, gap: 1, justifyContent: "flex-start" }}
          >
            <Button
              type="submit"
              variant="contained"
              color="warning"
              disabled={
                state.resetPwdSubmitting || state.resetPwdValue.length < 8
              }
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                boxShadow: "none",
              }}
            >
              {state.resetPwdSubmitting ? "Resetting…" : "Reset Password"}
            </Button>
            <Button
              onClick={() => dispatch({ type: "CLOSE_RESET" })}
              disabled={state.resetPwdSubmitting}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
            >
              Cancel
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={state.deleteDialogOpen}
        onClose={() => set({ deleteDialogOpen: false, userToDelete: null })}
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Delete User</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to permanently delete{" "}
            <strong>
              {state.userToDelete?.name || state.userToDelete?.email}
            </strong>
            ? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => set({ deleteDialogOpen: false, userToDelete: null })}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmDelete}
            color="error"
            variant="contained"
            sx={{
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
              boxShadow: "none",
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
