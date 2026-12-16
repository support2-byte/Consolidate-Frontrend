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
  Tooltip,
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

export default function PartyList({ role }) {
  const navigate = useNavigate();
  const { isSuperAdmin, isAdmin } = useAuth();
  const showFinance = isSuperAdmin() || isAdmin();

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
      [
        r.name,
        r.zohoId,
        r.email,
        r.phone,
        r.emiratesId,
        r.cnic,
        r.passport,
        r.notes,
      ].some((v) =>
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

  const colCount = showFinance ? 13 : 11;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Box sx={{ mb: 2.5 }}>
        <Typography variant="h5" fontWeight={700} color="var(--rg-tealText)">
          {LABELS[role].plural}
        </Typography>
        <Typography variant="body2" sx={{ color: T.grey600 }}>
          Customers who appear as a {LABELS[role].singular} on at least one
          order. Click a row to see their orders and invoices.
        </Typography>
      </Box>

      <Paper
        variant="outlined"
        sx={{ p: 2, mb: 2, borderRadius: 2.5, borderColor: T.grey200 }}
      >
        <TextField
          size="small"
          placeholder="Search name, Zoho ID, email, phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: "100%", sm: 440 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <TableContainer
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Table size="small" sx={{ minWidth: 1400 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={headCell}>Name</TableCell>
              <TableCell sx={headCell}>Zoho ID</TableCell>
              <TableCell sx={headCell}>Email</TableCell>
              <TableCell sx={headCell}>Phone</TableCell>
              <TableCell sx={headCell}>Emirates ID</TableCell>
              <TableCell sx={headCell}>CNIC</TableCell>
              <TableCell sx={headCell}>Passport</TableCell>
              <TableCell sx={headCell}>Zoho Notes</TableCell>
              <TableCell sx={headCell}>Status</TableCell>
              <TableCell align="right" sx={headCell}>
                Orders
              </TableCell>
              <TableCell sx={headCell}>Last Order</TableCell>
              {showFinance && (
                <>
                  <TableCell align="right" sx={headCell}>
                    Invoiced (AED)
                  </TableCell>
                  <TableCell align="right" sx={headCell}>
                    Outstanding (AED)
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
                    <TableCell sx={{ fontWeight: 700, color: T.tealDark }}>
                      {r.name || "-"}
                    </TableCell>
                    <TableCell>{r.zohoId}</TableCell>
                    <TableCell>{r.email || "-"}</TableCell>
                    <TableCell>{r.phone || "-"}</TableCell>
                    <TableCell>{r.emiratesId || "-"}</TableCell>
                    <TableCell>{r.cnic || "-"}</TableCell>
                    <TableCell>{r.passport || "-"}</TableCell>
                    <TableCell sx={{ maxWidth: 220 }}>
                      {r.notes ? (
                        <Tooltip
                          title={
                            <span style={{ whiteSpace: "pre-wrap" }}>
                              {r.notes}
                            </span>
                          }
                        >
                          <Typography variant="body2" noWrap>
                            {r.notes}
                          </Typography>
                        </Tooltip>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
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
                    <TableCell>
                      {r.lastOrderAt
                        ? dayjs(r.lastOrderAt).format("MMM DD, YYYY")
                        : "-"}
                    </TableCell>
                    {showFinance && (
                      <>
                        <TableCell align="right">
                          {f ? fmtAed(f.invoiced) : "-"}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 700,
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
      </TableContainer>
    </Box>
  );
}
