import { createTheme } from "@mui/material/styles";
import { colors } from "./colors";

// The app sets this CSS variable on <html> via next/font (Roboto Flex).
const fontFamily = "var(--font-roboto-flex), system-ui, sans-serif";
const springEasing = "cubic-bezier(.34,1.56,.64,1)";

export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: colors.petrol, contrastText: colors.lime },
    secondary: { main: colors.teal, light: colors.tealLight, contrastText: colors.card },
    error: { main: colors.coral, light: colors.coralLight },
    warning: { main: colors.amber },
    background: { default: colors.sand, paper: colors.card },
    text: { primary: colors.text, secondary: colors.textMuted },
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily,
    h1: { fontWeight: 900, fontStretch: "125%" },
    h2: { fontWeight: 800, fontStretch: "115%" },
    button: { fontWeight: 700, textTransform: "none" },
  },
  transitions: { easing: { easeOut: springEasing } },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 9999, minHeight: 48 },
      },
    },
  },
});
