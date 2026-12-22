"use client";

import { Paper, Stack } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { NextButton } from "./next-button";

export interface ResultPanelProps {
  readonly children: ReactNode;
  /** The round is closed: the next button appears and counts down. */
  readonly closed: boolean;
  readonly isLast: boolean;
  /** Time until the next question starts by itself. */
  readonly revealMs: number;
  readonly onNext: () => void;
}

/** What is known about the round, read out when it changes, and the button to go on. */
export function ResultPanel({ children, closed, isLast, revealMs, onNext }: ResultPanelProps) {
  const t = useTranslations("Question");
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "stretch" }}>
      <Paper
        elevation={0}
        aria-live="polite"
        sx={{ flex: 1, minWidth: 0, px: 2, py: 1, display: "grid", alignContent: "center" }}
      >
        {children}
      </Paper>
      {closed ? (
        <NextButton
          label={isLast ? t("toResult") : t("next")}
          durationMs={revealMs}
          onNext={onNext}
        />
      ) : null}
    </Stack>
  );
}
