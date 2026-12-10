import {
  Box,
  Card,
  Chip,
  IconButton,
  Stack,
  TableCell,
  TableRow,
  Typography,
} from "@mui/material";
import {
  Check as CheckIcon,
  ViewInArOutlined as ContainerIcon,
  ContentCopy as ContentCopyIcon,
  Inventory2Outlined as ItemsIcon,
  ReceiptLongOutlined as OrdersIcon,
} from "@mui/icons-material";
import { styled } from "@mui/material/styles";
import { useState } from "react";
import { HOVER_STATUS_COLORS, hoverRowSx } from "../../utils/consignments/Consignments.helpers";

export const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "&:nth-of-type(odd)": { backgroundColor: theme.palette.action.hover },
  "&:last-child td, &:last-child th": { border: 0 },
  "&:hover": { backgroundColor: theme.palette.action.selected },
  fontSize: 10,
}));

export const StyledTableHeadCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: "#0d6c6a",
  color: "#fff",
  fontWeight: 400,
  fontSize: 12,
  borderBottom: `2px solid ${theme.palette.primary.dark}`,
}));

export const HoverPill = ({ icon, children, sx }) => (
  <Box
    component="span"
    sx={{
      display: "inline-flex",
      alignItems: "center",
      gap: 0.5,
      px: 1,
      height: 24,
      borderRadius: 12,
      border: (t) =>
        t.palette.mode === "dark"
          ? "1px solid rgba(15,118,110,0.4)"
          : "1px solid #b2dfdb",
      bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#f1f8f7"),
      color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0a5250"),
      fontSize: 12,
      fontWeight: 700,
      cursor: "help",
      transition: "all .15s",
      "& svg": { fontSize: 15 },
      "&:hover": {
        bgcolor: "#0d6c6a",
        borderColor: "#0d6c6a",
        color: "#fff",
        boxShadow: "0 2px 6px rgba(13,108,106,.35)",
      },
      ...sx,
    }}
  >
    {icon}
    {children}
  </Box>
);

const HoverCard = ({ title, count, icon, children }) => (
  <Card
    variant="outlined"
    sx={{
      borderRadius: 2.5,
      borderColor: "divider",
      bgcolor: "background.paper",
      width: "min(380px, calc(100vw - 24px))",
      maxWidth: "calc(100vw - 16px)",
      wordBreak: "break-word",
      boxShadow: "0 12px 32px rgba(0,0,0,.18)",
      color: "text.primary",
      overflow: "hidden",
    }}
  >
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      sx={{
        px: 2,
        py: 1.25,
        bgcolor: (t) => (t.palette.mode === "dark" ? "#1a3b47" : "#e8f5f4"),
        borderBottom: (t) =>
          t.palette.mode === "dark"
            ? "1px solid rgba(15,118,110,0.4)"
            : "1px solid #cfe9e7",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <Box
          sx={{
            display: "flex",
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0d6c6a"),
            "& svg": { fontSize: 20 },
          }}
        >
          {icon}
        </Box>
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 800,
            color: (t) => (t.palette.mode === "dark" ? "#8eebe9" : "#0a5250"),
          }}
        >
          {title}
        </Typography>
      </Stack>
      <Chip
        label={count}
        size="small"
        sx={{
          height: 20,
          fontSize: "0.7rem",
          fontWeight: 700,
          bgcolor: "#0d6c6a",
          color: "#fff",
        }}
      />
    </Stack>
    <Stack
      spacing={1}
      sx={{ p: 1.5, maxHeight: "min(360px, 50vh)", overflow: "auto" }}
    >
      {children}
    </Stack>
  </Card>
);

const CopyBtn = ({ text }) => {
  const [done, setDone] = useState(false);
  return (
    <IconButton
      size="small"
      sx={{ p: 0.25 }}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard
          ?.writeText(String(text))
          .then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          })
          .catch(() => {});
      }}
    >
      {done ? (
        <CheckIcon sx={{ fontSize: 14 }} color="success" />
      ) : (
        <ContentCopyIcon sx={{ fontSize: 14 }} />
      )}
    </IconButton>
  );
};

export const ContainersHover = ({ containers }) => {
  const list = (Array.isArray(containers) ? containers : [])
    .map((c) => c?.containerNo || c?.container_number)
    .filter(Boolean);
  return (
    <HoverCard title="Containers" count={list.length} icon={<ContainerIcon />}>
      {list.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No containers
        </Typography>
      ) : (
        list.map((no) => (
          <Box key={no} sx={hoverRowSx}>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Typography variant="body2" fontWeight="bold">
                {no}
              </Typography>
              <CopyBtn text={no} />
            </Stack>
          </Box>
        ))
      )}
    </HoverCard>
  );
};

export const EtaBadge = ({ eta, render }) => (
  <Typography
    component="span"
    sx={{ fontSize: 14, fontWeight: 700, color: "text.primary" }}
  >
    {eta ? render(eta) : "N/A"}
  </Typography>
);

export const OrdersHover = ({ forms, items }) => {
  const [copied, setCopied] = useState(null);
  const list = Array.isArray(items) ? items : [];
  const groups = new Map();
  (Array.isArray(forms) ? forms : []).forEach((f) => groups.set(f, []));
  list.forEach((it) => {
    const k = it.formNo || "No form no";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  });
  return (
    <HoverCard title="Orders" count={groups.size} icon={<OrdersIcon />}>
      {groups.size === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No orders
        </Typography>
      ) : (
        [...groups.entries()].map(([form, its]) => (
          <Box key={form} sx={hoverRowSx}>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              Form No
            </Typography>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              sx={{ mb: 0.5 }}
            >
              <Typography variant="body2" fontWeight="bold">
                {form}
              </Typography>
              {form !== "No form no" && (
                <IconButton
                  size="small"
                  sx={{ p: 0.25 }}
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(form)
                      .then(() => {
                        setCopied(form);
                        setTimeout(() => setCopied(null), 1500);
                      })
                      .catch(() => {});
                  }}
                >
                  {copied === form ? (
                    <CheckIcon sx={{ fontSize: 14 }} color="success" />
                  ) : (
                    <ContentCopyIcon sx={{ fontSize: 14 }} />
                  )}
                </IconButton>
              )}
            </Stack>
            {its.map((it, i) => (
              <Typography
                key={it.id ?? i}
                variant="caption"
                color="text.secondary"
                display="block"
              >
                • {it.category || "Unknown"}
                {it.subcategory ? ` - ${it.subcategory}` : ""}
              </Typography>
            ))}
          </Box>
        ))
      )}
    </HoverCard>
  );
};

export const ItemsHover = ({ items }) => {
  const list = Array.isArray(items) ? items : [];
  return (
    <HoverCard title="Items" count={list.length} icon={<ItemsIcon />}>
      {list.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No items
        </Typography>
      ) : (
        list.map((it, i) => {
          const c =
            HOVER_STATUS_COLORS[it.status] || HOVER_STATUS_COLORS.default;
          return (
            <Box key={it.id ?? i} sx={hoverRowSx}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
              >
                <Box sx={{ flex: 1, minWidth: 120 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                  >
                    Form No: {it.formNo || "N/A"}
                  </Typography>
                  <Typography variant="body2" fontWeight="bold">
                    {it.category || "Unknown"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {it.subcategory || "No subcategory"}
                  </Typography>
                </Box>
                <Chip
                  label={it.status || "N/A"}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: "0.65rem",
                    bgcolor: c.bg,
                    color: c.text,
                  }}
                />
              </Stack>
            </Box>
          );
        })
      )}
    </HoverCard>
  );
};
