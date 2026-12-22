"use client";

import { isLearned, LEVELS, type QuizItem, type ReviewItem } from "@quizzme/quiz-core";
import { Box, LinearProgress, Paper, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";

/** How much of the quiz is known already, per level. */
export function KnownByLevel(props: { pool: readonly QuizItem[]; items: readonly ReviewItem[] }) {
  const t = useTranslations("Learn");
  const levels = useTranslations("Levels");
  const result = useTranslations("Result");
  const learned = new Set(props.items.filter((item) => isLearned(item)).map((i) => i.itemId));
  return (
    <Paper elevation={0} component="section" sx={{ p: 2, display: "grid", gap: 1.25 }}>
      <Typography variant="subtitle2" component="h2" color="text.secondary">
        {t("known")}
      </Typography>
      {LEVELS.map((level) => {
        const all = props.pool.filter((item) => item.level === level);
        const correct = all.filter((item) => learned.has(item.id)).length;
        return (
          <Box key={level}>
            <Stack direction="row" sx={{ justifyContent: "space-between" }}>
              <Typography>{levels(level)}</Typography>
              <Typography sx={{ fontWeight: 700 }}>
                {result("levelLine", { correct, total: all.length })}
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={all.length === 0 ? 0 : (correct / all.length) * 100}
              aria-label={levels(level)}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </Box>
        );
      })}
    </Paper>
  );
}
