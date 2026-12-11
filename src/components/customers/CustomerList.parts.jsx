import {
  Box,
  Paper,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";

export const FilterStatCards = ({
  cards,
  columns,
  activeFilter,
  onClear,
  onToggle,
}) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: columns,
      gap: 2,
    }}
  >
    {cards.map(({ label, value, filter, activeColor, valueColor }) => (
      <Paper
        key={label}
        onClick={
          filter !== "__none__"
            ? () => (filter === null ? onClear() : onToggle(filter))
            : undefined
        }
        sx={{
          p: 2,
          cursor: filter !== "__none__" ? "pointer" : "default",
          border:
            activeFilter === filter ? "2px solid" : "2px solid transparent",
          borderColor: activeFilter === filter ? activeColor : "transparent",
        }}
      >
        <Typography variant="subtitle2" color="text.secondary">
          {label}
        </Typography>
        <Typography
          variant="h5"
          sx={valueColor ? { color: valueColor } : undefined}
        >
          {value}
        </Typography>
      </Paper>
    ))}
  </Box>
);

export const CustomerSearchField = ({ value, onChange }) => (
  <TextField
    fullWidth
    size="small"
    placeholder="Search by company, email or phone"
    value={value}
    onChange={(event) => onChange(event.target.value)}
    sx={{ width: { xs: "100%", md: "30%" } }}
  />
);

export const CustomerPagination = ({
  count,
  rowsPerPage,
  page,
  setPage,
  setRowsPerPage,
}) => (
  <TablePagination
    rowsPerPageOptions={[10, 15, 25, 50]}
    component="div"
    count={count}
    rowsPerPage={rowsPerPage}
    page={page}
    onPageChange={(_, newPage) => setPage(newPage)}
    onRowsPerPageChange={(event) => {
      setRowsPerPage(parseInt(event.target.value, 10));
      setPage(0);
    }}
  />
);
