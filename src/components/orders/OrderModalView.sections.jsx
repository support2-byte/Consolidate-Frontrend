import { TabPanel, SectionHeader, FieldGrid } from "./OrderModalView.parts";
import {
  Stack,
  Card,
  CardContent,
  Box,
  Paper,
  Typography,
  Chip,
  Select,
  MenuItem,
  Button,
  CircularProgress,
  DialogActions,
} from "@mui/material";
import { T } from "../../utils/orders/OrderModalView.helpers";
import DriveEtaIcon from "@mui/icons-material/DriveEta";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import InventoryIcon from "@mui/icons-material/Inventory";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import VisibilityIcon from "@mui/icons-material/Visibility";
import RichTextEditor from "../common/RichTextEditor";
import PaymentsIcon from "@mui/icons-material/Payments";
import SyncIcon from "@mui/icons-material/Sync";
import dayjs from "dayjs";
import EditIcon from "@mui/icons-material/Edit";

export const TransportTabPanel = ({
  renderCollections,
  renderDropOff,
  selectedOrder,
  tabValue,
}) => (
  <TabPanel value={tabValue} index={4}>
    <Stack spacing={3}>
      {selectedOrder.transport_type !== "Drop Off" && (
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2.5,
            border: `1px solid ${T.grey200}`,
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <SectionHeader
              icon={
                <DriveEtaIcon
                  sx={{
                    color: (t) =>
                      t.palette.mode === "dark" ? "#5eead4" : T.teal,
                    fontSize: 20,
                  }}
                />
              }
              title="Transport Details"
            />
            <FieldGrid
              cols={3}
              data={{
                "Transport Type": selectedOrder.transport_type,
                "Driver Name": selectedOrder.driver_name,
                "Driver Contact": selectedOrder.driver_contact,
                "Driver NIC": selectedOrder.driver_nic,
                "Pickup Location": selectedOrder.driver_pickup_location,
                "Truck Number": selectedOrder.truck_number,
                "Third Party Transport": selectedOrder.third_party_transport,
              }}
            />
          </CardContent>
        </Card>
      )}

      {selectedOrder.transport_type === "Drop Off" && (
        <Card
          variant="outlined"
          sx={{
            borderRadius: 2.5,
            border: `1px solid ${T.grey200}`,
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <SectionHeader
              icon={
                <LocalShippingIcon
                  sx={{
                    color: (t) =>
                      t.palette.mode === "dark" ? "#5eead4" : T.teal,
                    fontSize: 20,
                  }}
                />
              }
              title="Drop-Off Details"
            />
            {renderDropOff()}
          </CardContent>
        </Card>
      )}

      <Card
        variant="outlined"
        sx={{
          borderRadius: 2.5,
          border: `1px solid ${T.grey200}`,
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <SectionHeader
            icon={
              <InventoryIcon
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                  fontSize: 20,
                }}
              />
            }
            title="Collections"
          />
          {renderCollections()}
        </CardContent>
      </Card>
    </Stack>
  </TabPanel>
);

export const SentDocsTabPanel = ({
  allGatepasses,
  companies,
  handleOpenHbl,
  hblCompanyId,
  hblCustomText,
  hblLoading,
  isReadOnlyRole,
  renderFiles,
  renderSentDocs,
  selectedOrder,
  sentDocs,
  setHblCompanyId,
  setHblCustomText,
  tabValue,
}) => (
  <TabPanel value={tabValue} index={5}>
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          lg: "repeat(2, minmax(0, 1fr))",
        },
        gap: 2.5,
        alignItems: "start",
      }}
    >
      <Box sx={{ gridColumn: "1 / -1" }}>
        <Paper
          variant="outlined"
          sx={{ borderRadius: 2.5, overflow: "hidden" }}
        >
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              bgcolor: T.tealLight,
              borderBottom: `1px solid ${T.tealMid}`,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <DescriptionOutlinedIcon
              sx={{
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
                fontSize: 18,
              }}
            />
            <Typography fontWeight={700} color={T.tealDark}>
              Documents Sent
            </Typography>
            <Chip
              size="small"
              label={sentDocs.length}
              sx={{
                bgcolor: T.tealMid,
                color: T.tealDark,
                fontWeight: 700,
              }}
            />
          </Box>
          {renderSentDocs()}
        </Paper>
      </Box>
      <Box>
        <Paper
          variant="outlined"
          sx={{ borderRadius: 2.5, overflow: "hidden" }}
        >
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              bgcolor: T.tealLight,
              borderBottom: `1px solid ${T.tealMid}`,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <AttachFileIcon
              sx={{
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
                fontSize: 18,
              }}
            />
            <Typography fontWeight={700} color={T.tealDark}>
              Attachments
            </Typography>
            <Chip
              size="small"
              label={selectedOrder?.attachments?.length || 0}
              sx={{
                bgcolor: T.tealMid,
                color: T.tealDark,
                fontWeight: 700,
              }}
            />
          </Box>
          {renderFiles(selectedOrder?.attachments)}
        </Paper>
      </Box>
      <Box>
        <Paper
          variant="outlined"
          sx={{ borderRadius: 2.5, overflow: "hidden" }}
        >
          <Box
            sx={{
              px: 2.5,
              py: 1.5,
              bgcolor: T.tealLight,
              borderBottom: `1px solid ${T.tealMid}`,
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <AttachFileIcon
              sx={{
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
                fontSize: 18,
              }}
            />
            <Typography fontWeight={700} color={T.tealDark}>
              Gatepass
            </Typography>
            <Chip
              size="small"
              label={allGatepasses.length}
              sx={{
                bgcolor: T.tealMid,
                color: T.tealDark,
                fontWeight: 700,
              }}
            />
          </Box>
          {renderFiles(allGatepasses)}
        </Paper>
      </Box>
      {!isReadOnlyRole && (
        <Box sx={{ gridColumn: "1 / -1" }}>
          <Paper
            variant="outlined"
            sx={{ borderRadius: 2.5, overflow: "hidden" }}
          >
            <Box
              sx={{
                px: 2.5,
                py: 1.5,
                bgcolor: T.tealLight,
                borderBottom: `1px solid ${T.tealMid}`,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <PictureAsPdfIcon
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                  fontSize: 18,
                }}
              />
              <Typography fontWeight={700} color={T.tealDark}>
                House Bill of Lading (HBL)
              </Typography>
            </Box>
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ p: 2 }}
            >
              <Select
                size="small"
                displayEmpty
                value={hblCompanyId}
                onChange={(e) => setHblCompanyId(e.target.value)}
                sx={{ minWidth: 220 }}
              >
                <MenuItem value="" disabled>
                  Select company
                </MenuItem>
                {[...(companies || [])].reverse().map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.company}
                  </MenuItem>
                ))}
              </Select>
              <Button
                variant="outlined"
                size="small"
                disabled={!hblCompanyId || hblLoading}
                onClick={handleOpenHbl}
                startIcon={
                  hblLoading ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <VisibilityIcon />
                  )
                }
                sx={{
                  borderColor: T.teal,
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                }}
              >
                Preview
              </Button>
            </Stack>
            <Box sx={{ px: 2, pb: 2 }}>
              <RichTextEditor
                label="Custom text (optional)"
                helperText="Appears under the goods description, above the container list, on every page of the HBL"
                value={hblCustomText}
                onChange={setHblCustomText}
              />
            </Box>
          </Paper>
        </Box>
      )}
    </Box>
  </TabPanel>
);

export const FinanceTabPanel = ({
  financeTabIndex,
  handleSyncZoho,
  lastSync,
  renderJobDetails,
  syncingZoho,
  tabValue,
}) => (
  <TabPanel value={tabValue} index={financeTabIndex}>
    <Card
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        border: `1px solid ${T.grey200}`,
      }}
    >
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <SectionHeader
            icon={
              <PaymentsIcon
                sx={{
                  color: (t) =>
                    t.palette.mode === "dark" ? "#5eead4" : T.teal,
                  fontSize: 20,
                }}
              />
            }
            title="Finance"
          />
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 0.5,
            }}
          >
            <Button
              variant="outlined"
              size="small"
              onClick={handleSyncZoho}
              disabled={syncingZoho}
              startIcon={
                syncingZoho ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SyncIcon />
                )
              }
              sx={{
                borderColor: T.teal,
                color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
              }}
            >
              {syncingZoho ? "Syncing…" : "Sync Zoho"}
            </Button>
            <Typography variant="caption" color="text.secondary">
              Last synced:{" "}
              {lastSync
                ? `${dayjs(lastSync.at).format("MMM DD, YYYY hh:mm A")}${
                    lastSync.by ? ` by ${lastSync.by}` : ""
                  }`
                : "N/A"}
            </Typography>
          </Box>
        </Box>
        {renderJobDetails()}
      </CardContent>
    </Card>
  </TabPanel>
);

export const OrderModalActions = ({
  handleCloseModal,
  handleEdit,
  handleGeneratePDF,
  isGeneratingPDF,
  isReadOnlyRole,
  selectedOrder,
}) => (
  <DialogActions
    sx={{
      px: 3,
      py: 2,
      bgcolor: T.white,
      borderTop: `1px solid ${T.grey200}`,
      display: "flex",
      justifyContent: "flex-end",
      gap: 1.5,
      flexShrink: 0,
    }}
  >
    <Button
      onClick={handleCloseModal}
      variant="outlined"
      sx={{
        borderRadius: 2,
        borderColor: T.grey200,
        color: T.textSoft,
        "&:hover": { borderColor: T.grey600 },
      }}
    >
      Close
    </Button>
    {!isReadOnlyRole && (
      <>
        <Button
          onClick={handleGeneratePDF}
          variant="outlined"
          disabled={!selectedOrder || isGeneratingPDF}
          startIcon={
            isGeneratingPDF ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <PictureAsPdfIcon />
            )
          }
          sx={{
            borderRadius: 2,
            borderColor: T.teal,
            color: (t) => (t.palette.mode === "dark" ? "#5eead4" : T.teal),
            "&:hover": { bgcolor: T.tealLight, borderColor: T.tealDark },
          }}
        >
          {isGeneratingPDF ? "Generating…" : "Export PDF"}
        </Button>
        <Button
          onClick={() => handleEdit(selectedOrder?.id)}
          variant="contained"
          disabled={!selectedOrder}
          startIcon={<EditIcon />}
          sx={{
            borderRadius: 2,
            bgcolor: T.teal,
            "&:hover": { bgcolor: T.tealDark },
            boxShadow: "none",
          }}
        >
          Edit Order
        </Button>
      </>
    )}
  </DialogActions>
);
