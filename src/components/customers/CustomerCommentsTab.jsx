import { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import { api } from "../../libs/client";

const fmt = (v) =>
  v
    ? new Date(v).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const initials = (s) =>
  String(s || "?")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

export default function CustomerCommentsTab({ zohoId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get(`/api/customers/${encodeURIComponent(zohoId)}/comments`)
      .then(({ data }) => active && setComments(data.comments || []))
      .catch(
        (err) =>
          active &&
          setError(err.response?.data?.message || "Failed to load comments."),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [zohoId]);

  const submit = async () => {
    const value = text.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      const { data } = await api.post(
        `/api/customers/${encodeURIComponent(zohoId)}/comments`,
        { comment: value },
      );
      setComments((prev) => [data.comment, ...prev]);
      setText("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add comment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
        <TextField
          fullWidth
          multiline
          minRows={2}
          maxRows={8}
          size="small"
          placeholder="Add a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit();
          }}
          inputProps={{ maxLength: 4000 }}
        />
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mt: 1 }}
        >
          <Typography variant="caption" color="text.secondary">
            Comments cannot be edited or deleted once posted.
          </Typography>
          <Button
            variant="contained"
            size="small"
            disabled={!text.trim() || saving}
            onClick={submit}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {saving ? "Adding..." : "Add Comment"}
          </Button>
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      {loading ? (
        <Box sx={{ py: 5, textAlign: "center" }}>
          <CircularProgress size={26} />
        </Box>
      ) : comments.length === 0 ? (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ py: 3, textAlign: "center" }}
        >
          No comments yet.
        </Typography>
      ) : (
        <Stack spacing={1.25}>
          {comments.map((c) => (
            <Paper
              key={c.id}
              variant="outlined"
              sx={{ p: 1.5, borderRadius: 2 }}
            >
              <Stack direction="row" spacing={1.25} alignItems="flex-start">
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    fontSize: 12,
                    bgcolor: "primary.main",
                  }}
                >
                  {initials(c.createdByName || c.createdByEmail)}
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="baseline"
                    flexWrap="wrap"
                    useFlexGap
                  >
                    <Typography variant="body2" fontWeight={700}>
                      {c.createdByName || c.createdByEmail || "Unknown"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {fmt(c.createdAt)}
                    </Typography>
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{
                      mt: 0.5,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}
                  >
                    {c.comment}
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
