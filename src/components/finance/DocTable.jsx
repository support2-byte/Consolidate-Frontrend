import {
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { useState } from "react";
import {
  T,
  consOf,
  docBalanceAed,
  docPaidAed,
  docStatusColor,
  docTotalAed,
  fmtAed,
  fmtCur,
  fmtDate,
  groupLabel,
  groupStatus,
  overdueDays,
  pickDate,
  statusLabel,
  sumBy,
} from "../../utils/finance/FinancePage.helpers";

export function DocTable({
  groups,
  kind,
  partyLabel,
  partyKey,
  onPreview,
  previewingId,
  page,
  rowsPerPage,
  dueInRed = false,
  compact = false,
}) {
  const [open, setOpen] = useState({});
  const head = {
    bgcolor: T.teal,
    color: "#fff",
    fontWeight: "bold",
    whiteSpace: "nowrap",
  };
  const allDocs = groups.flatMap((g) => g.docs);
  const live = allDocs.filter((d) => d.status !== "void");
  const dueTotal = sumBy(live, docBalanceAed);
  const shown = groups.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <TableContainer
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
      }}
    >
      <Table
        size="small"
        sx={{
          minWidth: compact ? 780 : 1250,
          ...(compact && { "& .MuiTableCell-root": { px: 1 } }),
        }}
      >
        <TableHead>
          <TableRow>
            {[
              `Form No / ${kind} No`,
              ...(compact ? [] : [partyLabel]),
              "Consignment",
              "Date",
              "Due Date",
              ...(compact ? [] : ["RFD Date"]),
              "Status",
            ].map((h) => (
              <TableCell key={h} sx={head}>
                {h}
              </TableCell>
            ))}
            {["Total (FCA)", "Paid", "Balance", "Total"].map((h) => (
              <TableCell key={h} align="right" sx={head}>
                {h}
              </TableCell>
            ))}
            <TableCell align="center" sx={head}>
              Preview
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {groups.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={compact ? 10 : 12}
                align="center"
                sx={{ py: 4, color: T.grey600 }}
              >
                No {kind.toLowerCase()}s found
              </TableCell>
            </TableRow>
          ) : (
            <>
              {shown.map((g) => {
                const k = g.orderId;
                const isOpen = open[k] ?? false;
                const gl = g.docs.filter((d) => d.status !== "void");
                const st = groupStatus(gl);
                const currencies = [...new Set(gl.map((d) => d.currency))];
                const fcaTxt =
                  currencies.length === 1 && currencies[0] !== "AED"
                    ? fmtCur(
                        sumBy(gl, (d) => d.total),
                        currencies[0],
                      )
                    : "-";
                const cons = [
                  ...new Set(
                    g.docs.map((d) => d.consignmentNumber).filter(Boolean),
                  ),
                ];
                const rfdTxt = fmtDate(g.rfdDate);
                const countChip = (
                  <Chip
                    size="small"
                    label={`${g.docs.length} ${kind.toLowerCase()}${g.docs.length > 1 ? "s" : ""}`}
                    sx={{
                      bgcolor: T.tealMid,
                      color: T.tealDark,
                      fontWeight: 700,
                    }}
                  />
                );
                return [
                  <TableRow
                    key={k}
                    hover
                    onClick={() => setOpen((p) => ({ ...p, [k]: !isOpen }))}
                    sx={{ cursor: "pointer", bgcolor: T.grey100 }}
                  >
                    <TableCell sx={{ fontWeight: 700, color: T.tealDark }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1,
                          flexWrap: "wrap",
                        }}
                      >
                        <ExpandMoreIcon
                          fontSize="small"
                          sx={{
                            color: (t) =>
                              t.palette.mode === "dark" ? "#5eead4" : T.teal,
                            transition: "transform 0.2s",
                            transform: isOpen
                              ? "rotate(0deg)"
                              : "rotate(-90deg)",
                          }}
                        />
                        <Box>
                          {groupLabel(g, g.formNo)}
                          {g.bookingRef && (
                            <Typography
                              variant="caption"
                              sx={{
                                display: "block",
                                color: T.grey600,
                                fontWeight: 400,
                              }}
                            >
                              {g.bookingRef}
                            </Typography>
                          )}
                        </Box>
                        {compact && countChip}
                      </Box>
                    </TableCell>
                    {!compact && <TableCell>{countChip}</TableCell>}
                    <TableCell sx={{ fontWeight: 600 }}>
                      {!isOpen ? (cons.length ? cons.join(", ") : "-") : ""}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {!isOpen
                        ? pickDate(
                            gl.map((d) => d.date),
                            "max",
                          )
                        : ""}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {!isOpen
                        ? pickDate(
                            gl.map((d) => d.dueDate),
                            "min",
                          )
                        : ""}
                    </TableCell>
                    {!compact && (
                      <TableCell sx={{ fontWeight: 600 }}>
                        {!isOpen ? rfdTxt : ""}
                      </TableCell>
                    )}
                    <TableCell>
                      {!isOpen && (
                        <Chip
                          label={st.label}
                          size="small"
                          variant="outlined"
                          color={st.color}
                        />
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {!isOpen ? fcaTxt : ""}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {fmtAed(sumBy(gl, docPaidAed))}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {fmtAed(sumBy(gl, docBalanceAed))}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {fmtAed(sumBy(gl, docTotalAed))}
                    </TableCell>
                    <TableCell />
                  </TableRow>,
                  ...(isOpen
                    ? g.docs.map((d) => {
                        const od =
                          kind === "Invoice" ? overdueDays(d, g.rfdDate) : null;
                        return (
                          <TableRow hover key={d.id}>
                            <TableCell sx={{ pl: 7, fontWeight: 600 }}>
                              {d.number}
                              {d.orderMismatch && consOf(d) && (
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: "block",
                                    color: "text.secondary",
                                    fontWeight: 400,
                                  }}
                                >
                                  Matched by consignment {consOf(d)}
                                </Typography>
                              )}
                            </TableCell>
                            {!compact && <TableCell>{d[partyKey]}</TableCell>}
                            <TableCell>{d.consignmentNumber || "-"}</TableCell>
                            <TableCell>{fmtDate(d.date)}</TableCell>
                            <TableCell>{fmtDate(d.dueDate)}</TableCell>
                            {!compact && (
                              <TableCell>
                                {rfdTxt}
                                {od && (
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      display: "block",
                                      color: "error.main",
                                      fontWeight: 600,
                                      mt: 0.25,
                                    }}
                                  >
                                    Overdue by {od} {od === 1 ? "day" : "days"}{" "}
                                    · late charges may apply
                                  </Typography>
                                )}
                              </TableCell>
                            )}
                            <TableCell>
                              <Chip
                                label={statusLabel(d, g.rfdDate)}
                                size="small"
                                variant="outlined"
                                color={docStatusColor(d.status)}
                              />
                            </TableCell>
                            <TableCell align="right">
                              {d.currency === "AED"
                                ? "-"
                                : fmtCur(d.total, d.currency)}
                            </TableCell>
                            <TableCell align="right">
                              {d.totalAed == null || d.balanceAed == null
                                ? "-"
                                : fmtAed(d.totalAed - d.balanceAed)}
                            </TableCell>
                            <TableCell align="right">
                              {fmtAed(d.balanceAed)}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {fmtAed(d.totalAed)}
                            </TableCell>
                            <TableCell align="center">
                              <IconButton
                                size="small"
                                disabled={previewingId === d.id}
                                onClick={() => onPreview(kind, d)}
                              >
                                {previewingId === d.id ? (
                                  <CircularProgress size={18} />
                                ) : (
                                  <VisibilityIcon fontSize="small" />
                                )}
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    : []),
                ];
              })}
              <TableRow sx={{ bgcolor: T.tealLight }}>
                <TableCell
                  colSpan={compact ? 6 : 8}
                  align="right"
                  sx={{ fontWeight: 700, color: T.tealDark }}
                >
                  Grand Total ({groups.length} orders)
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700, color: T.tealDark }}
                >
                  {fmtAed(sumBy(live, docPaidAed))}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{
                    fontWeight: 700,
                    color: dueInRed && dueTotal > 0 ? "error.main" : T.tealDark,
                  }}
                >
                  {fmtAed(dueTotal)}
                </TableCell>
                <TableCell
                  align="right"
                  sx={{ fontWeight: 700, color: T.tealDark }}
                >
                  {fmtAed(sumBy(live, docTotalAed))}
                </TableCell>
                <TableCell />
              </TableRow>
            </>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
