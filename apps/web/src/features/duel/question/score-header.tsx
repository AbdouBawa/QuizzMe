"use client";

import { Box, Chip, LinearProgress, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { DifficultyId, Scores } from "@/features/duel/types";

const DIFFICULTY_CHIP: Readonly<Record<DifficultyId, { bgcolor: string; color: string }>> = {
  easy: { bgcolor: "secondary.light", color: "text.primary" },
  medium: { bgcolor: "warning.main", color: "text.primary" },
  hard: { bgcolor: "error.light", color: "text.primary" },
};

export interface ScoreHeaderProps {
  readonly round: number;
  readonly total: number;
  /** Difficulty chosen in the setup. */
  readonly difficulty: DifficultyId;
  readonly scores: Scores;
  readonly opponentName: string;
  readonly timeLeftMs: number;
  readonly limitMs: number;
}

function PlayerCard({ name, score, mine }: { name: string; score: number; mine: boolean }) {
  return (
    <Box
      sx={{
        bgcolor: mine ? "secondary.light" : "error.light",
        borderRadius: mine ? "24px 8px 8px 24px" : "8px 24px 24px 8px",
        px: 2,
        py: 1,
      }}
    >
      <Typography variant="body2">{name}</Typography>
      <Typography sx={{ fontSize: 24, fontWeight: 850, fontVariationSettings: '"wdth" 120' }}>
        {score}
      </Typography>
    </Box>
  );
}

/** Round counter, difficulty, both scores and the countdown. */
export function ScoreHeader(props: ScoreHeaderProps) {
  const t = useTranslations("Question");
  const levels = useTranslations("Levels");
  const seconds = Math.ceil(props.timeLeftMs / 1000);
  const percent = props.limitMs > 0 ? (props.timeLeftMs / props.limitMs) * 100 : 0;
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
        <Typography sx={{ fontWeight: 700 }}>
          {t("progress", { round: props.round, total: props.total })}
        </Typography>
        <Chip
          label={levels(props.difficulty)}
          sx={{ fontWeight: 700, ...DIFFICULTY_CHIP[props.difficulty] }}
        />
      </Stack>
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.25 }}>
        <PlayerCard name={t("you")} score={props.scores.me} mine />
        <PlayerCard name={props.opponentName} score={props.scores.opponent} mine={false} />
      </Box>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
        <LinearProgress
          variant="determinate"
          value={percent}
          color={seconds <= 3 ? "error" : "secondary"}
          aria-label={t("timeLeft")}
          sx={{ flex: 1, height: 8, borderRadius: 4 }}
        />
        <Typography variant="body2" sx={{ width: 36, textAlign: "right", fontWeight: 600 }}>
          {seconds}
        </Typography>
      </Stack>
    </Stack>
  );
}
