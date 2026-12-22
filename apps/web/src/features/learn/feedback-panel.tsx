"use client";

import { Button, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef } from "react";
import type { QuizEntry } from "@/quiz/registry";
import type { Feedback } from "./use-practice";

export interface FeedbackPanelProps {
  readonly entry: QuizEntry;
  readonly feedback: Feedback;
  readonly solutionId: string;
  readonly onNext: () => void;
}

/** Right or wrong and the solution. The player goes on when ready. */
export function FeedbackPanel({ entry, feedback, solutionId, onNext }: FeedbackPanelProps) {
  const t = useTranslations("Learn");
  const q = useTranslations("Question");
  const locale = useLocale();
  const { correct, answer } = feedback;
  const nextButton = useRef<HTMLButtonElement>(null);
  const textId = useId();
  // The button that was pressed is gone or locked; Enter goes on, and screen readers read the text.
  useEffect(() => {
    nextButton.current?.focus();
  }, []);
  const verdict = answer === null ? t("rememberThis") : q(correct ? "correct" : "wrong");
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "stretch" }}>
      <Paper
        elevation={0}
        id={textId}
        sx={{ flex: 1, minWidth: 0, px: 2, py: 1, display: "grid", alignContent: "center" }}
      >
        <Typography sx={{ fontWeight: 850, color: correct ? "success.main" : "error.main" }}>
          {verdict}
        </Typography>
        <Typography>{q("solution", { name: entry.itemLabel(solutionId, locale) })}</Typography>
        {correct ? null : (
          <Typography variant="caption" color="text.secondary">
            {t("comesBack")}
          </Typography>
        )}
      </Paper>
      <Button
        ref={nextButton}
        aria-describedby={textId}
        variant="contained"
        onClick={onNext}
        sx={{ minHeight: 56, px: 3, fontWeight: 800 }}
      >
        {q("next")}
      </Button>
    </Stack>
  );
}
