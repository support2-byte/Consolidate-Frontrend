import { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import Stack from "../../components/documents/Stack";
import { toast } from "react-toastify";
import { documentTemplatesApi as api } from "../../Utlis/documentTemplates";
import TemplateEditor from "../../components/documents/TemplateEditor";

const msg = (e) =>
  e?.response?.data?.error || e?.message || "Something went wrong";

export default function DocumentTemplatesPage() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      setRows(
        await api.list({
          search: search || undefined,
          category: category || undefined,
        }),
      );
    } catch (e) {
      toast.error(msg(e));
    }
  }, [search, category]);

  useEffect(() => {
    api
      .meta()
      .then(setMeta)
      .catch((e) => toast.error(msg(e)));
  }, []);
  useEffect(() => {
    api
      .companies()
      .then((c) => setCompanies(Array.isArray(c) ? c : c?.data || []))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!editing) load();
  }, [editing, load]);

  if (editing && meta)
    return (
      <TemplateEditor
        id={editing === "new" ? null : editing}
        meta={meta}
        companies={companies}
        onClose={() => setEditing(null)}
        onOpen={setEditing}
      />
    );

  const toggle = async (t) => {
    try {
      await api.update(t.id, { status: !t.status });
      load();
    } catch (e) {
      toast.error(msg(e));
    }
  };
  const dup = async (t) => {
    try {
      const n = await api.duplicate(t.id);
      toast.success("Duplicated");
      setEditing(n.id);
    } catch (e) {
      toast.error(msg(e));
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5" sx={{ flex: 1 }}>
          Document templates
        </Typography>
        <TextField
          size="small"
          placeholder="Search…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <TextField
          size="small"
          select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">All</MenuItem>
          {(meta?.categories || []).map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </TextField>
        <Button variant="contained" onClick={() => setEditing("new")}>
          New template
        </Button>
      </Stack>
      <Paper variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Companies</TableCell>
              <TableCell>Signers</TableCell>
              <TableCell>Version</TableCell>
              <TableCell>Active</TableCell>
              <TableCell align="right" />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((t) => (
              <TableRow key={t.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {t.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.category}
                    {t.family ? ` · family: ${t.family}` : ""}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={t.company_mode}
                    color={t.company_mode === "dynamic" ? "primary" : "default"}
                    sx={{ mr: 0.5 }}
                  />
                  <Chip
                    size="small"
                    variant="outlined"
                    label={t.requires_order ? "needs order" : "standalone"}
                  />
                </TableCell>
                <TableCell>
                  {t.company_mode === "static"
                    ? "—"
                    : t.company_scope === "all"
                      ? "All companies"
                      : (t.company_ids || [])
                          .map(
                            (id) =>
                              companies.find((c) => String(c.id) === String(id))
                                ?.company || id,
                          )
                          .join(", ")}
                </TableCell>
                <TableCell>
                  {(t.signer_roles || []).join(" + ") || "—"}
                  {t.signer_roles?.length > 1 ? ` (${t.completion_rule})` : ""}
                </TableCell>
                <TableCell>
                  {t.current_version ? (
                    `v${t.current_version}`
                  ) : (
                    <Chip size="small" label="draft only" color="warning" />
                  )}
                </TableCell>
                <TableCell>
                  <Switch
                    size="small"
                    checked={!!t.status}
                    onChange={() => toggle(t)}
                  />
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="Edit">
                    <Button size="small" onClick={() => setEditing(t.id)}>
                      Edit
                    </Button>
                  </Tooltip>
                  <Tooltip title="Duplicate">
                    <Button size="small" onClick={() => dup(t)}>
                      Duplicate
                    </Button>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={7}>
                  <Typography
                    align="center"
                    color="text.secondary"
                    sx={{ py: 4 }}
                  >
                    No templates yet
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
