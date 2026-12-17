import { useEffect, useState } from "react";
import {
  Box,
  Chip,
  Link,
  Menu,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import { T } from "../../utils/orders/OrderModalView.helpers";

const headCell = { bgcolor: T.teal, color: "#fff", fontWeight: 700 };
const from = (bp) => ({ display: { xs: "none", [bp]: "table-cell" } });
const linkColor = (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal);

const fmt = (v) =>
  v && dayjs(v).isValid() ? dayjs(v).format("DD MMM YYYY") : "-";

const PartyLinks = ({ list, role, onParty }) => {
  const [anchor, setAnchor] = useState(null);

  if (!list?.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        -
      </Typography>
    );
  }

  const shown = list.slice(0, 2);
  const rest = list.slice(2);

  return (
    <Box
      sx={{ display: "flex", flexDirection: "column", gap: 0.25, minWidth: 0 }}
    >
      {shown.map((p, i) =>
        p.zohoId ? (
          <Link
            key={`${p.zohoId}-${i}`}
            component="button"
            type="button"
            underline="hover"
            noWrap
            title={p.name || p.zohoId}
            onClick={(e) => {
              e.stopPropagation();
              onParty(p.zohoId, role);
            }}
            sx={{
              display: "block",
              maxWidth: "100%",
              textAlign: "left",
              fontWeight: 600,
              fontSize: 13,
              color: linkColor,
            }}
          >
            {p.name || p.zohoId}
          </Link>
        ) : (
          <Typography key={`n-${i}`} variant="body2" fontWeight={600} noWrap>
            {p.name}
          </Typography>
        ),
      )}
      {rest.length > 0 && (
        <>
          <Link
            component="button"
            type="button"
            underline="hover"
            onClick={(e) => {
              e.stopPropagation();
              setAnchor(e.currentTarget);
            }}
            sx={{
              textAlign: "left",
              fontSize: 12,
              fontWeight: 600,
              color: T.grey600,
            }}
          >
            +{rest.length} more
          </Link>
          <Menu
            anchorEl={anchor}
            open={!!anchor}
            onClose={(e) => {
              e?.stopPropagation?.();
              setAnchor(null);
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {rest.map((p, i) => (
              <MenuItem
                key={`${p.zohoId || "n"}-${i}`}
                disabled={!p.zohoId}
                onClick={() => {
                  setAnchor(null);
                  onParty(p.zohoId, role);
                }}
              >
                {p.name || p.zohoId}
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
    </Box>
  );
};

export default function PartyOrdersTable({
  rows,
  onOpen,
  onParty,
  counterLabel = "With",
  showRole = false,
  receiverExtras = false,
  paginate = true,
}) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => setPage(0), [rows]);

  const visible = paginate
    ? rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
    : rows;

  return (
    <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
      <TableContainer>
        <Table
          size="small"
          sx={{ "& .MuiTableCell-root": { px: { xs: 1, md: 1.5 } } }}
        >
          <TableHead>
            <TableRow>
              <TableCell sx={headCell}>Order</TableCell>
              <TableCell sx={headCell}>{counterLabel}</TableCell>
              <TableCell sx={headCell}>Status</TableCell>
              {receiverExtras && (
                <>
                  <TableCell sx={{ ...headCell, ...from("md") }}>Qty</TableCell>
                  <TableCell sx={{ ...headCell, ...from("md") }}>ETA</TableCell>
                </>
              )}
              <TableCell sx={{ ...headCell, ...from("sm") }}>Created</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No orders found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              visible.map((o) => {
                const sub = [o.bookingRef, o.trackingId]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <TableRow
                    key={`${o.role || "x"}-${o.id}`}
                    hover
                    onClick={() => onOpen(o.id)}
                    sx={{ cursor: "pointer", verticalAlign: "top" }}
                  >
                    <TableCell sx={{ minWidth: 120 }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 0.75,
                          flexWrap: "wrap",
                        }}
                      >
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          sx={{ color: T.tealDark }}
                        >
                          {o.formNo || "-"}
                        </Typography>
                        {showRole && (
                          <Chip
                            size="small"
                            label={
                              o.role === "receiver" ? "Receiver" : "Sender"
                            }
                            sx={{
                              height: 18,
                              fontSize: 10,
                              bgcolor:
                                o.role === "receiver"
                                  ? T.orangeLight
                                  : T.tealMid,
                              color:
                                o.role === "receiver"
                                  ? T.orangeDark
                                  : T.tealDark,
                              fontWeight: 700,
                            }}
                          />
                        )}
                      </Box>
                      {sub && (
                        <Typography
                          variant="caption"
                          sx={{ color: T.grey600, wordBreak: "break-word" }}
                          display="block"
                        >
                          {sub}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ maxWidth: { xs: 130, sm: 220 } }}>
                      <PartyLinks
                        list={o.counterparties}
                        role={o.counterRole}
                        onParty={onParty}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={o.status || "Order Created"}
                        sx={{ maxWidth: "100%" }}
                      />
                    </TableCell>
                    {receiverExtras && (
                      <>
                        <TableCell sx={{ ...from("md"), whiteSpace: "nowrap" }}>
                          {o.totalNumber ?? "-"} pkgs
                          <Typography
                            variant="caption"
                            display="block"
                            sx={{ color: T.grey600 }}
                          >
                            {o.totalWeight ?? "-"} kg
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ ...from("md"), whiteSpace: "nowrap" }}>
                          {fmt(o.eta)}
                        </TableCell>
                      </>
                    )}
                    <TableCell sx={{ ...from("sm"), whiteSpace: "nowrap" }}>
                      {fmt(o.createdAt)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {paginate && (
        <TablePagination
          component="div"
          rowsPerPageOptions={[10, 25, 50]}
          count={rows.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      )}
    </Paper>
  );
}
