"use client";

import { Box, Chip, LinearProgress, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { DifficultyId } from "@/features/duel/types";

const DIFFICULTY_CHIP: Readonly<Record<DifficultyId, { bgcolor: string; color: string }>> = {
  easy: { bgcolor: "secondary.light", color: "text.primary" },
  medium: { bgcolor: "warning.main", color: "text.primary" },
  hard: { bgcolor: "error.light", color: "text.primary" },
};

export interface RoundLineProps {
  readonly round: number;
  readonly total: number;
  /** Difficulty chosen in the setup. */
  readonly difficulty: DifficultyId;
  /** Shown at the end of the line. */
  readonly action?: ReactNode;
}

/** Which question this is, the difficulty, and the way out. */
export function RoundLine(props: RoundLineProps) {
  const t = useTranslations("Question");
  const levels = useTranslations("Levels");
  return (
    <Stack direction="row" sx={{ alignItems: "center", gap: 1.25 }}>
      <Typography sx={{ fontWeight: 700 }}>
        {t("progress", { round: props.round, total: props.total })}
      </Typography>
      <Chip
        label={levels(props.difficulty)}
        size="small"
        sx={{ fontWeight: 700, ...DIFFICULTY_CHIP[props.difficulty] }}
      />
      <Box sx={{ ml: "auto" }}>{props.action}</Box>
    </Stack>
  );
}

export interface TimeBarProps {
  readonly timeLeftMs: number;
  readonly limitMs: number;
}

/** The countdown of the round, as a bar and in seconds. */
export function TimeBar({ timeLeftMs, limitMs }: TimeBarProps) {
  const t = useTranslations("Question");
  const seconds = Math.ceil(timeLeftMs / 1000);
  const percent = limitMs > 0 ? (timeLeftMs / limitMs) * 100 : 0;
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
      <LinearProgress
        variant="determinate"
        value={percent}
        color={seconds <= 3 ? "error" : "secondary"}
        aria-label={t("timeLeft")}
        sx={{ flex: 1, height: 12, borderRadius: 6 }}
      />
      <Typography
        sx={{
          width: 32,
          textAlign: "right",
          fontWeight: 850,
          fontSize: "1.25rem",
          color: seconds <= 3 ? "error.main" : "text.primary",
        }}
      >
        {seconds}
      </Typography>
    </Stack>
  );
}
