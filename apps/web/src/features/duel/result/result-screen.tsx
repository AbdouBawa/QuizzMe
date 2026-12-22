"use client";

import { Box, Button, Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { QuizEntry } from "@/quiz/registry";
import type { RoundResult, Scores } from "@/features/duel/types";
import { Link } from "@/i18n/navigation";
import { LevelStats, Missed } from "./round-review";

export interface ResultScreenProps {
  readonly entry: QuizEntry;
  readonly results: readonly RoundResult[];
  /** Points from the questions. */
  readonly scores: Scores;
  /** Extra points for jokers that were not used; they count for the result. */
  readonly hintBonus: Scores;
  readonly opponentName: string;
  /** The player gave up: always a loss, marked as given up. */
  readonly forfeited?: boolean;
  /** The opponent gave up: always a win, whatever the score. */
  readonly opponentForfeited?: boolean;
  /** The main action, right below the result so it is in view without scrolling. */
  readonly rematch: ReactNode;
  /** One more way on, above "home". */
  readonly otherDuel?: ReactNode;
}

type Outcome = "won" | "lost" | "draw";

function outcome(scores: Scores): Outcome {
  if (scores.me === scores.opponent) return "draw";
  return scores.me > scores.opponent ? "won" : "lost";
}

/** End of a duel: who won, totals, correct answers per level and what to practice. */
export function ResultScreen({
  entry,
  results,
  scores,
  hintBonus,
  opponentName,
  forfeited = false,
  opponentForfeited = false,
  rematch,
  otherDuel,
}: ResultScreenProps) {
  const t = useTranslations("Result");
  const q = useTranslations("Question");
  const total: Scores = {
    me: scores.me + hintBonus.me,
    opponent: scores.opponent + hintBonus.opponent,
  };
  const byForfeit = opponentForfeited ? "won" : outcome(total);
  const result = forfeited ? "lost" : byForfeit;
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2.5}>
        <Box
          sx={{
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: "48px 48px 48px 16px",
            p: 3,
            textAlign: "center",
          }}
        >
          <Typography variant="h1" sx={{ fontSize: "2.5rem" }}>
            {t(result)}
          </Typography>
          {forfeited ? <Typography>{t("forfeited")}</Typography> : null}
          {opponentForfeited ? (
            <Typography>{t("opponentForfeited", { name: opponentName })}</Typography>
          ) : null}
          <Typography
            sx={{ fontSize: "2rem", fontWeight: 850, fontVariationSettings: '"wdth" 120' }}
          >
            {t("score", { me: total.me, opponent: total.opponent })}
          </Typography>
          <Typography>
            {q("you")} · {opponentName}
          </Typography>
          {hintBonus.me + hintBonus.opponent > 0 ? (
            <Typography variant="body2" sx={{ mt: 1 }}>
              {t("hintBonus", {
                me: hintBonus.me,
                name: opponentName,
                opponent: hintBonus.opponent,
              })}
            </Typography>
          ) : null}
        </Box>
        {rematch}
        <LevelStats results={results} />
        <Missed entry={entry} results={results} />
        {otherDuel}
        <Button component={Link} href="/" variant="outlined" sx={{ minHeight: 56 }}>
          {t("home")}
        </Button>
      </Stack>
    </Container>
  );
}
