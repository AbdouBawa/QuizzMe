"use client";

import { Stack, Typography } from "@quizzme/ui";
import type { ReactNode } from "react";

export interface StickyActionsProps {
  readonly error: string | null;
  readonly children: ReactNode;
}

/** The main action of a page that may be longer than the screen. The outline hides what is beside. */
export function StickyActions({ error, children }: StickyActionsProps) {
  return (
    <Stack
      spacing={1}
      sx={{
        position: "sticky",
        bottom: 0,
        zIndex: 1,
        py: 1.5,
        bgcolor: "background.default",
        outline: "8px solid",
        outlineColor: "background.default",
      }}
    >
      {error === null ? null : (
        <Typography role="alert" color="error" sx={{ textAlign: "center" }}>
          {error}
        </Typography>
      )}
      {children}
    </Stack>
  );
}
