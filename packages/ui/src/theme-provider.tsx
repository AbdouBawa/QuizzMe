"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import rtlPlugin from "@mui/stylis-plugin-rtl";
import type { ReactNode } from "react";
import { prefixer } from "stylis";
import { themes, type Direction } from "./theme/theme";

// Right-to-left languages mirror every left/right style, so features write them only once.
const STYLE_CACHE = {
  ltr: { key: "mui" },
  rtl: { key: "muirtl", stylisPlugins: [prefixer, rtlPlugin] },
};

export interface QuizzMeThemeProviderProps {
  readonly direction: Direction;
  readonly children: ReactNode;
}

/** Styles and theme for the whole app, for the App Router of Next.js. */
export function QuizzMeThemeProvider({ direction, children }: QuizzMeThemeProviderProps) {
  return (
    <AppRouterCacheProvider key={direction} options={STYLE_CACHE[direction]}>
      <ThemeProvider theme={themes[direction]}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
