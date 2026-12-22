"use client";

import { Box, Chip, LinearProgress, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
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
  /** Who took a hint in the current round. */
  readonly hints: { readonly me: boolean; readonly opponent: boolean };
  readonly timeLeftMs: number;
  readonly limitMs: number;
  /** Shown at the right end of the top line. */
  readonly action?: ReactNode;
}

interface PlayerCardProps {
  readonly name: string;
  readonly score: number;
  readonly mine: boolean;
  readonly hintUsed: boolean;
}

function PlayerCard({ name, score, mine, hintUsed }: PlayerCardProps) {
  const t = useTranslations("Question");
  return (
    <Box
      sx={{
        bgcolor: mine ? "secondary.light" : "error.light",
        borderRadius: mine ? "24px 8px 8px 24px" : "8px 24px 24px 8px",
        px: 2,
        py: 0.5,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 700 }}>
          {name}
        </Typography>
        {/* The own hint is announced by the hint button. */}
        <Box aria-live={mine ? "off" : "polite"}>
          {hintUsed ? <Chip size="small" label={t("hintBadge")} data-hint-badge /> : null}
        </Box>
      </Stack>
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
    <Stack spacing={1}>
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
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.25 }}>
        <PlayerCard name={t("you")} score={props.scores.me} mine hintUsed={props.hints.me} />
        <PlayerCard
          name={props.opponentName}
          score={props.scores.opponent}
          mine={false}
          hintUsed={props.hints.opponent}
        />
      </Box>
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
    </Stack>
  );
}
