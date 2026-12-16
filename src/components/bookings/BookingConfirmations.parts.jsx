import {
  Box,
  Chip,
  Collapse,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { PartyCard } from "./PartyCard";
import {
  downloadFile,
  fmtDate,
  fmtDateTime,
  metaFor,
  needsReview,
  rowParties,
  safeName,
  senderApproved,
} from "../../utils/bookings/BookingConfirmations.helpers";

export function StateChip({ party }) {
  if (!party) {
    return <Chip size="small" variant="outlined" label="Not added" />;
  }
  const m = metaFor(party.state);
  return (
    <Tooltip
      title={
        party.state === "rejected" && party.reviewNote
          ? `Rejected: ${party.reviewNote}`
          : party.submittedAt
            ? `Submitted ${fmtDateTime(party.submittedAt)}`
            : ""
      }
    >
      <Chip size="small" color={m.color} label={m.label} />
    </Tooltip>
  );
}

export function DetailField({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={500} noWrap title={value || ""}>
        {value || "—"}
      </Typography>
    </Box>
  );
}

export function FileButton({ label, url, name, viaKyc }) {
  if (!url && viaKyc) {
    return (
      <Chip
        size="small"
        color="success"
        variant="outlined"
        icon={<VerifiedOutlinedIcon sx={{ fontSize: 16 }} />}
        label={`${label} — verified via KYC`}
      />
    );
  }
  if (!url) {
    return (
      <Chip
        size="small"
        variant="outlined"
        icon={<InsertDriveFileOutlinedIcon sx={{ fontSize: 16 }} />}
        label={`${label} — not uploaded`}
        sx={{ color: "text.disabled", borderStyle: "dashed" }}
      />
    );
  }
  return (
    <Stack direction="row" spacing={0.5} alignItems="center">
      <Chip
        size="small"
        clickable
        component="a"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        icon={<InsertDriveFileOutlinedIcon sx={{ fontSize: 16 }} />}
        label={label}
        sx={{ fontWeight: 500 }}
      />
      <Tooltip title={`Download ${label}`}>
        <IconButton size="small" onClick={() => downloadFile(url, name)}>
          <DownloadOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}

export function BookingRow({
  b,
  open,
  onToggle,
  onViewDoc,
  onDecide,
  deciding,
}) {
  const [s, r] = rowParties(b);
  const items = b.items || [];
  const route = items[0]
    ? [items[0].portOfLoading, items[0].portOfDestination]
        .filter(Boolean)
        .join(" → ")
    : "";
  const attention = needsReview(b);
  const signedPdfs = [s, r].filter((p) => p && p.formUrl);
  return (
    <>
      <TableRow
        hover
        onClick={onToggle}
        sx={{
          cursor: "pointer",
          "& > td": { borderBottom: open ? "none" : undefined },
          bgcolor: attention ? "rgba(245,130,32,0.05)" : undefined,
        }}
      >
        <TableCell padding="checkbox">
          <IconButton size="small">
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </TableCell>
        <TableCell>
          <Typography variant="body2" fontWeight={600}>
            {b.form_id}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {fmtDate(b.created_at)}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2">{b.company_name}</Typography>
          <Typography variant="caption" color="text.secondary">
            {b.mode}
            {b.subject ? ` · ${b.subject}` : ""}
          </Typography>
        </TableCell>
        <TableCell>
          <Typography variant="body2" noWrap>
            {route || "—"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {b.total_qty ?? 0} qty · {b.total_weight ?? 0} kg
          </Typography>
        </TableCell>
        <TableCell>
          <StateChip party={s} />
          {s && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {s.name}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          <StateChip party={r} />
          {r && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {r.name}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {b.imported_order_id ? (
            <Chip
              size="small"
              color="info"
              label={`Imported · ${b.imported_rgl_booking_number || b.imported_order_id}`}
            />
          ) : senderApproved(b) ? (
            <Chip
              size="small"
              color="success"
              variant="outlined"
              label="Ready to import"
            />
          ) : (
            <Typography variant="body2" color="text.disabled">
              —
            </Typography>
          )}
        </TableCell>
        <TableCell align="right" onClick={(e) => e.stopPropagation()}>
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <Tooltip title="View booking form">
              <IconButton
                size="small"
                onClick={() => onViewDoc(b, "receiver", null)}
              >
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip
              title={
                signedPdfs.length
                  ? signedPdfs.length > 1
                    ? "Download signed PDFs"
                    : "Download signed PDF"
                  : "No signed PDF yet"
              }
            >
              <span>
                <IconButton
                  size="small"
                  disabled={!signedPdfs.length}
                  onClick={() => {
                    if (s?.formUrl)
                      downloadFile(
                        s.formUrl,
                        `${safeName(`${b.form_id} sender`)}.pdf`,
                      );
                    if (r?.formUrl)
                      downloadFile(
                        r.formUrl,
                        `${safeName(`${b.form_id} receiver`)}.pdf`,
                      );
                  }}
                >
                  <DownloadOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell
          colSpan={8}
          sx={{ py: 0, borderBottom: open ? undefined : "none" }}
        >
          <Collapse in={open} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2 }}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <PartyCard
                  role="Sender"
                  party={s}
                  booking={b}
                  onViewDoc={onViewDoc}
                  onDecide={onDecide}
                  deciding={deciding}
                />
                <PartyCard
                  role="Receiver"
                  party={r}
                  booking={b}
                  onViewDoc={onViewDoc}
                  onDecide={onDecide}
                  deciding={deciding}
                />
              </Stack>
              {items.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography
                    variant="overline"
                    sx={{
                      letterSpacing: 0.4,
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    Items
                  </Typography>
                  <Box sx={{ width: "100%", overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell>Qty</TableCell>
                        <TableCell>Weight</TableCell>
                        <TableCell>From</TableCell>
                        <TableCell>To</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {items.map((it, i) => (
                        <TableRow key={i}>
                          <TableCell>
                            {[it.category, it.subcategory, it.type]
                              .filter(Boolean)
                              .join(" / ") || "—"}
                          </TableCell>
                          <TableCell>{it.qty ?? "—"}</TableCell>
                          <TableCell>{it.weight ?? "—"}</TableCell>
                          <TableCell>{it.portOfLoading || "—"}</TableCell>
                          <TableCell>{it.portOfDestination || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  </Box>
                </Box>
              )}
              {b.expected_ship_date && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 1.5, display: "block" }}
                >
                  Expected ship date: {fmtDate(b.expected_ship_date)}
                </Typography>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}
