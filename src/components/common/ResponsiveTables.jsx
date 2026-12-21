import { useEffect } from "react";

const TABLES = "table.MuiTable-root:not([data-stack='off'])";
const CONTROLS = "input, button, [role='button'], .MuiTableSortLabel-root";
const WIDE_CONTROLS =
  "input:not([type='checkbox']):not([type='radio']):not([type='hidden']), textarea, [role='combobox'], .MuiLinearProgress-root, .MuiAvatar-root, table";
const LONG_TEXT = 22;

const setFlag = (node, name, value) => {
  if (value === false || value === null || value === "") {
    if (node.hasAttribute(name)) node.removeAttribute(name);
    return;
  }
  const next = value === true ? "" : value;
  if (node.getAttribute(name) !== next) node.setAttribute(name, next);
};

const readHeaders = (head) => {
  const grid = [];
  Array.from(head.rows).forEach((row, rowIndex) => {
    grid[rowIndex] ||= [];
    let column = 0;
    Array.from(row.cells).forEach((cell) => {
      while (grid[rowIndex][column] !== undefined) column += 1;
      const text = cell.innerText.replace(/\s+/g, " ").trim();
      for (let r = 0; r < cell.rowSpan; r += 1) {
        grid[rowIndex + r] ||= [];
        for (let c = 0; c < cell.colSpan; c += 1) {
          grid[rowIndex + r][column + c] = text;
        }
      }
      column += cell.colSpan;
    });
  });
  const width = Math.max(0, ...grid.map((row) => row.length));
  return Array.from({ length: width }, (_, column) =>
    [...new Set(grid.map((row) => row[column]).filter(Boolean))].join(" · "),
  );
};

const enhance = (table) => {
  const head = table.tHead;
  if (!head || !head.rows.length) return;

  const headers = readHeaders(head);
  setFlag(table, "data-stacked", true);

  let headControls = false;
  Array.from(head.rows).forEach((row) => {
    let rowControls = false;
    Array.from(row.cells).forEach((cell) => {
      const interactive = Boolean(cell.querySelector(CONTROLS));
      setFlag(cell, "data-interactive", interactive);
      setFlag(
        cell,
        "data-label",
        interactive && !cell.innerText.trim() ? "Select all" : "",
      );
      rowControls ||= interactive;
    });
    setFlag(row, "data-interactive", rowControls);
    headControls ||= rowControls;
  });
  setFlag(head, "data-interactive", headControls);

  const sections = [...table.tBodies, table.tFoot].filter(Boolean);
  sections.forEach((section) => {
    Array.from(section.rows).forEach((row) => {
      const single = row.cells.length === 1;
      let column = 0;
      Array.from(row.cells).forEach((cell) => {
        const span = cell.colSpan;
        const label = single || span > 1 ? "" : headers[column] || "";
        column += span;
        const text = cell.textContent.trim();
        const empty = !text && !cell.firstElementChild;
        const full =
          single ||
          span > 1 ||
          !label ||
          /^actions?$/i.test(label) ||
          text.length > LONG_TEXT ||
          Boolean(cell.querySelector(WIDE_CONTROLS));
        setFlag(cell, "data-label", label);
        setFlag(cell, "data-empty", empty);
        setFlag(cell, "data-full", full);
      });
    });
  });
};

export default function ResponsiveTables() {
  useEffect(() => {
    let frame = 0;

    const run = () => {
      frame = 0;
      document.querySelectorAll(TABLES).forEach(enhance);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    schedule();

    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
