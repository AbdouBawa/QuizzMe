"use client";

import { Typography, type TypographyProps } from "@quizzme/ui";
import { useEffect, useRef } from "react";

/**
 * The heading of a new question or screen. It takes the focus, because the button that led here is
 * gone: the keyboard goes on from here and screen readers read it out.
 */
export function FocusedHeading(props: TypographyProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return <Typography component="h1" {...props} ref={ref} tabIndex={-1} />;
}
