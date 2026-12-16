import { useState } from "react";
import {
  Avatar,
  Box,
  Checkbox,
  Chip,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  alpha,
} from "@mui/material";
import {
  ExpandMore as ExpandMoreIcon,
  MoreVert as MoreVertIcon,
} from "@mui/icons-material";
import { ROLE_COLOR, capitalize } from "../../utils/users/UserModule.helpers";

export const ORANGE = "#f58220";

export const pageBg = (t) =>
  t.palette.mode === "dark" ? "#243044" : t.palette.grey[50];

export const headCellSx = {
  bgcolor: (t) => (t.palette.mode === "dark" ? "#2c3a52" : t.palette.grey[100]),
  color: "text.secondary",
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 0.6,
  textTransform: "uppercase",
  py: 1.25,
  whiteSpace: "nowrap",
};

export function UserAvatar({ user, size = 36 }) {
  const label = (user?.name || user?.email || "?").charAt(0).toUpperCase();
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 700,
        bgcolor: (t) => alpha(t.palette.primary.main, 0.14),
        color: "primary.main",
      }}
    >
      {label}
    </Avatar>
  );
}

export function StatusBadge({ active }) {
  return (
    <Box
      component="span"
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}
    >
      <Box
        component="span"
        sx={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          bgcolor: active ? "success.main" : "text.disabled",
        }}
      />
      <Typography
        component="span"
        variant="body2"
        fontWeight={600}
        color={active ? "success.main" : "text.secondary"}
      >
        {active ? "Active" : "Inactive"}
      </Typography>
    </Box>
  );
}

export function RoleBadge({ name }) {
  return (
    <Chip
      label={capitalize(name)}
      color={ROLE_COLOR[name?.toLowerCase()] || "default"}
      size="small"
      variant="outlined"
      sx={{ fontWeight: 600, borderRadius: 1 }}
    />
  );
}

export function FormField({ label, required, hint, children }) {
  return (
    <Box>
      <Typography
        variant="body2"
        fontWeight={600}
        sx={{ mb: 0.75, color: required ? "error.main" : "text.primary" }}
      >
        {label}
        {required ? " *" : ""}
      </Typography>
      {children}
      {hint && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", mt: 0.5 }}
        >
          {hint}
        </Typography>
      )}
    </Box>
  );
}

export function EmptyState({ icon, title, subtitle }) {
  return (
    <Box sx={{ textAlign: "center", py: 10, px: 2 }}>
      <Box sx={{ color: "text.disabled", mb: 1, "& svg": { fontSize: 44 } }}>
        {icon}
      </Box>
      <Typography color="text.secondary" fontWeight={600}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.disabled">
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

export function ViewSwitcher({ value, options, onChange }) {
  const [anchor, setAnchor] = useState(null);
  const current = options.find((o) => o.value === value) || options[0];
  return (
    <>
      <Box
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        <Typography variant="h5" fontWeight={700} color={ORANGE}>
          {current.label}
        </Typography>
        <ExpandMoreIcon sx={{ color: ORANGE }} />
      </Box>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
      >
        {options.map((o) => (
          <MenuItem
            key={o.value}
            selected={o.value === value}
            onClick={() => {
              onChange(o.value);
              setAnchor(null);
            }}
          >
            {o.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function RowActions({ items }) {
  const [anchor, setAnchor] = useState(null);
  if (!items.length) return null;
  return (
    <>
      <IconButton
        size="small"
        onClick={(e) => {
          e.stopPropagation();
          setAnchor(e.currentTarget);
        }}
      >
        <MoreVertIcon fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        onClick={(e) => e.stopPropagation()}
      >
        {items.map((item) => (
          <MenuItem
            key={item.label}
            disabled={item.disabled}
            onClick={() => {
              setAnchor(null);
              item.onClick();
            }}
            sx={{ color: item.danger ? "error.main" : undefined }}
          >
            <ListItemIcon sx={{ color: "inherit", minWidth: 32 }}>
              {item.icon}
            </ListItemIcon>
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function PermissionMatrix({
  modules,
  actions,
  isGranted,
  onToggle,
  onToggleRow,
  getMark,
  disabled,
  bulk,
}) {
  return (
    <TableContainer
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        maxHeight: { md: "calc(100vh - 360px)" },
      }}
    >
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell sx={{ ...headCellSx, minWidth: 200, zIndex: 3 }}>
              Module
            </TableCell>
            {bulk && (
              <TableCell align="center" sx={headCellSx}>
                Full Access
              </TableCell>
            )}
            {actions.map((a) => (
              <TableCell key={a.id} align="center" sx={headCellSx}>
                {a.name}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {modules.map((m) => {
            const count = actions.filter((a) => isGranted(m, a)).length;
            return (
              <TableRow key={m.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {m.name}
                  </Typography>
                </TableCell>
                {bulk && (
                  <TableCell align="center">
                    <Checkbox
                      size="small"
                      checked={actions.length > 0 && count === actions.length}
                      indeterminate={count > 0 && count < actions.length}
                      disabled={disabled}
                      onChange={(e) => onToggleRow(m, e.target.checked)}
                    />
                  </TableCell>
                )}
                {actions.map((a) => {
                  const mark = getMark ? getMark(m, a) : false;
                  return (
                    <TableCell key={a.id} align="center">
                      <Box
                        sx={{ position: "relative", display: "inline-flex" }}
                      >
                        <Checkbox
                          size="small"
                          checked={isGranted(m, a)}
                          disabled={disabled}
                          onChange={() => onToggle(m, a)}
                        />
                        {mark && (
                          <Tooltip title="Custom override">
                            <Box
                              sx={{
                                position: "absolute",
                                top: 7,
                                right: 7,
                                width: 7,
                                height: 7,
                                borderRadius: "50%",
                                bgcolor: ORANGE,
                              }}
                            />
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function InlineMeta({ label, value }) {
  return (
    <Stack spacing={0.25}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 600 }}
      >
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500} component="div">
        {value}
      </Typography>
    </Stack>
  );
}
