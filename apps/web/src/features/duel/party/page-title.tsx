"use client";

import { Typography } from "@quizzme/ui";

/** As a ref: moves the focus once, when the page appears, and scrolls back up to it. */
function focusOnce(element: HTMLElement | null) {
  element?.focus();
}

/**
 * The heading of a page the player did not open themselves (the game started or ended). It gets
 * the focus, so keyboards and screen readers start at the new page.
 */
export function PageTitle({ children }: { children: string }) {
  return (
    <Typography
      ref={focusOnce}
      tabIndex={-1}
      variant="h2"
      component="h1"
      color="primary"
      sx={{ fontSize: "2rem", outline: "none", scrollMarginTop: "24px" }}
    >
      {children}
    </Typography>
  );
}
