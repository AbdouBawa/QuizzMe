import { createTheme, type Theme, type ThemeOptions } from "@mui/material/styles";
import { colors } from "./colors";

// The app sets this CSS variable on <html> via next/font (Roboto Flex).
const fontFamily = "var(--font-roboto-flex), var(--font-arabic, system-ui), system-ui, sans-serif";
const springEasing = "cubic-bezier(.34,1.56,.64,1)";

export type Direction = "ltr" | "rtl";

const baseTheme: ThemeOptions = {
  cssVariables: true,
  palette: {
    primary: { main: colors.petrol, contrastText: colors.lime },
    secondary: { main: colors.teal, light: colors.tealLight, contrastText: colors.card },
    error: { main: colors.coral, light: colors.coralLight },
    success: { main: colors.success },
    info: { main: colors.lime, contrastText: colors.petrol },
    warning: { main: colors.amber },
    background: { default: colors.sand, paper: colors.card },
    text: { primary: colors.text, secondary: colors.textMuted },
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily,
    // Width via the variable-font axis: font-stretch is deprecated (renamed font-width in CSS Fonts 4).
    h1: { fontWeight: 900, fontVariationSettings: '"wdth" 125' },
    h2: { fontWeight: 800, fontVariationSettings: '"wdth" 115' },
    button: { fontWeight: 700, textTransform: "none" },
  },
  transitions: { easing: { easeOut: springEasing } },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Extra space between letters would tear the joined Arabic letters apart.
        "[lang=ar] *": { letterSpacing: "0 !important" },
        // Arabic has dots and marks far above and below the line; tight headings would overlap.
        "[lang=ar] h1": { lineHeight: "1.35 !important" },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 9999, minHeight: 48 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: { minHeight: 48, fontWeight: 700, textTransform: "none" },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: 24 },
      },
    },
  },
};

/** One theme per reading direction; everything else is the same. */
export const themes: Readonly<Record<Direction, Theme>> = {
  ltr: createTheme(baseTheme),
  rtl: createTheme({ ...baseTheme, direction: "rtl" }),
};
