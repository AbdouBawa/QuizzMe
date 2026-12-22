"use client";

import { DUEL_CONFIG, type Answer, type Hint, type PublicQuestion } from "@quizzme/quiz-core";
import type { QuizEntry } from "@/quiz/registry";
import type { DifficultyId, RoundResult, Scores } from "@/features/duel/types";
import { AnswerPanel } from "./answer-panel";
import { GiveUp } from "./give-up";
import { ownAnswer, ownAnswerFromReveal, type OwnAnswerState } from "./own-answer";
import { QuestionFrame } from "./question-frame";
import { ScoreHeader } from "./score-header";

/** Purely presentational: the same screen serves the local bot duel and the online duel. */
export interface QuestionScreenProps {
  readonly entry: QuizEntry;
  readonly question: PublicQuestion;
  readonly round: number;
  readonly total: number;
  /** Difficulty chosen in the setup (not the level of this item). */
  readonly difficulty: DifficultyId;
  readonly timeLeftMs: number;
  readonly limitMs: number;
  readonly scores: Scores;
  readonly opponentName: string;
  /** Own answer while the round is open: "judged" in bot mode, "locked" online (see OwnAnswerState). */
  readonly own: OwnAnswerState;
  /** Set after the round closed: solution and both answers. */
  readonly reveal: RoundResult | null;
  /** The own hint of this round, if taken. */
  readonly hint: Hint | null;
  /** Hints that may still be taken in this duel. */
  readonly hintsLeft: number;
  readonly opponentHintUsed: boolean;
  readonly onHint: () => void;
  readonly onAnswer: (answer: Answer) => void;
  /** Time until the next question starts by itself (default: the full reveal pause). */
  readonly revealMsLeft?: number;
  readonly onNext: () => void;
  /** Give up the duel (after the player confirmed). */
  readonly onForfeit: () => void;
}

export function QuestionScreen(props: QuestionScreenProps) {
  const { entry, reveal } = props;
  const own = reveal ? ownAnswerFromReveal(reveal) : props.own;
  const answer = ownAnswer(own);
  return (
    <QuestionFrame
      entry={entry}
      question={props.question}
      answer={answer}
      solutionId={own.kind === "judged" ? own.solutionId : (reveal?.itemId ?? null)}
      locked={answer !== null || reveal !== null}
      hint={props.hint}
      hintsLeft={props.hintsLeft}
      timeLeftMs={props.timeLeftMs}
      onHint={props.onHint}
      onAnswer={props.onAnswer}
      header={
        <ScoreHeader
          round={props.round}
          total={props.total}
          difficulty={props.difficulty}
          scores={props.scores}
          opponentName={props.opponentName}
          hints={{ me: props.hint !== null, opponent: props.opponentHintUsed }}
          timeLeftMs={reveal ? 0 : props.timeLeftMs}
          limitMs={props.limitMs}
          action={<GiveUp onForfeit={props.onForfeit} />}
        />
      }
      panel={
        <AnswerPanel
          entry={entry}
          own={own}
          reveal={reveal}
          opponentName={props.opponentName}
          hintUsed={props.hint !== null}
          isLast={props.round >= props.total}
          revealMs={props.revealMsLeft ?? DUEL_CONFIG.revealMs}
          onNext={props.onNext}
        />
      }
    />
  );
}
