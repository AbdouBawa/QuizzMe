"use client";

import { CORRECT_POINTS, type Answer } from "@quizzme/quiz-core";
import { Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { QuizEntry } from "@/features/duel/registry";
import type { PlayerAnswer, RoundResult } from "@/features/duel/types";
import { NextButton } from "./next-button";
import { ownAnswer, type OwnAnswerState } from "./own-answer";

export interface AnswerPanelProps {
  readonly entry: QuizEntry;
  readonly own: OwnAnswerState;
  readonly reveal: RoundResult | null;
  readonly opponentName: string;
  /** Whether the player used a joker in this round. */
  readonly hintUsed: boolean;
  readonly isLast: boolean;
  /** Time until the next question starts by itself. */
  readonly revealMs: number;
  readonly onNext: () => void;
}

function answerText(entry: QuizEntry, answer: Answer, locale: string): string {
  return answer.kind === "choice" ? entry.itemLabel(answer.itemId, locale) : answer.text;
}

function ResultLine(props: { name: string; text: string; result: PlayerAnswer | null }) {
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

/** "Correct!" and, next to it, how the points came about (a joker takes none away). */
function Verdict({ result, hintUsed }: { result: PlayerAnswer; hintUsed: boolean }) {
  const t = useTranslations("Question");
  const parts = [
    ...(result.correct
      ? [t("pointsParts", { base: CORRECT_POINTS, speed: result.points - CORRECT_POINTS })]
      : []),
    ...(hintUsed ? [t("hintCost")] : []),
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
        {parts.join(" · ")}
      </Typography>
    </Stack>
  );
}

interface OwnSectionProps extends Pick<AnswerPanelProps, "entry" | "own" | "hintUsed"> {
  readonly solutionId: string | null;
}

function OwnSection(props: OwnSectionProps) {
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

function OpponentSection(props: { entry: QuizEntry; reveal: RoundResult | null; name: string }) {
  const t = useTranslations("Question");
  const locale = useLocale();
  const opponent = props.reveal?.opponent ?? null;
  if (!props.reveal) {
    return (
      <Typography color="text.secondary">{t("opponentAnswering", { name: props.name })}</Typography>
    );
  }
  return (
    <ResultLine
      name={props.name}
      text={opponent ? answerText(props.entry, opponent.answer, locale) : ""}
      result={opponent}
    />
  );
}

/** Own result (as soon as it may be shown), then the opponent's answer and the next button. */
export function AnswerPanel({
  entry,
  own,
  reveal,
  opponentName,
  hintUsed,
  isLast,
  revealMs,
  onNext,
}: AnswerPanelProps) {
  const t = useTranslations("Question");
  if (!ownAnswer(own) && !reveal) return null;
  const solutionId = own.kind === "judged" ? own.solutionId : (reveal?.itemId ?? null);
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "stretch" }}>
      <Paper
        elevation={0}
        aria-live="polite"
        sx={{ flex: 1, minWidth: 0, px: 2, py: 1, display: "grid", alignContent: "center" }}
      >
        <OwnSection entry={entry} own={own} hintUsed={hintUsed} solutionId={solutionId} />
        <OpponentSection entry={entry} reveal={reveal} name={opponentName} />
      </Paper>
      {reveal ? (
        <NextButton
          label={isLast ? t("toResult") : t("next")}
          durationMs={revealMs}
          onNext={onNext}
        />
      ) : null}
    </Stack>
  );
}
