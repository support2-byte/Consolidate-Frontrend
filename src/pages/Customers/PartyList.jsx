import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import dayjs from "dayjs";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { T, fmtAed } from "../../utils/orders/OrderModalView.helpers";

const LABELS = {
  sender: { plural: "Senders", singular: "sender" },
  receiver: { plural: "Receivers", singular: "receiver" },
};

const headCell = { bgcolor: T.teal, color: "#fff", fontWeight: 700 };
const from = (bp) => ({ display: { xs: "none", [bp]: "table-cell" } });

export default function PartyList({ role }) {
  const navigate = useNavigate();
  const { isSuperAdmin, isAdmin, isAccounts } = useAuth();
  const showFinance = isSuperAdmin() || isAdmin() || isAccounts();

  const [rows, setRows] = useState([]);
  const [finance, setFinance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const calls = [api.get(`/api/customers/parties/${role}`)];
    if (showFinance) calls.push(api.get("/api/customers/finance/parties"));
    Promise.all(calls)
      .then(([list, fin]) => {
        if (!active) return;
        setRows(list.data.parties || []);
        setFinance(fin?.data?.finance || {});
      })
      .catch((err) => {
        if (!active) return;
        setRows([]);
        setError(
          err.response?.data?.message ||
            `Failed to load ${LABELS[role].plural.toLowerCase()}.`,
        );
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [role, showFinance]);

  useEffect(() => setPage(0), [search, rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.name, r.zohoId, r.email, r.phone].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [rows, search]);

  const pageRows = filtered.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const open = (r) =>
    navigate(`/customers/party/${encodeURIComponent(r.zohoId)}?role=${role}`);

  const colCount = showFinance ? 7 : 5;

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 } }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={700} color="var(--rg-tealText)">
          {LABELS[role].plural}
        </Typography>
        <Typography variant="body2" sx={{ color: T.grey600 }}>
          Customers who appear as a {LABELS[role].singular} on at least one
          order. Click a row to see their orders and invoices.
        </Typography>
      </Box>

      <TextField
        size="small"
        fullWidth
        placeholder="Search name, Zoho ID, email, phone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2, maxWidth: { sm: 440 } }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: "hidden" }}>
        <TableContainer>
          <Table
            size="small"
            sx={{ "& .MuiTableCell-root": { px: { xs: 1, md: 1.5 } } }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={headCell}>Customer</TableCell>
                <TableCell sx={{ ...headCell, ...from("md") }}>
                  Contact
                </TableCell>
                <TableCell sx={{ ...headCell, ...from("sm") }}>
                  Status
                </TableCell>
                <TableCell align="right" sx={headCell}>
                  Orders
                </TableCell>
                <TableCell sx={{ ...headCell, ...from("sm") }}>
                  Last Order
                </TableCell>
                {showFinance && (
                  <>
                    <TableCell
                      align="right"
                      sx={{ ...headCell, ...from("md") }}
                    >
                      Invoiced
                    </TableCell>
                    <TableCell align="right" sx={headCell}>
                      Due
                    </TableCell>
                  </>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={colCount} align="center" sx={{ py: 6 }}>
                    <CircularProgress
                      size={28}
                      sx={{
                        color: (t) =>
                          t.palette.mode === "dark" ? "#5eead4" : T.teal,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ) : pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={colCount} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No {LABELS[role].plural.toLowerCase()} found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((r) => {
                  const f = finance[r.zohoId];
                  return (
                    <TableRow
                      key={r.zohoId}
                      hover
                      onClick={() => open(r)}
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          sx={{ color: T.tealDark, wordBreak: "break-word" }}
                        >
                          {r.name || "-"}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.grey600 }}>
                          {r.zohoId}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ ...from("md"), maxWidth: 240 }}>
                        <Typography
                          variant="body2"
                          noWrap
                          title={r.email || ""}
                        >
                          {r.email || "-"}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ color: T.grey600 }}
                          noWrap
                          display="block"
                        >
                          {r.phone || "-"}
                        </Typography>
                      </TableCell>
                      <TableCell sx={from("sm")}>
                        {r.status == null ? (
                          "-"
                        ) : (
                          <Chip
                            size="small"
                            label={r.status ? "Active" : "Inactive"}
                            color={r.status ? "success" : "default"}
                            variant="outlined"
                          />
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        {r.ordersCount}
                      </TableCell>
                      <TableCell sx={{ ...from("sm"), whiteSpace: "nowrap" }}>
                        {r.lastOrderAt
                          ? dayjs(r.lastOrderAt).format("DD MMM YYYY")
                          : "-"}
                      </TableCell>
                      {showFinance && (
                        <>
                          <TableCell
                            align="right"
                            sx={{ ...from("md"), whiteSpace: "nowrap" }}
                          >
                            {f ? fmtAed(f.invoiced) : "-"}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                              color:
                                f?.outstanding > 0 ? "error.main" : "inherit",
                            }}
                          >
                            {f ? fmtAed(f.outstanding) : "-"}
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          rowsPerPageOptions={[10, 25, 50, 100]}
          count={filtered.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Paper>
    </Box>
  );
}
