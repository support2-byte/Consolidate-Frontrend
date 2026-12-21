import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  Tab,
  TablePagination,
  Tabs,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloseIcon from "@mui/icons-material/Close";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import NotesIcon from "@mui/icons-material/Notes";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import { useAuth } from "../../context/AuthContext";
import { DocTable } from "../../components/finance/DocTable";
import { FinStatCard } from "../../components/finance/FinancePage.parts";
import PartyOrdersTable from "../../components/customers/PartyOrdersTable";
import CustomerKycTab from "../../components/customers/CustomerKycTab";
import CustomerCommentsTab from "../../components/customers/CustomerCommentsTab";
import CustomerEmailsTab from "../../components/customers/CustomerEmailsTab";
import {
  T,
  docBalanceAed,
  docPaidAed,
  docTotalAed,
  fmtAed,
  sumBy,
} from "../../utils/orders/OrderModalView.helpers";

const iconColor = (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal);

const InfoRow = ({ icon, label, value }) => (
  <Stack direction="row" spacing={1.25} alignItems="flex-start">
    <Box
      sx={{
        color: iconColor,
        display: "flex",
        mt: 0.25,
        "& svg": { fontSize: 18 },
      }}
    >
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography
        variant="caption"
        sx={{
          color: T.grey600,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: 0.5,
          display: "block",
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        fontWeight={600}
        sx={{ wordBreak: "break-word", whiteSpace: "pre-wrap" }}
      >
        {value || "N/A"}
      </Typography>
    </Box>
  </Stack>
);

export default function CustomerDetail() {
  const { zohoId } = useParams();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get("role");
  const navigate = useNavigate();
  const { isSuperAdmin, isAdmin, isAccounts } = useAuth();
  const canViewJobDetails = isSuperAdmin() || isAdmin() || isAccounts();
  const canViewAdminTabs = isSuperAdmin() || isAdmin();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("overview");
  const [ordersView, setOrdersView] = useState("sender");

  const [invoices, setInvoices] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [invoicesError, setInvoicesError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [previewingId, setPreviewingId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setData(null);
    setTab("overview");
    api
      .get(`/api/customers/${encodeURIComponent(zohoId)}/overview`)
      .then(({ data: d }) => {
        if (!active) return;
        setData(d);
        const hasSender = d.senderOrders.length > 0;
        const hasReceiver = d.receiverOrders.length > 0;
        if (roleParam === "receiver" && hasReceiver) setOrdersView("receiver");
        else if (roleParam === "sender" && hasSender) setOrdersView("sender");
        else setOrdersView(hasSender ? "sender" : "receiver");
      })
      .catch((err) => {
        if (active)
          setError(err.response?.data?.message || "Failed to load customer.");
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [zohoId, roleParam]);

  useEffect(() => {
    if (!canViewJobDetails) return;
    let active = true;
    setInvoicesLoading(true);
    setInvoicesError(null);
    setInvoices([]);
    api
      .get(`/api/customers/${encodeURIComponent(zohoId)}/invoices`)
      .then(({ data: d }) => {
        if (active) setInvoices(d.invoices || []);
      })
      .catch((err) => {
        if (active)
          setInvoicesError(
            err.response?.data?.message || "Failed to load invoices.",
          );
      })
      .finally(() => active && setInvoicesLoading(false));
    return () => {
      active = false;
    };
  }, [zohoId, canViewJobDetails]);

  useEffect(() => setPage(0), [invoices]);

  const senderOrders = useMemo(
    () =>
      (data?.senderOrders || []).map((o) => ({
        ...o,
        role: "sender",
        counterRole: "receiver",
      })),
    [data],
  );
  const receiverOrders = useMemo(
    () =>
      (data?.receiverOrders || []).map((o) => ({
        ...o,
        role: "receiver",
        counterRole: "sender",
      })),
    [data],
  );
  const recentOrders = useMemo(
    () =>
      [...senderOrders, ...receiverOrders]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5),
    [senderOrders, receiverOrders],
  );

  const live = useMemo(
    () => invoices.filter((d) => d.status !== "void"),
    [invoices],
  );
  const invoiced = sumBy(live, docTotalAed);
  const received = sumBy(live, docPaidAed);
  const outstanding = sumBy(live, docBalanceAed);
  const missingRate = live.filter((d) => d.totalAed == null).length;

  const groups = useMemo(() => {
    const m = new Map();
    invoices.forEach((d) => {
      const key = d.orderKey || `x-${d.id}`;
      if (!m.has(key)) {
        m.set(key, {
          orderId: d.orderId ?? key,
          formNo: d.formNo || d.orderNumber || "No order",
          bookingRef: d.bookingRef || "",
          rfdDate: null,
          docs: [],
        });
      }
      m.get(key).docs.push(d);
    });
    return [...m.values()];
  }, [invoices]);

  const openOrder = (id) => navigate(`/orders/${id}`);

  const openPreview = async (kind, doc) => {
    setPreviewingId(doc.id);
    try {
      const { data: blob } = await api.get(`/api/zoho-invoice/${doc.id}/pdf`, {
        responseType: "blob",
      });
      setPreviewDoc({
        kind,
        doc,
        url: URL.createObjectURL(new Blob([blob], { type: "application/pdf" })),
      });
    } catch {
      toast.error("Failed to load PDF.");
    } finally {
      setPreviewingId(null);
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  const goBack = () =>
    window.history.state?.idx > 0
      ? navigate(-1)
      : navigate(
          `/customers?tab=${roleParam === "receiver" ? "receivers" : roleParam === "sender" ? "senders" : "all"}`,
        );

  const openParty = (id, role) =>
    navigate(`/customers/party/${encodeURIComponent(id)}?role=${role}`);

  if (loading) {
    return (
      <Box sx={{ py: 10, textAlign: "center" }}>
        <CircularProgress size={32} sx={{ color: iconColor }} />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ p: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={goBack} sx={{ mb: 2 }}>
          Back
        </Button>
        <Alert severity="error">{error || "Customer not found."}</Alert>
      </Box>
    );
  }

  const { customer } = data;
  const name = customer.name || "Unnamed customer";
  const activeOrders = ordersView === "sender" ? senderOrders : receiverOrders;

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 } }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
        <IconButton onClick={goBack}>
          <ArrowBackIcon />
        </IconButton>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h5"
            fontWeight={700}
            color="var(--rg-tealText)"
            noWrap
          >
            {name}
          </Typography>
          <Typography variant="body2" sx={{ color: T.grey600 }}>
            Customer details, orders and invoices
          </Typography>
        </Box>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "280px minmax(0, 1fr)",
          },
          gap: { xs: 2, md: 2.5 },
          alignItems: "start",
        }}
      >
        <Card
          variant="outlined"
          sx={{ borderRadius: 2.5, border: `1px solid ${T.grey200}` }}
        >
          <CardContent sx={{ p: 2.5 }}>
            <Stack alignItems="center" spacing={1} sx={{ mb: 2 }}>
              <Avatar
                sx={{ bgcolor: T.teal, width: 64, height: 64, fontSize: 26 }}
              >
                {name.charAt(0).toUpperCase()}
              </Avatar>
              <Typography
                variant="h6"
                fontWeight={700}
                textAlign="center"
                color="var(--rg-tealText)"
              >
                {name}
              </Typography>
              <Stack
                direction="row"
                gap={0.75}
                flexWrap="wrap"
                justifyContent="center"
              >
                {senderOrders.length > 0 && (
                  <Chip
                    size="small"
                    label="Sender"
                    sx={{
                      bgcolor: T.tealMid,
                      color: T.tealDark,
                      fontWeight: 700,
                    }}
                  />
                )}
                {receiverOrders.length > 0 && (
                  <Chip
                    size="small"
                    label="Receiver"
                    sx={{
                      bgcolor: T.orangeLight,
                      color: T.orangeDark,
                      fontWeight: 700,
                    }}
                  />
                )}
                {customer.status != null && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={customer.status ? "Active" : "Inactive"}
                    color={customer.status ? "success" : "default"}
                  />
                )}
              </Stack>
            </Stack>
            <Divider sx={{ mb: 2 }} />
            <Stack spacing={1.75}>
              <InfoRow
                icon={<BadgeOutlinedIcon />}
                label="Zoho ID"
                value={customer.zohoId}
              />
              <InfoRow
                icon={<EmailOutlinedIcon />}
                label="Email"
                value={customer.email}
              />
              <InfoRow
                icon={<PhoneOutlinedIcon />}
                label="Phone"
                value={customer.phone}
              />
              <InfoRow
                icon={<LocationOnOutlinedIcon />}
                label="Address"
                value={customer.address}
              />
              <InfoRow
                icon={<BadgeOutlinedIcon />}
                label="Emirates ID"
                value={customer.emiratesId}
              />
              <InfoRow
                icon={<BadgeOutlinedIcon />}
                label="CNIC"
                value={customer.cnic}
              />
              <InfoRow
                icon={<BadgeOutlinedIcon />}
                label="Passport"
                value={customer.passport}
              />
              <InfoRow
                icon={<NotesIcon />}
                label="Zoho Notes"
                value={customer.notes}
              />
            </Stack>
            {!customer.inCustomers && (
              <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
                This customer is not in the customers list yet. Name comes from
                the order.
              </Alert>
            )}
          </CardContent>
        </Card>

        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2.5 }}>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{
                "& .MuiTab-root": {
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: 14,
                  color: T.grey600,
                },
                "& .Mui-selected": { color: `${T.teal} !important` },
              }}
              TabIndicatorProps={{
                style: { backgroundColor: T.teal, height: 3 },
              }}
            >
              <Tab value="overview" label="Overview" />
              <Tab
                value="orders"
                label={`Orders (${senderOrders.length + receiverOrders.length})`}
              />
              {canViewJobDetails && (
                <Tab value="invoices" label={`Invoices (${invoices.length})`} />
              )}
              {canViewAdminTabs && <Tab value="kyc" label="KYC" />}
              {canViewAdminTabs && <Tab value="comments" label="Comments" />}
              {canViewAdminTabs && <Tab value="emails" label="Emails" />}
            </Tabs>
          </Box>

          {tab === "overview" && (
            <Stack spacing={3}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "repeat(2, 1fr)",
                    sm: "repeat(3, 1fr)",
                    xl: "repeat(5, 1fr)",
                  },
                  gap: 1.5,
                }}
              >
                <FinStatCard
                  color="#2563eb"
                  icon={<LocalShippingIcon />}
                  value={String(senderOrders.length)}
                  label="Orders as Sender"
                  sub="Sent"
                />
                <FinStatCard
                  color="#d97706"
                  icon={<LocalShippingIcon />}
                  value={String(receiverOrders.length)}
                  label="Orders as Receiver"
                  sub="Received"
                />
                {canViewJobDetails && (
                  <>
                    <FinStatCard
                      color="#7c3aed"
                      icon={<DescriptionOutlinedIcon />}
                      value={fmtAed(invoiced)}
                      label="Total Invoiced"
                      sub={`${live.length} Invoices`}
                    />
                    <FinStatCard
                      color="#16a34a"
                      icon={<AccountBalanceWalletOutlinedIcon />}
                      value={fmtAed(received)}
                      label="Total Received"
                      sub={`${live.filter((d) => docPaidAed(d) > 0).length} Receipts`}
                    />
                    <FinStatCard
                      color="#dc2626"
                      icon={<ReceiptLongOutlinedIcon />}
                      value={fmtAed(outstanding)}
                      label="Outstanding"
                      sub={`${live.filter((d) => docBalanceAed(d) > 0).length} Unpaid`}
                    />
                  </>
                )}
              </Box>

              {canViewJobDetails && missingRate > 0 && (
                <Alert severity="warning">
                  {missingRate} invoice{missingRate > 1 ? "s have" : " has"} no
                  exchange rate yet, so {missingRate > 1 ? "they are" : "it is"}{" "}
                  not in the AED totals.
                </Alert>
              )}

              <Box>
                <Typography
                  variant="subtitle1"
                  fontWeight={700}
                  sx={{ mb: 1.25 }}
                >
                  Recent Orders
                </Typography>
                <PartyOrdersTable
                  rows={recentOrders}
                  onOpen={openOrder}
                  onParty={openParty}
                  counterLabel="With"
                  showRole
                  paginate={false}
                />
              </Box>
            </Stack>
          )}

          {tab === "orders" && (
            <Stack spacing={2}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 1,
                }}
              >
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={ordersView}
                  onChange={(_, v) => v && setOrdersView(v)}
                >
                  <ToggleButton
                    value="sender"
                    sx={{ textTransform: "none", px: 2.5 }}
                  >
                    As Sender ({senderOrders.length})
                  </ToggleButton>
                  <ToggleButton
                    value="receiver"
                    sx={{ textTransform: "none", px: 2.5 }}
                  >
                    As Receiver ({receiverOrders.length})
                  </ToggleButton>
                </ToggleButtonGroup>
                <Typography variant="caption" color="text.secondary">
                  Click an order to open its full details.
                </Typography>
              </Box>
              <PartyOrdersTable
                rows={activeOrders}
                onOpen={openOrder}
                onParty={openParty}
                counterLabel={ordersView === "sender" ? "Receiver" : "Sender"}
                receiverExtras={ordersView === "receiver"}
              />
            </Stack>
          )}

          {tab === "kyc" && canViewAdminTabs && (
            <CustomerKycTab zohoId={zohoId} />
          )}
          {tab === "comments" && canViewAdminTabs && (
            <CustomerCommentsTab zohoId={zohoId} />
          )}
          {tab === "emails" && canViewAdminTabs && (
            <CustomerEmailsTab zohoId={zohoId} />
          )}

          {tab === "invoices" && canViewJobDetails && (
            <Stack spacing={2}>
              {invoicesError && <Alert severity="error">{invoicesError}</Alert>}
              <Typography variant="caption" color="text.secondary">
                Click a form number to collapse or expand. Void documents are
                excluded from totals. Data is read from the local database.
              </Typography>
              {invoicesLoading ? (
                <Box sx={{ py: 6, textAlign: "center" }}>
                  <CircularProgress size={28} sx={{ color: iconColor }} />
                </Box>
              ) : (
                <Box>
                  <DocTable
                    groups={groups}
                    kind="Invoice"
                    partyLabel="Customer"
                    partyKey="customer"
                    onPreview={openPreview}
                    previewingId={previewingId}
                    page={page}
                    rowsPerPage={rowsPerPage}
                    dueInRed
                    compact
                  />
                  <TablePagination
                    component="div"
                    rowsPerPageOptions={[10, 25, 50, 100]}
                    count={groups.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={(_, p) => setPage(p)}
                    onRowsPerPageChange={(e) => {
                      setRowsPerPage(parseInt(e.target.value, 10));
                      setPage(0);
                    }}
                    labelRowsPerPage="Orders per page"
                  />
                </Box>
              )}
            </Stack>
          )}
        </Box>
      </Box>

      <Dialog
        open={!!previewDoc}
        onClose={closePreview}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            bgcolor: T.teal,
            color: "#fff",
          }}
        >
          {previewDoc?.kind} {previewDoc?.doc?.number}
          <IconButton onClick={closePreview} sx={{ color: "#fff" }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        {previewDoc && (
          <Box
            component="iframe"
            src={previewDoc.url}
            title="Document preview"
            sx={{ border: 0, width: "100%", height: "75vh" }}
          />
        )}
      </Dialog>
    </Box>
  );
}
