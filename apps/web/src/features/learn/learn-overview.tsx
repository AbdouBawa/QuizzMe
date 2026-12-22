"use client";

import { dueMistakes, openMistakes } from "@quizzme/quiz-core";
import { Button, Container, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useProgress } from "@/progress/use-progress";
import { getQuizEntry, isQuizId, QUIZ_IDS, type QuizId } from "@/quiz/registry";
import { FocusedHeading } from "./focused-heading";
import { KnownByLevel } from "./known-by-level";
import { MistakeList } from "./mistake-list";
import { Patterns } from "./patterns";
import type { PracticeKind } from "./practice-plan";
import { StartCard } from "./start-card";

export interface LearnOverviewProps {
  readonly quizId: QuizId;
  /** Back from practising: the heading takes the focus, because the button for it is gone. */
  readonly returned: boolean;
  readonly onQuiz: (quizId: QuizId) => void;
  readonly onStart: (kind: PracticeKind) => void;
}

function QuizChoice({ quizId, onQuiz }: Pick<LearnOverviewProps, "quizId" | "onQuiz">) {
  const t = useTranslations("Setup");
  const quizzes = useTranslations("Quizzes");
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      color="primary"
      value={quizId}
      aria-label={t("chooseQuiz")}
      onChange={(_event, value: unknown) => {
        if (typeof value === "string" && isQuizId(value)) onQuiz(value);
      }}
    >
      {QUIZ_IDS.map((id) => (
        <ToggleButton key={id} value={id} sx={{ minHeight: 48 }}>
          {quizzes(id)}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** What waits to be practised, which mistakes repeat, and how much is known already. */
export function LearnOverview({ quizId, returned, onQuiz, onStart }: LearnOverviewProps) {
  const t = useTranslations("Learn");
  const setup = useTranslations("Setup");
  const progress = useProgress();
  const [now] = useState(() => Date.now());
  const entry = getQuizEntry(quizId);
  const pool = entry.definition.items;
  const known = new Set(pool.map((item) => item.id));
  const items = progress.items.filter((item) => item.quizId === quizId && known.has(item.itemId));
  const open = openMistakes(items);
  const Title = returned ? FocusedHeading : Typography;

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2.5}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <Title
            variant="h2"
            component="h1"
            color="primary"
            sx={{ fontSize: "2rem", outline: "none" }}
          >
            {t("title")}
          </Title>
          <Button component={Link} href="/" variant="text">
            {setup("back")}
          </Button>
        </Stack>
        <QuizChoice quizId={quizId} onQuiz={onQuiz} />
        <StartCard
          due={dueMistakes(items, now).length}
          open={open.length}
          unseen={pool.length - items.length}
          onStart={onStart}
        />
        <Patterns entry={entry} items={items} />
        <MistakeList entry={entry} mistakes={open} />
        <KnownByLevel pool={pool} items={items} />
      </Stack>
    </Container>
  );
}
