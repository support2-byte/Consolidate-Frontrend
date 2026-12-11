import { useState } from "react";
import {
  Button,
  CircularProgress,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";

export default function ReportDownloadMenu({
  onPdf,
  onExcel,
  disabled,
  busy,
  variant = "outlined",
  color = "#0d6c6a",
}) {
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);

  const filled = variant === "contained";

  return (
    <>
      <Button
        size="small"
        variant={variant}
        disabled={disabled || busy}
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={
          busy ? (
            <CircularProgress size={14} color="inherit" />
          ) : (
            <DownloadIcon />
          )
        }
        endIcon={<ExpandMoreIcon />}
        sx={{
          textTransform: "none",
          fontWeight: 700,
          ...(filled
            ? { bgcolor: color, "&:hover": { bgcolor: "#0a5755" } }
            : { borderColor: color, color }),
        }}
      >
        Download
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={close}>
        <MenuItem
          onClick={() => {
            close();
            onPdf();
          }}
        >
          <ListItemIcon>
            <PictureAsPdfOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>PDF document</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            onExcel();
          }}
        >
          <ListItemIcon>
            <TableChartOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Excel workbook</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
