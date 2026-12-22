"use client";

import { Box, Chip, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { Scores } from "@/features/duel/types";
import { RoundLine, TimeBar, type RoundLineProps, type TimeBarProps } from "./round-status";

export interface ScoreHeaderProps extends RoundLineProps, TimeBarProps {
  readonly scores: Scores;
  readonly opponentName: string;
  /** Who took a hint in the current round. */
  readonly hints: { readonly me: boolean; readonly opponent: boolean };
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
  return (
    <Stack spacing={1}>
      <RoundLine {...props} />
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.25 }}>
        <PlayerCard name={t("you")} score={props.scores.me} mine hintUsed={props.hints.me} />
        <PlayerCard
          name={props.opponentName}
          score={props.scores.opponent}
          mine={false}
          hintUsed={props.hints.opponent}
        />
      </Box>
      <TimeBar timeLeftMs={props.timeLeftMs} limitMs={props.limitMs} />
    </Stack>
  );
}
