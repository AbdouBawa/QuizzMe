"use client";

import { Box, Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createAutoAdvance, type AutoAdvance } from "./auto-advance";

export interface NextButtonProps {
  readonly label: string;
  readonly durationMs: number;
  readonly onNext: () => void;
}

/**
 * "Weiter" that doubles as the reveal timer: the pill fills from left to right and advances on
 * its own when full; a click skips the wait. With reduced motion it shows the seconds instead.
 */
export function NextButton({ label, durationMs, onNext }: NextButtonProps) {
  const t = useTranslations("Question");
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<AutoAdvance | null>(null);
  const [seconds, setSeconds] = useState(Math.ceil(durationMs / 1000));

  useEffect(() => {
    ref.current?.focus();
    const advance = createAutoAdvance(durationMs, onNext);
    timer.current = advance;
    const startedAt = Date.now();
    const countdown = setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((durationMs - (Date.now() - startedAt)) / 1000)));
    }, 250);
    return () => {
      advance.cancel();
      clearInterval(countdown);
    };
  }, [durationMs, onNext]);

  return (
    <Button
      ref={ref}
      variant="contained"
      disableRipple
      aria-label={label}
      onClick={() => {
        timer.current?.skip();
      }}
      sx={{
        minHeight: 56,
        fontWeight: 800,
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        "@keyframes quizzme-fill": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          zIndex: -1,
          bgcolor: "secondary.main",
          transformOrigin: "left center",
          animation: `quizzme-fill ${String(durationMs)}ms linear forwards`,
        },
        "@media (prefers-reduced-motion: reduce)": {
          "&::before": { animation: "none", transform: "scaleX(0)" },
        },
      }}
    >
      {label}
      <Box
        component="span"
        aria-hidden
        sx={{
          display: "none",
          ml: 0.75,
          "@media (prefers-reduced-motion: reduce)": { display: "inline" },
        }}
      >
        {t("countdown", { seconds })}
      </Box>
    </Button>
  );
}
