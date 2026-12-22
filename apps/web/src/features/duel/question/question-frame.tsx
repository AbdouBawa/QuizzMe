"use client";

import type { Answer, Hint, PublicQuestion } from "@quizzme/quiz-core";
import { Box, Container, Paper, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ChoiceOptions } from "@/quiz/choice-options";
import type { QuizEntry } from "@/quiz/registry";
import { TypeAnswer } from "@/quiz/type-answer";
import { HintButton } from "./hint-button";

/** Everything around a question that a duel and a lobby have in common. */
export interface QuestionFrameProps {
  readonly entry: QuizEntry;
  readonly question: PublicQuestion;
  /** Round, players and time. */
  readonly header: ReactNode;
  /** The own answer, if there is one. */
  readonly answer: Answer | null;
  /** Null as long as the solution may not be shown. */
  readonly solutionId: string | null;
  /** The own hint of this round, if taken. */
  readonly hint: Hint | null;
  /** Hints that may still be taken in this game. */
  readonly hintsLeft: number;
  /** False if saved hints bring no points. */
  readonly earnsBonus?: boolean;
  readonly timeLeftMs: number;
  readonly onHint: () => void;
  readonly onAnswer: (answer: Answer) => void;
  /** Takes the place of the joker once the player cannot answer (any more). */
  readonly panel: ReactNode;
  readonly locked: boolean;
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
  QuestionFrameProps,
  "entry" | "question" | "hint" | "answer" | "solutionId" | "locked" | "onAnswer"
> {
  readonly removed: readonly string[];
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

export function QuestionFrame(props: QuestionFrameProps) {
  const { entry, question, solutionId } = props;
  const texts = useTranslations(entry.messages);
  const locale = useLocale();
  const removed = removedBy(props.hint, question.options);
  const Prompt = entry.Prompt;
  return (
    <Container component="main" maxWidth="md" sx={SCREEN}>
      {props.header}
      <Paper elevation={0} sx={PROMPT}>
        <Prompt
          question={question}
          label={entry.promptLabel(question, locale, texts("promptLabel"))}
          solutionLabel={solutionId === null ? null : entry.itemLabel(solutionId, locale)}
        />
      </Paper>
      <Typography
        variant="h2"
        component="h1"
        sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" }, textAlign: "center" }}
      >
        {texts("question")}
      </Typography>
      <AnswerArea {...props} removed={removed} />
      <Box sx={DOCK}>
        {props.locked ? (
          props.panel
        ) : (
          <HintButton
            kind={question.mode.kind}
            hint={props.hint}
            removedLabels={removed.map((id) => entry.itemLabel(id, locale))}
            left={props.hintsLeft}
            earnsBonus={props.earnsBonus ?? true}
            timeLeftMs={props.timeLeftMs}
            onHint={props.onHint}
          />
        )}
      </Box>
    </Container>
  );
}
