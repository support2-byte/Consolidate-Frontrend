import XLSX from "xlsx-js-style";

const BORDER = { style: "thin", color: { rgb: "D9DEE3" } };
const ALL_BORDERS = {
  top: BORDER,
  bottom: BORDER,
  left: BORDER,
  right: BORDER,
};

const TITLE_STYLE = {
  font: { bold: true, sz: 14, color: { rgb: "0D6C6A" } },
};
const SUB_STYLE = { font: { sz: 10, color: { rgb: "666666" } } };
const HEAD_STYLE = {
  font: { bold: true, color: { rgb: "FFFFFF" } },
  fill: { fgColor: { rgb: "0D6C6A" } },
  alignment: { horizontal: "center", vertical: "center", wrapText: true },
  border: ALL_BORDERS,
};
const CELL_STYLE = {
  alignment: { vertical: "center", wrapText: true },
  border: ALL_BORDERS,
};

const widthOf = (rows, col, header) =>
  Math.min(
    48,
    Math.max(
      String(header).length + 2,
      ...rows.map((r) => String(r[col] ?? "").length + 2),
    ),
  );

export const buildSheet = ({ title, subtitle, headers, rows }) => {
  const ws = XLSX.utils.aoa_to_sheet([
    [title],
    [subtitle],
    [],
    headers,
    ...rows,
  ]);
  const last = Math.max(headers.length - 1, 0);

  ws["!cols"] = headers.map((h, c) => ({ wch: widthOf(rows, c, h) }));
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: last } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: last } },
  ];
  ws["!rows"] = [{ hpt: 24 }, { hpt: 16 }, { hpt: 6 }, { hpt: 24 }];
  if (rows.length) {
    ws["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: 3, c: 0 },
        e: { r: 3 + rows.length, c: last },
      }),
    };
  }

  ws.A1.s = TITLE_STYLE;
  ws.A2.s = SUB_STYLE;
  headers.forEach((_, c) => {
    ws[XLSX.utils.encode_cell({ r: 3, c })].s = HEAD_STYLE;
  });
  rows.forEach((_, i) => {
    headers.forEach((__, c) => {
      const cell = ws[XLSX.utils.encode_cell({ r: 4 + i, c })];
      if (cell) cell.s = CELL_STYLE;
    });
  });
  return ws;
};

export const downloadWorkbook = (fileName, sheets) => {
  const wb = XLSX.utils.book_new();
  sheets.forEach(({ name, ...def }) =>
    XLSX.utils.book_append_sheet(wb, buildSheet(def), name.slice(0, 31)),
  );
  XLSX.writeFile(wb, fileName);
};
