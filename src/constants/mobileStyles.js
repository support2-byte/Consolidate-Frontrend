const STACKED = "table.MuiTable-root[data-stacked]";
const ROW = `${STACKED} > tbody > tr, ${STACKED} > tfoot > tr`;
const CELL = `${STACKED} > tbody > tr > td, ${STACKED} > tbody > tr > th, ${STACKED} > tfoot > tr > td, ${STACKED} > tfoot > tr > th`;

export const mobileStyles = (theme) => ({
  "@media screen and (max-width:599.95px)": {
    body: {
      overflowWrap: "break-word",
    },

    ".MuiModal-root:not(.MuiDialog-root):not(.MuiPopover-root):not(.MuiDrawer-root) > .MuiBox-root":
      {
        top: "0 !important",
        left: "0 !important",
        transform: "none !important",
        width: "100% !important",
        maxWidth: "100% !important",
        height: "100dvh !important",
        maxHeight: "100dvh !important",
        boxSizing: "border-box",
        overflow: "auto",
        borderRadius: "0 !important",
        padding: "16px !important",
        paddingBottom: "max(16px, env(safe-area-inset-bottom)) !important",
      },

    ".MuiTooltip-popper .MuiTooltip-tooltip": {
      maxWidth: "calc(100vw - 16px) !important",
      "& .MuiPaper-root": {
        maxWidth: "calc(100vw - 32px)",
        boxSizing: "border-box",
        overflowX: "auto",
      },
    },

    ".MuiTableContainer-root:has(table[data-stacked])": {
      maxHeight: "none !important",
      height: "auto !important",
      overflow: "visible !important",
      border: "0 !important",
      boxShadow: "none !important",
      background: "transparent !important",
    },

    [STACKED]: {
      display: "block",
      width: "100% !important",
      minWidth: "0 !important",
      maxWidth: "100% !important",
    },

    [`${STACKED} > colgroup`]: { display: "none" },

    [`${STACKED} > tbody, ${STACKED} > tfoot, ${STACKED} > thead`]: {
      display: "block",
      width: "100%",
    },

    [`${STACKED} > thead:not([data-interactive])`]: { display: "none" },

    [`${STACKED} > thead > tr`]: { display: "none" },

    [`${STACKED} > thead > tr[data-interactive]`]: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 8,
    },

    [`${STACKED} > thead > tr > th`]: { display: "none" },

    [`${STACKED} > thead > tr > th[data-interactive]`]: {
      display: "flex",
      alignItems: "center",
      width: "auto !important",
      minWidth: "0 !important",
      height: "auto !important",
      position: "static !important",
      padding: "4px 10px !important",
      border: "0 !important",
      borderRadius: 8,
      whiteSpace: "nowrap",
      backgroundColor: "#0f766e !important",
      color: "#fff !important",
      "& .MuiCheckbox-root, & .MuiTableSortLabel-root, & .MuiTableSortLabel-icon":
        { color: "#fff !important" },
    },

    [`${STACKED} > thead > tr > th[data-label]::after`]: {
      content: "attr(data-label)",
      marginLeft: 4,
    },

    [ROW]: {
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gridAutoFlow: "row dense",
      alignContent: "start",
      height: "auto !important",
      marginBottom: 10,
      padding: "6px 4px",
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 12,
      overflow: "hidden",
    },

    [`${STACKED} > tbody > tr:has(> td:only-child > .MuiCollapse-hidden), ${STACKED} > tbody > tr:has(> td:only-child[data-empty])`]: {
      display: "none",
    },

    [CELL]: {
      display: "block",
      boxSizing: "border-box",
      width: "auto !important",
      minWidth: "0 !important",
      maxWidth: "100% !important",
      height: "auto !important",
      position: "static !important",
      padding: "5px 8px !important",
      border: "0 !important",
      textAlign: "left !important",
      whiteSpace: "normal !important",
      overflowWrap: "anywhere",
      "& .MuiTypography-noWrap": { whiteSpace: "normal" },
      "& > .MuiBox-root, & > .MuiStack-root": {
        maxWidth: "100% !important",
        flexWrap: "wrap",
        justifyContent: "flex-start",
      },
    },

    [`${STACKED} td[data-full], ${STACKED} th[data-full]`]: {
      gridColumn: "1 / -1",
    },

    [`${STACKED} td[data-empty], ${STACKED} th[data-empty]`]: {
      display: "none",
    },

    [`${STACKED} > tbody > tr > [data-label]::before, ${STACKED} > tfoot > tr > [data-label]::before`]:
      {
        content: "attr(data-label)",
        display: "block",
        marginBottom: 2,
        fontSize: "0.7rem",
        lineHeight: 1.2,
        fontWeight: 500,
        color: theme.palette.text.secondary,
        textTransform: "none",
        letterSpacing: 0,
      },
  },
});
