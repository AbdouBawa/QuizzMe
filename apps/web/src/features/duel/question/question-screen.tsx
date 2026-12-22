"use client";

import { DUEL_CONFIG, type Answer, type Hint, type PublicQuestion } from "@quizzme/quiz-core";
import { Box, Container, Paper, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { QuizEntry } from "@/quiz/registry";
import type { DifficultyId, RoundResult, Scores } from "@/features/duel/types";
import { AnswerPanel } from "./answer-panel";
import { ChoiceOptions } from "@/quiz/choice-options";
import { GiveUp } from "./give-up";
import { HintButton } from "./hint-button";
import { ownAnswer, ownAnswerFromReveal, type OwnAnswerState } from "./own-answer";
import { ScoreHeader } from "./score-header";
import { TypeAnswer } from "@/quiz/type-answer";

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

/** The whole game fits on one screen: only the prompt grows and shrinks, nothing is scrolled. */
const SCREEN = {
  height: "100dvh",
  minHeight: 480,
  display: "flex",
  flexDirection: "column",
  gap: { xs: 1, sm: 1.5 },
  py: { xs: 1, sm: 2 },
} as const;
/** Gives the prompt a definite height, so it can fill it. */
const PROMPT = {
  flex: "1 1 0",
  minHeight: 0,
  p: 1.5,
  borderRadius: "28px 28px 28px 12px",
  display: "grid",
  gridTemplateRows: "minmax(0, 1fr)",
  gridTemplateColumns: "minmax(0, 1fr)",
} as const;
/** Joker while answering, result afterwards; a fixed height keeps the page from jumping. */
const DOCK = { minHeight: 104, display: "grid", alignItems: "start" } as const;

/** The options a hint took away, in the order they are shown. */
const removedBy = (hint: Hint | null, options: readonly string[] | null): readonly string[] =>
  hint?.kind === "remove" ? (options ?? []).filter((id) => hint.removed.includes(id)) : [];

interface AnswerAreaProps extends Pick<
  QuestionScreenProps,
  "entry" | "question" | "hint" | "onAnswer"
> {
  readonly answer: Answer | null;
  readonly solutionId: string | null;
  readonly removed: readonly string[];
  readonly locked: boolean;
}

/** Answer buttons or the text field, depending on the question. */
function AnswerArea(props: AnswerAreaProps) {
  const { entry, question, hint, answer, locked } = props;
  return question.options ? (
    <ChoiceOptions
      entry={entry}
      options={question.options}
      picked={answer?.kind === "choice" ? answer.itemId : null}
      solutionId={props.solutionId}
      removed={props.removed}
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
      letter={hint?.kind === "letter" ? hint.letter : null}
      onSubmit={(text) => {
        props.onAnswer({ kind: "text", text });
      }}
    />
  );
}

export function QuestionScreen(props: QuestionScreenProps) {
  const { entry, question, reveal } = props;
  const texts = useTranslations(entry.messages);
  const locale = useLocale();
  const own = reveal ? ownAnswerFromReveal(reveal) : props.own;
  const answer = ownAnswer(own);
  const locked = answer !== null || reveal !== null;
  const solutionId = own.kind === "judged" ? own.solutionId : (reveal?.itemId ?? null);
  const removed = removedBy(props.hint, question.options);
  const Prompt = entry.Prompt;

  return (
    <Container component="main" maxWidth="md" sx={SCREEN}>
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
      <Paper elevation={0} sx={PROMPT}>
        <Prompt
          question={question}
          label={entry.promptLabel(question, locale, texts("promptLabel"))}
        />
      </Paper>
      <Typography
        variant="h2"
        component="h1"
        sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" }, textAlign: "center" }}
      >
        {texts("question")}
      </Typography>
      <AnswerArea
        {...props}
        answer={answer}
        solutionId={solutionId}
        removed={removed}
        locked={locked}
      />
      <Box sx={DOCK}>
        {locked ? (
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
        ) : (
          <HintButton
            kind={question.mode.kind}
            hint={props.hint}
            removedLabels={removed.map((id) => entry.itemLabel(id, locale))}
            left={props.hintsLeft}
            timeLeftMs={props.timeLeftMs}
            onHint={props.onHint}
          />
        )}
      </Box>
    </Container>
  );
}
