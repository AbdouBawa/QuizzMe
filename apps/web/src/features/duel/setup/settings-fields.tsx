"use client";

import { Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { DuelSettings } from "@/features/duel/types";
import { DifficultyCards } from "./difficulty-cards";
import { QuizTiles } from "./quiz-tiles";

function SectionTitle({ children }: { children: string }) {
  return (
    <Typography
      component="h2"
      sx={{ fontWeight: 850, fontSize: "1.25rem", fontVariationSettings: '"wdth" 115' }}
    >
      {children}
    </Typography>
  );
}

export interface SettingsFieldsProps {
  readonly value: DuelSettings;
  readonly onChange: (settings: DuelSettings) => void;
}

/** Quiz and difficulty of a duel, against the bot or a friend. */
export function SettingsFields({ value, onChange }: SettingsFieldsProps) {
  const t = useTranslations("Setup");
  return (
    <>
      <Stack spacing={1.5}>
        <SectionTitle>{t("chooseQuiz")}</SectionTitle>
        <QuizTiles
          value={value.quizId}
          onChange={(quizId) => {
            onChange({ ...value, quizId });
          }}
        />
      </Stack>
      <Stack spacing={1.5}>
        <SectionTitle>{t("difficulty")}</SectionTitle>
        <DifficultyCards
          value={value.difficulty}
          onChange={(difficulty) => {
            onChange({ ...value, difficulty });
          }}
        />
      </Stack>
    </>
  );
}
