import { useEffect, useState } from "react";
import {
  Chip,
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

const fmt = (v) =>
  v && dayjs(v).isValid() ? dayjs(v).format("DD MMM YYYY") : "-";

export default function PartyOrdersTable({
  rows,
  onOpen,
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
  const colCount = 5 + (showRole ? 1 : 0) + (receiverExtras ? 3 : 0);

  return (
    <TableContainer
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
      }}
    >
      <Table size="small" sx={{ minWidth: 760 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={headCell}>Form No</TableCell>
            <TableCell sx={headCell}>Booking Ref</TableCell>
            {showRole && <TableCell sx={headCell}>Role</TableCell>}
            <TableCell sx={headCell}>Tracking ID</TableCell>
            <TableCell sx={headCell}>Status</TableCell>
            {receiverExtras && (
              <>
                <TableCell align="right" sx={headCell}>
                  Boxes
                </TableCell>
                <TableCell align="right" sx={headCell}>
                  Weight (kg)
                </TableCell>
                <TableCell sx={headCell}>ETA</TableCell>
              </>
            )}
            <TableCell sx={headCell}>Created</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.length === 0 ? (
            <TableRow>
              <TableCell colSpan={colCount} align="center" sx={{ py: 4 }}>
                <Typography variant="body2" color="text.secondary">
                  No orders found
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            visible.map((o) => (
              <TableRow
                key={`${o.role || "x"}-${o.id}`}
                hover
                onClick={() => onOpen(o.id)}
                sx={{ cursor: "pointer" }}
              >
                <TableCell sx={{ fontWeight: 700, color: T.tealDark }}>
                  {o.formNo || "-"}
                </TableCell>
                <TableCell>{o.bookingRef || "-"}</TableCell>
                {showRole && (
                  <TableCell>
                    <Chip
                      size="small"
                      label={o.role === "receiver" ? "Receiver" : "Sender"}
                      sx={{
                        bgcolor:
                          o.role === "receiver" ? T.orangeLight : T.tealMid,
                        color:
                          o.role === "receiver" ? T.orangeDark : T.tealDark,
                        fontWeight: 700,
                      }}
                    />
                  </TableCell>
                )}
                <TableCell>{o.trackingId || "-"}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={o.status || "Order Created"}
                  />
                </TableCell>
                {receiverExtras && (
                  <>
                    <TableCell align="right">{o.totalNumber ?? "-"}</TableCell>
                    <TableCell align="right">{o.totalWeight ?? "-"}</TableCell>
                    <TableCell>{fmt(o.eta)}</TableCell>
                  </>
                )}
                <TableCell>{fmt(o.createdAt)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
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
    </TableContainer>
  );
}
