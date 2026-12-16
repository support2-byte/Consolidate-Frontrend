import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  IconButton,
  Typography,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import CloseIcon from "@mui/icons-material/Close";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { api } from "../../libs/client";
import {
  orange,
  saveBlob,
  teal,
} from "../../utils/consignments/ConsignmentShared.helpers";
import {
  MANIFEST_TYPES,
  buildMergedManifestPdf,
} from "../../utils/consignments/bulkManifest";

export default function ManifestPrintDialog({ open, onClose, consignmentIds }) {
  const [types, setTypes] = useState(["manifest"]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!open) setProgress({ done: 0, total: 0 });
  }, [open]);

  const allSelected = types.length === MANIFEST_TYPES.length;

  const toggleType = (key) =>
    setTypes((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const toggleAll = () =>
    setTypes(allSelected ? [] : MANIFEST_TYPES.map((t) => t.key));

  const closePreview = () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  const handleClose = () => {
    if (busy) return;
    closePreview();
    onClose();
  };

  const handleGenerate = async () => {
    setBusy(true);
    try {
      const { blob, defs } = await buildMergedManifestPdf({
        ids: consignmentIds,
        types,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      setPreview({
        blob,
        url: URL.createObjectURL(blob),
        ids: consignmentIds,
        logTypes: defs.map((d) => d.logType),
      });
    } catch (err) {
      console.error("Bulk manifest failed:", err);
      toast.error(err.message || "Failed to generate manifests.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = () => {
    if (!preview) return;
    saveBlob(preview.blob, `manifests-${dayjs().format("YYYYMMDD-HHmm")}`);
    preview.ids.forEach((id) =>
      preview.logTypes.forEach((documentType) =>
        api
          .post(`/api/consignments/${id}/manifest-prints`, {
            document_type: documentType,
          })
          .catch(() => {}),
      ),
    );
  };

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
        <DialogTitle>Print Manifests</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {consignmentIds.length} consignment
            {consignmentIds.length === 1 ? "" : "s"} selected. Everything is
            combined into one PDF.
          </Typography>
          <FormGroup>
            <FormControlLabel
              control={
                <Checkbox
                  checked={allSelected}
                  indeterminate={types.length > 0 && !allSelected}
                  onChange={toggleAll}
                  disabled={busy}
                />
              }
              label="Select all"
            />
            {MANIFEST_TYPES.map((t) => (
              <FormControlLabel
                key={t.key}
                sx={{ ml: 2 }}
                control={
                  <Checkbox
                    checked={types.includes(t.key)}
                    onChange={() => toggleType(t.key)}
                    disabled={busy}
                  />
                }
                label={t.label}
              />
            ))}
          </FormGroup>
          {busy && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 2 }}>
              <CircularProgress size={18} />
              <Typography variant="body2">
                Generating {progress.done}/{progress.total}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={busy || types.length === 0 || consignmentIds.length === 0}
            sx={{ bgcolor: teal, "&:hover": { bgcolor: "#0a5a59" } }}
          >
            Generate
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(preview)}
        onClose={closePreview}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography fontWeight={700}>Manifests</Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<DownloadIcon />}
              onClick={handleDownload}
              sx={{ bgcolor: orange, "&:hover": { bgcolor: "#e65100" } }}
            >
              Download
            </Button>
            <IconButton onClick={closePreview}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          {preview && (
            <iframe
              title="manifest-preview"
              src={`${preview.url}#view=FitH`}
              style={{ width: "100%", height: "75vh", border: 0 }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
