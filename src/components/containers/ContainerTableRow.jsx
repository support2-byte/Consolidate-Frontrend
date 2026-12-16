import { useState } from "react";
import dayjs from "dayjs";
import {
  TableRow,
  TableCell,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  CircularProgress,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditNoteIcon from "@mui/icons-material/EditNote";
import YoutubeSearchedForIcon from "@mui/icons-material/YoutubeSearchedFor";
import UpdateIcon from "@mui/icons-material/Update";
import { STATUS_COLOR_MAP } from "../../constants/containers";
import { MobileCard } from "../common/MobileCards";

const fmtDate = (v) => {
  if (!v) return "";
  const d = dayjs(/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? `${v}T00:00:00` : v);
  return d.isValid() ? d.format("DD-MMM-YYYY") : "";
};

const ContainerTableRow = ({
  container,
  index,
  loadingHistory,
  onQuickEdit,
  onEdit,
  onOpenHistory,
}) => {
  const currentStatus = container.current_status || "N/A";
  const etaStatus = container.assignment_status || "N/A";
  const [anchorEl, setAnchorEl] = useState(null);
  const closeMenu = () => setAnchorEl(null);

  return (
    <TableRow
      sx={{
        bgcolor: index % 2 === 0 ? (t) => t.palette.mode === "dark" ? "#243044" : "#f9f9f9" : "background.paper",
        "&:hover": { bgcolor: (t) => t.palette.mode === "dark" ? "#1d3b5f" : "#e3f2fd" },
      }}
    >
      <TableCell
        sx={{
          cursor: "pointer",
          color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
          "&:hover": { textDecoration: "underline" },
        }}
        onClick={() => onOpenHistory(container.cid, container.container_number)}
      >
        {container.container_number || "N/A"}
      </TableCell>

      <TableCell>{container.container_size || "N/A"}</TableCell>
      <TableCell>{container.container_type || "N/A"}</TableCell>

      <TableCell>
        <Chip
          label={container.owner_type === "soc" ? "Own" : "Hired"}
          color={container.owner_type === "soc" ? "success" : "info"}
          size="small"
          sx={{ fontWeight: "bold" }}
        />
      </TableCell>

      <TableCell>
        <Chip
          label={currentStatus}
          color={STATUS_COLOR_MAP[currentStatus] || "default"}
          size="small"
          sx={{ fontWeight: "bold" }}
        />
      </TableCell>

      <TableCell>
        <Chip
          label={etaStatus}
          size="small"
          variant="outlined"
          sx={{ fontWeight: "bold" }}
        />
      </TableCell>

      <TableCell sx={{ whiteSpace: "nowrap" }}>
        {container.eta ? fmtDate(container.eta) : "–"}
      </TableCell>

      <TableCell>{container.location || "N/A"}</TableCell>
      <TableCell>{container.consignment_number || "N/A"}</TableCell>
      <TableCell>{fmtDate(container.created_time) || "–"}</TableCell>

      <TableCell align="center">
        <IconButton
          size="small"
          title="Actions"
          onClick={(e) => setAnchorEl(e.currentTarget)}
        >
          <MoreVertIcon />
        </IconButton>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={closeMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
        >
          <MenuItem
            onClick={() => {
              closeMenu();
              onQuickEdit(container);
            }}
          >
            <ListItemIcon>
              <UpdateIcon fontSize="small" sx={{ color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a" }} />
            </ListItemIcon>
            <ListItemText>Update ETA Status &amp; ETA</ListItemText>
          </MenuItem>
          <MenuItem
            onClick={() => {
              closeMenu();
              onEdit(container);
            }}
          >
            <ListItemIcon>
              <EditNoteIcon fontSize="small" sx={{ color: "#f58220" }} />
            </ListItemIcon>
            <ListItemText>Edit Container Details</ListItemText>
          </MenuItem>
          <MenuItem
            disabled={loadingHistory}
            onClick={() => {
              closeMenu();
              onOpenHistory(container.cid, container.container_number);
            }}
          >
            <ListItemIcon>
              {loadingHistory ? (
                <CircularProgress size={16} />
              ) : (
                <YoutubeSearchedForIcon
                  fontSize="small"
                  sx={{ color: (t) => t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a" }}
                />
              )}
            </ListItemIcon>
            <ListItemText>View History</ListItemText>
          </MenuItem>
        </Menu>
      </TableCell>
    </TableRow>
  );
};

export const ContainerMobileCard = ({
  container,
  loadingHistory,
  onQuickEdit,
  onEdit,
  onOpenHistory,
}) => {
  const currentStatus = container.current_status || "N/A";
  const etaStatus = container.assignment_status || "N/A";
  const [anchorEl, setAnchorEl] = useState(null);
  const closeMenu = () => setAnchorEl(null);

  return (
    <MobileCard
      onClick={() => onOpenHistory(container.cid, container.container_number)}
      title={container.container_number || "N/A"}
      subtitle={`Created ${fmtDate(container.created_time) || "–"}`}
      status={
        <Chip
          label={currentStatus}
          color={STATUS_COLOR_MAP[currentStatus] || "default"}
          size="small"
          sx={{ fontWeight: "bold" }}
        />
      }
      actions={
        <>
          <IconButton
            size="small"
            aria-label="Actions"
            onClick={(e) => setAnchorEl(e.currentTarget)}
          >
            <MoreVertIcon />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={closeMenu}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            <MenuItem
              onClick={() => {
                closeMenu();
                onQuickEdit(container);
              }}
            >
              <ListItemIcon>
                <UpdateIcon
                  fontSize="small"
                  sx={{
                    color: (t) =>
                      t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                  }}
                />
              </ListItemIcon>
              <ListItemText>Update ETA Status &amp; ETA</ListItemText>
            </MenuItem>
            <MenuItem
              onClick={() => {
                closeMenu();
                onEdit(container);
              }}
            >
              <ListItemIcon>
                <EditNoteIcon fontSize="small" sx={{ color: "#f58220" }} />
              </ListItemIcon>
              <ListItemText>Edit Container Details</ListItemText>
            </MenuItem>
            <MenuItem
              disabled={loadingHistory}
              onClick={() => {
                closeMenu();
                onOpenHistory(container.cid, container.container_number);
              }}
            >
              <ListItemIcon>
                {loadingHistory ? (
                  <CircularProgress size={16} />
                ) : (
                  <YoutubeSearchedForIcon
                    fontSize="small"
                    sx={{
                      color: (t) =>
                        t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a",
                    }}
                  />
                )}
              </ListItemIcon>
              <ListItemText>View History</ListItemText>
            </MenuItem>
          </Menu>
        </>
      }
      fields={[
        { label: "Size", value: container.container_size || "N/A" },
        { label: "Type", value: container.container_type || "N/A" },
        {
          label: "Ownership",
          value: (
            <Chip
              label={container.owner_type === "soc" ? "Own" : "Hired"}
              color={container.owner_type === "soc" ? "success" : "info"}
              size="small"
              sx={{ fontWeight: "bold" }}
            />
          ),
        },
        {
          label: "ETA Status",
          value: (
            <Chip
              label={etaStatus}
              size="small"
              variant="outlined"
              sx={{ fontWeight: "bold" }}
            />
          ),
        },
        { label: "ETA", value: container.eta ? fmtDate(container.eta) : "–" },
        { label: "Location", value: container.location || "N/A" },
        {
          label: "Consignment",
          full: true,
          value: container.consignment_number || "N/A",
        },
      ]}
    />
  );
};

export default ContainerTableRow;
