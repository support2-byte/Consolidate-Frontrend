import { useMemo } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import { Box, FormHelperText, Typography } from "@mui/material";

const MODULES = {
  toolbar: [
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ align: [] }],
    [{ color: [] }, { background: [] }],
    ["link", "clean"],
  ],
};
const FORMATS = [
  "bold",
  "italic",
  "underline",
  "strike",
  "list",
  "bullet",
  "align",
  "color",
  "background",
  "link",
];

/**
 * Same editor as the blog (React Quill), sized for dialogs.
 * Value is HTML; the HBL/MBL generators sanitize it before printing.
 */
export default function RichTextEditor({
  label,
  value,
  onChange,
  helperText,
  placeholder,
  disabled = false,
  minHeight = 120,
}) {
  const modules = useMemo(() => MODULES, []);
  return (
    <Box
      sx={{
        width: "100%",
        "& .ql-toolbar": {
          borderRadius: "8px 8px 0 0",
          display: "flex",
          flexWrap: "wrap",
          borderColor: "divider",
        },
        "& .ql-container": {
          borderRadius: "0 0 8px 8px",
          borderColor: "divider",
          fontSize: 14,
        },
        "& .ql-editor": { minHeight, maxHeight: 260, overflowY: "auto" },
        opacity: disabled ? 0.6 : 1,
        pointerEvents: disabled ? "none" : "auto",
      }}
    >
      {label && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ mb: 0.5, display: "block" }}
        >
          {label}
        </Typography>
      )}
      <ReactQuill
        theme="snow"
        value={value || ""}
        onChange={(html) => onChange(html === "<p><br></p>" ? "" : html)}
        modules={modules}
        formats={FORMATS}
        placeholder={placeholder}
        readOnly={disabled}
      />
      {helperText && <FormHelperText>{helperText}</FormHelperText>}
    </Box>
  );
}
