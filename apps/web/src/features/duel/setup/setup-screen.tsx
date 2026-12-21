"use client";

import { DUEL_DEFAULTS } from "@quizzme/quiz-core";
import { Button, Chip, Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { DuelSettings } from "@/features/duel/types";
import { Link } from "@/i18n/navigation";
import { DifficultyCards } from "./difficulty-cards";
import { QuizTiles } from "./quiz-tiles";

export interface SetupScreenProps {
  readonly initial: DuelSettings;
  readonly onStart: (settings: DuelSettings) => void;
}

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

/** Pick a quiz and a difficulty, then play. Length and round time are fixed (DUEL_DEFAULTS). */
export function SetupScreen({ initial, onStart }: SetupScreenProps) {
  const t = useTranslations("Setup");
  const [settings, setSettings] = useState(initial);
  const update = (patch: Partial<DuelSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  };

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="h2" component="h1" color="primary" sx={{ fontSize: "2rem" }}>
            {t("title")}
          </Typography>
          <Button component={Link} href="/" variant="text">
            {t("back")}
          </Button>
        </Stack>
        <Stack spacing={1.5}>
          <SectionTitle>{t("chooseQuiz")}</SectionTitle>
          <QuizTiles
            value={settings.quizId}
            onChange={(quizId) => {
              update({ quizId });
            }}
          />
        </Stack>
        <Stack spacing={1.5}>
          <SectionTitle>{t("difficulty")}</SectionTitle>
          <DifficultyCards
            value={settings.difficulty}
            onChange={(difficulty) => {
              update({ difficulty });
            }}
          />
        </Stack>
        <Typography color="text.secondary" sx={{ textAlign: "center" }}>
          {t("rules", { count: DUEL_DEFAULTS.questionCount, seconds: DUEL_DEFAULTS.roundSeconds })}
        </Typography>
        <Stack spacing={1.5}>
          <Button
            variant="contained"
            size="large"
            onClick={() => {
              onStart(settings);
            }}
            sx={{ minHeight: 60, fontWeight: 850, fontSize: "1.15rem" }}
          >
            {t("playBot")}
          </Button>
          <Button variant="outlined" size="large" disabled sx={{ minHeight: 56, gap: 1 }}>
            {t("inviteFriend")}
            <Chip size="small" label={t("soon")} />
          </Button>
        </Stack>
      </Stack>
    </Container>
  );
}
