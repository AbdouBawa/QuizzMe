"use client";

import { CORRECT_POINTS, HINT_COST, type Answer } from "@quizzme/quiz-core";
import { Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { PlayerAnswer } from "@/features/duel/types";
import type { QuizEntry } from "@/quiz/registry";
import type { OwnAnswerState } from "./own-answer";

export function answerText(entry: QuizEntry, answer: Answer, locale: string): string {
  return answer.kind === "choice" ? entry.itemLabel(answer.itemId, locale) : answer.text;
}

export function ResultLine(props: { name: string; text: string; result: PlayerAnswer | null }) {
  const t = useTranslations("Question");
  const { result } = props;
  const mark = result ? (result.correct ? "✓" : "✗") : "–";
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1 }}>
      <Typography>
        <b>{props.name}:</b> {mark} {result ? props.text : t("noAnswer")}
      </Typography>
      <Typography sx={{ fontWeight: 850, color: result?.correct ? "success.main" : "error.main" }}>
        {t("points", { points: result?.points ?? 0 })}
      </Typography>
    </Stack>
  );
}

/** "Correct!" and, next to it, how the points came about, e.g. "500 + 380 speed · Joker −200". */
function Verdict({ result, hintUsed }: { result: PlayerAnswer; hintUsed: boolean }) {
  const t = useTranslations("Question");
  const cost = hintUsed ? HINT_COST : 0;
  const speed = result.points + cost - CORRECT_POINTS;
  const parts = [
    t("pointsParts", { base: CORRECT_POINTS, speed }),
    ...(hintUsed ? [t("hintCost", { cost })] : []),
  ];
  return (
    <Stack
      direction="row"
      sx={{ justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 1 }}
    >
      <Typography sx={{ fontWeight: 850, color: result.correct ? "success.main" : "error.main" }}>
        {result.correct ? t("correct") : t("wrong")}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {result.correct ? parts.join(" · ") : null}
      </Typography>
    </Stack>
  );
}

export interface OwnSectionProps {
  readonly entry: QuizEntry;
  readonly own: OwnAnswerState;
  /** Whether the player used a joker in this round. */
  readonly hintUsed: boolean;
  readonly solutionId: string | null;
}

/** The own pick, or what it was worth once that may be shown. */
export function OwnSection(props: OwnSectionProps) {
  const t = useTranslations("Question");
  const locale = useLocale();
  const { entry, own, solutionId } = props;
  if (own.kind === "locked") {
    return (
      <Typography>{t("yourAnswer", { answer: answerText(entry, own.answer, locale) })}</Typography>
    );
  }
  const result = own.kind === "judged" ? own.result : null;
  return (
    <>
      {result ? <Verdict result={result} hintUsed={props.hintUsed} /> : null}
      {solutionId !== null && !result?.correct ? (
        <Typography>{t("solution", { name: entry.itemLabel(solutionId, locale) })}</Typography>
      ) : null}
      <ResultLine
        name={t("you")}
        text={result ? answerText(entry, result.answer, locale) : ""}
        result={result}
      />
    </>
  );
}
