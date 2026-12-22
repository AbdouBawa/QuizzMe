"use client";

import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";
import type { ReactNode } from "react";
import { SHAPES, type ShapeName } from "../theme/shapes";

const spin = keyframes({ to: { transform: "rotate(360deg)" } });

export interface ExpressiveShapeProps {
  readonly shape: ShapeName;
  /** Width and height in px, one value or one per breakpoint. */
  readonly size: number | Partial<Record<"xs" | "sm" | "md", number>>;
  /** Theme palette path, e.g. "error.light". */
  readonly bgcolor: string;
  readonly color?: string;
  /** Turns slowly; stands still when the system asks for less motion. */
  readonly spinning?: boolean;
  readonly children?: ReactNode;
}

/** The one place for the Material 3 Expressive shapes, which MUI does not have. Decorative only. */
export function ExpressiveShape({
  shape,
  size,
  bgcolor,
  color = "text.primary",
  spinning = false,
  children,
}: ExpressiveShapeProps) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        bgcolor,
        color,
        clipPath: SHAPES[shape],
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        ...(spinning && {
          animation: `${spin} 24s linear infinite`,
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }),
      }}
    >
      {children}
    </Box>
  );
}
