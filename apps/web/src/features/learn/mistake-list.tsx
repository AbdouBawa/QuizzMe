"use client";

import { LEARNED_BOX, type ReviewItem } from "@quizzme/quiz-core";
import { Box, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { QuizEntry } from "@/quiz/registry";
import { VISUALLY_HIDDEN } from "@/quiz/visually-hidden";

const SHOWN = 10;
/** Correct answers from a fresh mistake to "learned". */
const STEPS = LEARNED_BOX - 1;

/** One bar per correct answer on the way to "learned". */
function Steps({ done }: { done: number }) {
  const t = useTranslations("Learn");
  return (
    <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0, position: "relative" }}>
      <Box component="span" sx={VISUALLY_HIDDEN}>
        {t("steps", { done, total: STEPS })}
      </Box>
      {Array.from({ length: STEPS }, (_, step) => (
        <Box
          key={step}
          sx={{
            width: 18,
            height: 8,
            borderRadius: 4,
            bgcolor: step < done ? "success.main" : "action.disabledBackground",
          }}
        />
      ))}
    </Stack>
  );
}

/** The open mistakes, most urgent first, with how far each one has come. */
export function MistakeList(props: { entry: QuizEntry; mistakes: readonly ReviewItem[] }) {
  const t = useTranslations("Learn");
  const locale = useLocale();
  const { entry, mistakes } = props;
  if (mistakes.length === 0) return null;
  const more = mistakes.length - SHOWN;
  return (
    <Paper elevation={0} component="section" sx={{ p: 2, display: "grid", gap: 1 }}>
      <Typography variant="subtitle2" component="h2" color="text.secondary">
        {t("yourMistakes")}
      </Typography>
      {mistakes.slice(0, SHOWN).map((item) => (
        <Stack
          key={item.itemId}
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <Typography sx={{ minWidth: 0 }}>{entry.itemLabel(item.itemId, locale)}</Typography>
          <Steps done={item.box - 1} />
        </Stack>
      ))}
      {more > 0 ? (
        <Typography color="text.secondary">{t("more", { count: more })}</Typography>
      ) : null}
    </Paper>
  );
}
