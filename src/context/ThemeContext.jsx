import { createContext, useContext, useState, useMemo } from "react";
import {
  createTheme,
  ThemeProvider as MuiThemeProvider,
} from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import GlobalStyles from "@mui/material/GlobalStyles";
import ResponsiveTables from "../components/common/ResponsiveTables";
import { mobileStyles } from "../constants/mobileStyles";

const ThemeContext = createContext(null);

const DARK = {
  bgDefault: "#0b1120",
  bgPaper: "#182235",
  bgElevated: "#1f2b42",
  bgChrome: "#0f172a",
  divider: "#2a3650",
  textPrimary: "#e8edf5",
  textSecondary: "#9aa8c0",
  textDisabled: "#5f6d86",
  scrollThumb: "#3b4a68",
  teal: "#2dd4bf",
};

const LIGHT = {
  bgDefault: "#f4f6f8",
  bgPaper: "#ffffff",
  bgElevated: "#ffffff",
  bgChrome: "#ffffff",
  divider: "#e5e7eb",
  textPrimary: "#111827",
  textSecondary: "#6b7280",
  textDisabled: "#9ca3af",
  scrollThumb: "#cbd5e1",
};

export function ThemeProvider({ children }) {
  const getInitialMode = () => {
    const saved = localStorage.getItem("themeMode");

    if (saved) return saved;

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  };

  const [mode, setMode] = useState(getInitialMode());

  const toggleTheme = () => {
    setMode((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("themeMode", next);
      return next;
    });
  };

  const theme = useMemo(() => {
    const isDark = mode === "dark";
    const c = isDark ? DARK : LIGHT;

    return createTheme({
      palette: {
        mode,

        primary: {
          main: "#f58220",
          light: "#ff9f4d",
          dark: "#d46d13",
          contrastText: "#fff",
        },

        secondary: {
          main: isDark ? "#14b8a6" : "#0f766e",
          contrastText: "#fff",
        },

        background: {
          default: c.bgDefault,
          paper: c.bgPaper,
        },

        text: {
          primary: c.textPrimary,
          secondary: c.textSecondary,
          disabled: c.textDisabled,
        },

        divider: c.divider,

        ...(isDark && {
          action: {
            active: "#c3cde0",
            hover: "rgba(148,163,184,0.10)",
            selected: "rgba(148,163,184,0.16)",
            disabled: "rgba(232,237,245,0.32)",
            disabledBackground: "rgba(148,163,184,0.12)",
            focus: "rgba(148,163,184,0.18)",
          },
        }),

        success: { main: isDark ? "#34a853" : "#2e7d32" },
        warning: { main: isDark ? "#f59e0b" : "#ed6c02" },
        error: { main: isDark ? "#ef5350" : "#d32f2f" },
        info: { main: isDark ? "#4aa3f0" : "#0288d1" },
      },

      shape: {
        borderRadius: 12,
      },

      typography: {
        fontFamily: "Roboto, Arial, sans-serif",

        h1: {
          fontWeight: 700,
          "@media (max-width:599.95px)": { fontSize: "2.6rem" },
        },
        h2: {
          fontWeight: 700,
          "@media (max-width:599.95px)": { fontSize: "2.2rem" },
        },
        h3: {
          fontWeight: 700,
          "@media (max-width:599.95px)": { fontSize: "1.9rem" },
        },
        h4: {
          fontWeight: 600,
          "@media (max-width:599.95px)": { fontSize: "1.55rem" },
        },
        h5: {
          fontWeight: 600,
          "@media (max-width:599.95px)": { fontSize: "1.3rem" },
        },
        h6: {
          fontWeight: 600,
          "@media (max-width:599.95px)": { fontSize: "1.1rem" },
        },

        button: {
          textTransform: "none",
          fontWeight: 600,
        },
      },

      components: {
        MuiCssBaseline: {
          styleOverrides: (theme) => ({
            ":root": {
              colorScheme: isDark ? "dark" : "light",
              "--rg-white": c.bgPaper,
              "--rg-grey50": isDark ? "#1c283d" : "#fafafa",
              "--rg-grey100": isDark ? "#212e46" : "#f5f5f5",
              "--rg-grey200": isDark ? "#2a3650" : "#eeeeee",
              "--rg-border": isDark ? "#2a3650" : "#e0e0e0",
              "--rg-tealLight": isDark ? "#173a42" : "#e8f5f4",
              "--rg-tealMid": isDark ? "#1c5256" : "#b2dfdb",
              "--rg-tealDark": isDark ? "#5eead4" : "#0a5250",
              "--rg-orangeLight": isDark ? "#352d2f" : "#fff3e0",
              "--rg-orangeMid": isDark ? "#4f3b30" : "#ffe0b2",
              "--rg-orangeDark": isDark ? "#fb923c" : "#e65100",
              "--rg-blueLight": isDark ? "#1b3150" : "#e3f2fd",
              "--rg-pageBg": isDark ? "#0f1729" : "#f5f5f5",
              "--rg-tealText": isDark ? "#5eead4" : "#0d6c6a",
              "--rg-text": isDark ? "#e8edf5" : "#1a1a2e",
              "--rg-textSoft": isDark ? "#9aa8c0" : "#555770",
            },

            body: {
              backgroundColor: theme.palette.background.default,
              color: theme.palette.text.primary,
            },

            html: {
              WebkitTextSizeAdjust: "100%",
              textSizeAdjust: "100%",
              WebkitTapHighlightColor: "transparent",
            },

            "button, [role='button'], a, input, select, textarea, label": {
              touchAction: "manipulation",
            },

            "@media (max-width:899.95px) and (pointer: coarse)": {
              "input:not([type='checkbox']):not([type='radio']), select, textarea":
                {
                  fontSize: "16px !important",
                },
            },

            "*::-webkit-scrollbar": {
              width: "8px",
              height: "8px",
            },

            "*::-webkit-scrollbar-track": {
              background: "transparent",
            },

            "*::-webkit-scrollbar-thumb": {
              background: c.scrollThumb,
              borderRadius: "10px",
            },

            "*::-webkit-scrollbar-thumb:hover": {
              background: isDark ? "#52648a" : "#94a3b8",
            },
          }),
        },

        MuiPaper: {
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundImage: "none",
              backgroundColor: theme.palette.background.paper,
            }),
          },
        },

        MuiCard: {
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundColor: theme.palette.background.paper,
              backgroundImage: "none",
              border: `1px solid ${theme.palette.divider}`,

              boxShadow: isDark
                ? "0 8px 24px rgba(2,6,23,0.45)"
                : "0 4px 12px rgba(0,0,0,0.08)",
            }),
          },
        },

        MuiDialog: {
          styleOverrides: {
            paper: ({ theme }) => ({
              backgroundColor: theme.palette.background.paper,
              backgroundImage: "none",
              border: isDark ? `1px solid ${theme.palette.divider}` : "none",

              [theme.breakpoints.down("sm")]: {
                minWidth: "0 !important",
                "&:not(.MuiDialog-paperWidthXs)": {
                  margin: 0,
                  width: "100% !important",
                  maxWidth: "100% !important",
                  height: "100% !important",
                  maxHeight: "100% !important",
                  borderRadius: "0 !important",
                  border: "none",
                },
                "&.MuiDialog-paperWidthXs": {
                  margin: 12,
                  width: "calc(100% - 24px)",
                  maxWidth: "calc(100% - 24px) !important",
                  maxHeight: "calc(100% - 24px)",
                },
              },
            }),
          },
        },

        MuiDialogTitle: {
          styleOverrides: {
            root: ({ theme }) => ({
              [theme.breakpoints.down("sm")]: {
                paddingLeft: 16,
                paddingRight: 16,
                paddingTop: 12,
                paddingBottom: 12,
                fontSize: "1.1rem",
                wordBreak: "break-word",
              },
            }),
          },
        },

        MuiDialogContent: {
          styleOverrides: {
            root: ({ theme }) => ({
              [theme.breakpoints.down("sm")]: {
                paddingLeft: 16,
                paddingRight: 16,
              },
            }),
          },
        },

        MuiDialogActions: {
          styleOverrides: {
            root: ({ theme }) => ({
              [theme.breakpoints.down("sm")]: {
                flexWrap: "wrap",
                gap: 8,
                paddingLeft: 16,
                paddingRight: 16,
                paddingBottom: "max(12px, env(safe-area-inset-bottom))",
                "& > :not(style) ~ :not(style)": { marginLeft: 0 },
              },
            }),
          },
        },

        MuiTabs: {
          styleOverrides: {
            scroller: ({ theme }) => ({
              [theme.breakpoints.down("md")]: {
                overflowX: "auto !important",
                scrollbarWidth: "none",
                WebkitOverflowScrolling: "touch",
                "&::-webkit-scrollbar": { display: "none" },
              },
            }),
          },
        },

        MuiToggleButtonGroup: {
          styleOverrides: {
            root: ({ theme }) => ({
              [theme.breakpoints.down("sm")]: {
                maxWidth: "100%",
                flexWrap: "wrap",
                "& .MuiToggleButton-root": {
                  flex: "1 0 auto",
                  whiteSpace: "nowrap",
                },
              },
            }),
          },
        },

        MuiTablePagination: {
          styleOverrides: {
            toolbar: ({ theme }) => ({
              [theme.breakpoints.down("sm")]: {
                flexWrap: "wrap",
                justifyContent: "center",
                paddingLeft: 8,
                paddingRight: 8,
                rowGap: 4,
              },
            }),
            spacer: ({ theme }) => ({
              [theme.breakpoints.down("sm")]: { display: "none" },
            }),
          },
        },

        MuiIconButton: {
          styleOverrides: {
            sizeSmall: {
              "@media (pointer: coarse)": {
                minWidth: 36,
                minHeight: 36,
              },
            },
          },
        },

        MuiMenu: {
          styleOverrides: {
            paper: ({ theme }) => ({
              backgroundColor: isDark
                ? c.bgElevated
                : theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
              boxShadow: isDark ? "0 12px 32px rgba(2,6,23,0.6)" : undefined,
            }),
          },
        },

        MuiPopover: {
          styleOverrides: {
            paper: ({ theme }) => ({
              backgroundColor: isDark
                ? c.bgElevated
                : theme.palette.background.paper,
              backgroundImage: "none",
            }),
          },
        },

        MuiAutocomplete: {
          styleOverrides: {
            paper: ({ theme }) => ({
              backgroundColor: isDark
                ? c.bgElevated
                : theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
            }),
          },
        },

        MuiTooltip: {
          styleOverrides: {
            tooltip: {
              backgroundColor: isDark ? "#2a3650" : "rgba(55,65,81,0.95)",
              color: "#f1f5f9",
              fontSize: 12,
              border: isDark ? "1px solid #3b4a68" : "none",
            },
            arrow: {
              color: isDark ? "#2a3650" : "rgba(55,65,81,0.95)",
            },
          },
        },

        MuiButton: {
          styleOverrides: {
            root: {
              borderRadius: 10,
              textTransform: "none",
              fontWeight: 600,
            },
          },
        },

        MuiOutlinedInput: {
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundColor: theme.palette.background.paper,
              color: theme.palette.text.primary,

              "& fieldset": {
                borderColor: theme.palette.divider,
              },

              "&:hover fieldset": {
                borderColor: theme.palette.primary.main,
              },

              "&.Mui-focused fieldset": {
                borderColor: theme.palette.primary.main,
              },

              "&.Mui-disabled": {
                backgroundColor: isDark ? "#141d30" : undefined,
              },
            }),

            input: ({ theme }) => ({
              color: theme.palette.text.primary,
              "&::placeholder": {
                color: theme.palette.text.secondary,
                opacity: 0.8,
              },
            }),
          },
        },

        MuiInputLabel: {
          styleOverrides: {
            root: ({ theme }) => ({
              color: theme.palette.text.secondary,
            }),
          },
        },

        MuiCheckbox: {
          styleOverrides: {
            root: ({ theme }) => ({
              color: isDark ? "#64748b" : undefined,
              "&.Mui-checked": { color: theme.palette.primary.main },
            }),
          },
        },

        MuiChip: {
          styleOverrides: {
            root: {
              fontWeight: 600,
            },
            outlined: ({ theme }) => ({
              borderColor: theme.palette.divider,
            }),
          },
        },

        MuiTab: {
          styleOverrides: {
            root: ({ theme }) => ({
              color: theme.palette.text.secondary,
              "&.Mui-selected": { color: theme.palette.primary.main },
            }),
          },
        },

        MuiTableContainer: {
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundColor: theme.palette.background.paper,
            }),
          },
        },

        MuiTableRow: {
          styleOverrides: {
            root: {
              "&.MuiTableRow-hover:hover": {
                backgroundColor: isDark ? "rgba(148,163,184,0.09)" : undefined,
              },
            },
          },
        },

        MuiTableCell: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderColor: theme.palette.divider,
              color: theme.palette.text.primary,
              [theme.breakpoints.down("sm")]: {
                paddingLeft: 10,
                paddingRight: 10,
              },
            }),

            head: {
              backgroundColor: isDark ? "#0f766e" : "#0f766e",
              color: "#fff",
              fontWeight: 700,
            },
          },
        },

        MuiDivider: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderColor: theme.palette.divider,
            }),
          },
        },

        MuiDrawer: {
          styleOverrides: {
            paper: ({ theme }) => ({
              backgroundColor: c.bgChrome,

              color: theme.palette.text.primary,

              borderRight: `1px solid ${theme.palette.divider}`,
            }),
          },
        },

        MuiAppBar: {
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundColor: c.bgChrome,

              color: theme.palette.text.primary,
            }),
          },
        },

        MuiListItemButton: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderRadius: 10,

              "&.Mui-selected": {
                backgroundColor: theme.palette.primary.main,
                color: "#fff",
              },

              "&.Mui-selected:hover": {
                backgroundColor: theme.palette.primary.dark,
              },
            }),
          },
        },
      },
    });
  }, [mode]);

  return (
    <ThemeContext.Provider
      value={{
        mode,
        toggleTheme,
      }}
    >
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        <GlobalStyles styles={mobileStyles} />
        <ResponsiveTables />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
}

export const useThemeContext = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useThemeContext must be used within ThemeProvider");
  }

  return context;
};
