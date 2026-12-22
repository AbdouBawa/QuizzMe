"use client";

import { LEVELS, type Level } from "@quizzme/quiz-core";
import { Box, Button, Container, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { QuizEntry } from "@/quiz/registry";
import type { RoundResult, Scores } from "@/features/duel/types";
import { Link } from "@/i18n/navigation";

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
  /** Text of the main button (default: rematch). */
  readonly rematchLabel?: string;
  readonly onRematch: () => void;
}

type Outcome = "won" | "lost" | "draw";

function outcome(scores: Scores): Outcome {
  if (scores.me === scores.opponent) return "draw";
  return scores.me > scores.opponent ? "won" : "lost";
}

function LevelStats({ results }: { results: readonly RoundResult[] }) {
  const t = useTranslations("Result");
  const levels = useTranslations("Levels");
  const count = (level: Level, onlyCorrect: boolean) =>
    results.filter((r) => r.level === level && (!onlyCorrect || r.me?.correct === true)).length;
  return (
    <Paper elevation={0} sx={{ p: 2, display: "grid", gap: 0.75 }}>
      <Typography variant="subtitle2" component="h2" color="text.secondary">
        {t("byLevel")}
      </Typography>
      {LEVELS.filter((level) => count(level, false) > 0).map((level) => (
        <Stack key={level} direction="row" sx={{ justifyContent: "space-between" }}>
          <Typography>{levels(level)}</Typography>
          <Typography sx={{ fontWeight: 700 }}>
            {t("levelLine", { correct: count(level, true), total: count(level, false) })}
          </Typography>
        </Stack>
      ))}
    </Paper>
  );
}

function Missed({ entry, results }: { entry: QuizEntry; results: readonly RoundResult[] }) {
  const t = useTranslations("Result");
  const locale = useLocale();
  const missed = results.filter((r) => r.me?.correct !== true);
  return (
    <Paper elevation={0} sx={{ p: 2, display: "grid", gap: 0.75 }}>
      <Typography variant="subtitle2" component="h2" color="text.secondary">
        {t("missed")}
      </Typography>
      {missed.length === 0 ? <Typography>{t("noMissed")}</Typography> : null}
      {missed.map((r) => (
        <Typography key={r.index}>{entry.itemLabel(r.itemId, locale)}</Typography>
      ))}
      {missed.length > 0 ? (
        <Button
          component={Link}
          href={`/learn?quiz=${entry.definition.id}`}
          variant="contained"
          color="secondary"
          sx={{ minHeight: 48, mt: 1, justifySelf: "start" }}
        >
          {t("practice")}
        </Button>
      ) : null}
    </Paper>
  );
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
  rematchLabel,
  onRematch,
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
        <LevelStats results={results} />
        <Missed entry={entry} results={results} />
        <Button variant="contained" onClick={onRematch} sx={{ minHeight: 56, fontWeight: 800 }}>
          {rematchLabel ?? t("rematch")}
        </Button>
        <Button component={Link} href="/" variant="outlined" sx={{ minHeight: 56 }}>
          {t("home")}
        </Button>
      </Stack>
    </Container>
  );
}
