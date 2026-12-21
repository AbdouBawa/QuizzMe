"use client";

import type { Answer, PublicQuestion } from "@quizzme/quiz-core";
import { Container, Paper, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { QuizEntry } from "@/features/duel/registry";
import type { DifficultyId, RoundResult, Scores } from "@/features/duel/types";
import { AnswerPanel } from "./answer-panel";
import { ChoiceOptions } from "./choice-options";
import { ownAnswer, ownAnswerFromReveal, type OwnAnswerState } from "./own-answer";
import { ScoreHeader } from "./score-header";
import { TypeAnswer } from "./type-answer";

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
  readonly onAnswer: (answer: Answer) => void;
  readonly onNext: () => void;
}

export function QuestionScreen(props: QuestionScreenProps) {
  const t = useTranslations("Question");
  const { entry, question, reveal } = props;
  const own = reveal ? ownAnswerFromReveal(reveal) : props.own;
  const answer = ownAnswer(own);
  const locked = answer !== null || reveal !== null;
  const solutionId = own.kind === "judged" ? own.solutionId : (reveal?.itemId ?? null);
  const Prompt = entry.Prompt;

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 2 }}>
      <Stack spacing={2}>
        <ScoreHeader
          round={props.round}
          total={props.total}
          difficulty={props.difficulty}
          scores={props.scores}
          opponentName={props.opponentName}
          timeLeftMs={reveal ? 0 : props.timeLeftMs}
          limitMs={props.limitMs}
        />
        <Paper elevation={0} sx={{ p: 2, borderRadius: "36px 36px 36px 12px" }}>
          <Prompt question={question} label={t("flagLabel")} />
        </Paper>
        <Typography variant="h2" component="h1" sx={{ fontSize: "1.5rem", textAlign: "center" }}>
          {t("prompt")}
        </Typography>
        {question.options ? (
          <ChoiceOptions
            entry={entry}
            options={question.options}
            picked={answer?.kind === "choice" ? answer.itemId : null}
            solutionId={solutionId}
            disabled={locked}
            onPick={(itemId) => {
              props.onAnswer({ kind: "choice", itemId });
            }}
          />
        ) : (
          <TypeAnswer
            key={question.index}
            entry={entry}
            disabled={locked}
            onSubmit={(text) => {
              props.onAnswer({ kind: "text", text });
            }}
          />
        )}
        <AnswerPanel
          entry={entry}
          own={own}
          reveal={reveal}
          opponentName={props.opponentName}
          isLast={props.round >= props.total}
          onNext={props.onNext}
        />
      </Stack>
    </Container>
  );
}
