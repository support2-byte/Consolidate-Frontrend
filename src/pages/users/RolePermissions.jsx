import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Alert,
  Button,
  Stack,
  IconButton,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  alpha,
} from "@mui/material";
import {
  Add as AddIcon,
  ArrowBack as ArrowBackIcon,
  ChevronRight as ChevronRightIcon,
  Search as SearchIcon,
  SupervisorAccount as RoleIcon,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../libs/client";
import { toast } from "react-toastify";
import { capitalize } from "../../utils/users/UserModule.helpers";
import {
  EmptyState,
  FormField,
  ORANGE,
  PermissionMatrix,
  headCellSx,
  pageBg,
} from "../../components/users/UserModule.parts";

export default function RolePermissions() {
  const { can } = useAuth();

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [view, setView] = useState("list");
  const [search, setSearch] = useState("");
  const [catalogModules, setCatalogModules] = useState([]);
  const [catalogActions, setCatalogActions] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [creatingRole, setCreatingRole] = useState(false);

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [rolesRes, permsRes] = await Promise.all([
          api.get("/auth/roles"),
          api.get("/auth/rbac/permissions"),
        ]);

        if (rolesRes.data?.success) {
          setRoles(rolesRes.data.data || []);
        }

        if (permsRes.data?.success) {
          setCatalogModules(permsRes.data.data?.modules || []);
          setCatalogActions(permsRes.data.data?.actions || []);
        }
      } catch {
        toast.error("Failed to load roles/permissions");
      }
    };

    loadInitialData();
  }, []);

  useEffect(() => {
    if (!selectedRole) return;

    const loadRolePermissions = async () => {
      setLoading(true);
      setSelected({});
      try {
        const res = await api.get(
          `/auth/rbac/roles/${selectedRole.name}/permissions`,
        );

        if (res.data?.success) {
          const map = {};
          for (const p of res.data.data.permissions) {
            if (!map[p.module_id]) map[p.module_id] = new Set();
            map[p.module_id].add(p.action_id);
          }
          setSelected(map);
          setDirty(false);
        }
      } catch {
        toast.error("Failed to load role permissions");
      } finally {
        setLoading(false);
      }
    };

    loadRolePermissions();
  }, [selectedRole]);

  const toggle = useCallback((mod, act) => {
    setSelected((prev) => {
      const set = new Set(prev[mod.id] || []);
      if (set.has(act.id)) set.delete(act.id);
      else set.add(act.id);
      return { ...prev, [mod.id]: set };
    });
    setDirty(true);
  }, []);

  const toggleRow = useCallback(
    (mod, grant) => {
      setSelected((prev) => ({
        ...prev,
        [mod.id]: grant ? new Set(catalogActions.map((a) => a.id)) : new Set(),
      }));
      setDirty(true);
    },
    [catalogActions],
  );

  const isGranted = useCallback(
    (mod, act) => Boolean(selected[mod.id]?.has(act.id)),
    [selected],
  );

  const openRole = (role) => {
    setSelectedRole(role);
    setDirty(false);
    setView("edit");
  };

  const leaveEditor = () => {
    setView("list");
    setSelectedRole(null);
    setDirty(false);
    setDiscardOpen(false);
  };

  const handleBack = () => {
    if (dirty) setDiscardOpen(true);
    else leaveEditor();
  };

  const handleSave = async () => {
    if (!selectedRole) return;
    const permissions = [];
    for (const [moduleId, actionSet] of Object.entries(selected)) {
      for (const actionId of actionSet) {
        permissions.push({ moduleId: Number(moduleId), actionId });
      }
    }
    setSaving(true);
    try {
      await api.put(`/auth/rbac/roles/${selectedRole.name}/permissions`, {
        permissions,
      });
      toast.success(`Permissions saved for "${selectedRole.name}"`);
      leaveEditor();
    } catch {
      toast.error("Failed to save role permissions");
    } finally {
      setSaving(false);
    }
  };

  const closeRoleDialog = () => {
    if (creatingRole) return;
    setRoleDialogOpen(false);
    setNewRoleName("");
    setNewRoleDesc("");
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    const name = newRoleName.trim();
    if (name.length < 2) return toast.error("Role name is required");
    setCreatingRole(true);
    try {
      const res = await api.post("/auth/roles", {
        name,
        description: newRoleDesc.trim() || undefined,
      });
      const created = res.data?.data;
      if (created) {
        setRoles((prev) =>
          [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
        );
        openRole(created);
      }
      toast.success(`Role "${created?.name || name}" created`);
      setRoleDialogOpen(false);
      setNewRoleName("");
      setNewRoleDesc("");
    } catch (err) {
      const code = err.response?.data?.error;
      toast.error(
        code === "ROLE_EXISTS"
          ? "A role with this name already exists"
          : err.response?.data?.message || "Failed to create role",
      );
    } finally {
      setCreatingRole(false);
    }
  };

  const totalGranted = useMemo(
    () => Object.values(selected).reduce((acc, set) => acc + set.size, 0),
    [selected],
  );

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q),
    );
  }, [roles, search]);

  const canEdit = can("permissions", "edit");

  if (!can("permissions", "view")) {
    return <Typography color="error">Access denied</Typography>;
  }

  const primaryBtnSx = {
    borderRadius: 2,
    px: 2.5,
    fontWeight: 600,
    textTransform: "none",
    boxShadow: "none",
    "&:hover": { boxShadow: "none" },
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: pageBg, minHeight: "100vh" }}>
      {view === "list" || !selectedRole ? (
        <>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={1.5}
            useFlexGap
            sx={{ mb: 2.5, flexWrap: { xs: "wrap", sm: "nowrap" } }}
          >
            <Box>
              <Typography variant="h5" fontWeight={700} color={ORANGE}>
                Roles
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Define what each role can access across the platform
              </Typography>
            </Box>
            {canEdit && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setRoleDialogOpen(true)}
                sx={primaryBtnSx}
              >
                New Role
              </Button>
            )}
          </Stack>

          <Paper
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              overflow: "hidden",
            }}
          >
            <Box
              sx={{ p: 1.5, borderBottom: "1px solid", borderColor: "divider" }}
            >
              <TextField
                size="small"
                placeholder="Search roles…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{
                  width: { xs: "100%", sm: 320 },
                  "& .MuiOutlinedInput-root": { borderRadius: 2 },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon
                        sx={{ color: "text.disabled", fontSize: 18 }}
                      />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>
            {filteredRoles.length === 0 ? (
              <EmptyState
                icon={<RoleIcon />}
                title="No roles found"
                subtitle="Try a different search"
              />
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headCellSx}>Role Name</TableCell>
                      <TableCell sx={headCellSx}>Description</TableCell>
                      <TableCell sx={{ ...headCellSx, width: 48 }} />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredRoles.map((role) => (
                      <TableRow
                        key={role.id}
                        hover
                        onClick={() => openRole(role)}
                        sx={{
                          cursor: "pointer",
                          "&:last-child td": { border: 0 },
                        }}
                      >
                        <TableCell sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}>
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                          >
                            <Box
                              sx={{
                                width: 34,
                                height: 34,
                                borderRadius: 2,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "primary.main",
                                bgcolor: (t) =>
                                  alpha(t.palette.primary.main, 0.12),
                              }}
                            >
                              <RoleIcon fontSize="small" />
                            </Box>
                            <Typography variant="body2" fontWeight={600}>
                              {capitalize(role.name)}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {role.description || "—"}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <ChevronRightIcon
                            fontSize="small"
                            sx={{ color: "text.disabled" }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </>
      ) : (
        <>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.5}
            sx={{ mb: 2.5 }}
          >
            <IconButton
              onClick={handleBack}
              size="small"
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 2,
              }}
            >
              <ArrowBackIcon fontSize="small" />
            </IconButton>
            <Box>
              <Typography variant="h5" fontWeight={700} color={ORANGE}>
                {canEdit ? "Edit Role" : "View Role"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {capitalize(selectedRole.name)}
                {selectedRole.description
                  ? ` · ${selectedRole.description}`
                  : ""}
                {!loading ? ` · ${totalGranted} permissions granted` : ""}
              </Typography>
            </Box>
          </Stack>

          <Paper
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              p: { xs: 1.5, md: 2.5 },
              mb: 2,
            }}
          >
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
                <CircularProgress />
              </Box>
            ) : catalogModules.length === 0 ? (
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                No modules defined in the system yet.
              </Alert>
            ) : (
              <PermissionMatrix
                modules={catalogModules}
                actions={catalogActions}
                isGranted={isGranted}
                onToggle={toggle}
                onToggleRow={toggleRow}
                disabled={!canEdit}
                bulk
              />
            )}
          </Paper>

          <Paper
            elevation={0}
            sx={{
              position: "sticky",
              bottom: 0,
              zIndex: 2,
              display: "flex",
              gap: 1,
              px: 2,
              py: 1.5,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
            }}
          >
            {canEdit && (
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving || loading || !dirty}
                sx={primaryBtnSx}
              >
                {saving ? "Saving…" : "Save"}
              </Button>
            )}
            <Button
              onClick={handleBack}
              disabled={saving}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
            >
              {canEdit ? "Cancel" : "Back"}
            </Button>
          </Paper>
        </>
      )}

      <Dialog
        open={roleDialogOpen}
        onClose={closeRoleDialog}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <form onSubmit={handleCreateRole}>
          <DialogTitle sx={{ fontWeight: 700 }}>New Role</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <FormField
                label="Role Name"
                required
                hint="Saved in lowercase. Letters, numbers, spaces, - and _ only."
              >
                <TextField
                  autoFocus
                  size="small"
                  placeholder="e.g. Accounts"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  disabled={creatingRole}
                  fullWidth
                />
              </FormField>
              <FormField label="Description">
                <TextField
                  size="small"
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  disabled={creatingRole}
                  multiline
                  minRows={2}
                  fullWidth
                />
              </FormField>
            </Stack>
          </DialogContent>
          <DialogActions
            sx={{ px: 3, pb: 2.5, gap: 1, justifyContent: "flex-start" }}
          >
            <Button
              type="submit"
              variant="contained"
              disabled={creatingRole || newRoleName.trim().length < 2}
              sx={primaryBtnSx}
            >
              {creatingRole ? "Saving…" : "Save"}
            </Button>
            <Button
              onClick={closeRoleDialog}
              disabled={creatingRole}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
            >
              Cancel
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Discard changes?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You have unsaved permission changes for{" "}
            <strong>{selectedRole ? capitalize(selectedRole.name) : ""}</strong>
            . They will be lost if you leave.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setDiscardOpen(false)}
            sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600 }}
          >
            Keep Editing
          </Button>
          <Button
            onClick={leaveEditor}
            color="error"
            variant="contained"
            sx={primaryBtnSx}
          >
            Discard
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
