"use client";

import { LEVELS, type Level } from "@quizzme/quiz-core";
import { Button, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { QuizEntry } from "@/quiz/registry";

/** A played round, as far as the own answer is concerned. */
export interface ReviewedRound {
  readonly index: number;
  readonly itemId: string;
  readonly level: Level;
  readonly me: { readonly correct: boolean } | null;
}

/** Correct answers per level. */
export function LevelStats({ results }: { results: readonly ReviewedRound[] }) {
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

/** The own mistakes, with the way to practise them. */
export function Missed({
  entry,
  results,
}: {
  entry: QuizEntry;
  results: readonly ReviewedRound[];
}) {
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
