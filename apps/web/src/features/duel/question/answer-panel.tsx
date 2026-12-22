"use client";

import { Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { QuizEntry } from "@/quiz/registry";
import type { RoundResult } from "@/features/duel/types";
import { ownAnswer, type OwnAnswerState } from "./own-answer";
import { OwnSection, ResultLine, answerText } from "./own-section";
import { ResultPanel } from "./result-panel";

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
  if (!ownAnswer(own) && !reveal) return null;
  const solutionId = own.kind === "judged" ? own.solutionId : (reveal?.itemId ?? null);
  return (
    <ResultPanel closed={reveal !== null} isLast={isLast} revealMs={revealMs} onNext={onNext}>
      <OwnSection entry={entry} own={own} hintUsed={hintUsed} solutionId={solutionId} />
      <OpponentSection entry={entry} reveal={reveal} name={opponentName} />
    </ResultPanel>
  );
}
