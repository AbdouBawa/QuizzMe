"use client";

import type { Answer, PracticeSession, Question } from "@quizzme/quiz-core";
import { Box, Button, Container, LinearProgress, Paper, Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { ChoiceOptions } from "@/quiz/choice-options";
import { ItemPicture } from "@/quiz/item-picture";
import type { QuizEntry } from "@/quiz/registry";
import { TypeAnswer } from "@/quiz/type-answer";
import { Comparison } from "./comparison";
import { FeedbackPanel } from "./feedback-panel";
import { FocusedHeading } from "./focused-heading";
import type { PracticePlan } from "./practice-plan";
import { PracticeSummary } from "./practice-summary";
import { usePractice, type Feedback } from "./use-practice";

/** Everything on one screen, like in a duel: only the picture grows and shrinks. */
const SCREEN = {
  height: "100dvh",
  minHeight: 480,
  display: "flex",
  flexDirection: "column",
  gap: { xs: 1, sm: 1.5 },
  py: { xs: 1, sm: 2 },
} as const;
const PICTURE = {
  flex: "1 1 0",
  minHeight: 0,
  display: "grid",
  gridTemplateRows: "minmax(0, 1fr)",
  gridTemplateColumns: "minmax(0, 1fr)",
} as const;
const DOCK = { minHeight: 104, display: "grid", alignItems: "start" } as const;

function PracticeHeader({ session, onExit }: { session: PracticeSession; onExit: () => void }) {
  const t = useTranslations("Learn");
  const { total, queue } = session;
  const done = total - queue.length;
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <Button variant="text" onClick={onExit}>
        {t("exit")}
      </Button>
      <LinearProgress
        variant="determinate"
        value={(done / total) * 100}
        aria-label={t("progressLabel")}
        sx={{ flex: 1, height: 12, borderRadius: 6 }}
      />
      <Typography sx={{ fontWeight: 800 }}>{t("progress", { done, total })}</Typography>
    </Stack>
  );
}

interface AnswerAreaProps {
  readonly entry: QuizEntry;
  readonly question: Question;
  readonly feedback: Feedback | null;
  readonly round: number;
  readonly onAnswer: (answer: Answer) => void;
}

function AnswerArea({ entry, question, feedback, round, onAnswer }: AnswerAreaProps) {
  const locked = feedback !== null;
  if (!question.options) {
    return (
      <TypeAnswer
        key={round}
        entry={entry}
        disabled={locked}
        letter={null}
        onSubmit={(text) => {
          onAnswer({ kind: "text", text });
        }}
      />
    );
  }
  return (
    <ChoiceOptions
      entry={entry}
      options={question.options}
      picked={feedback?.answer?.kind === "choice" ? feedback.answer.itemId : null}
      solutionId={locked ? question.itemId : null}
      removed={[]}
      disabled={locked}
      onPick={(itemId) => {
        onAnswer({ kind: "choice", itemId });
      }}
    />
  );
}

export interface PracticeScreenProps {
  readonly plan: PracticePlan;
  readonly onExit: () => void;
}

/** One question after the other, without timer, opponent and points. */
export function PracticeScreen({ plan, onExit }: PracticeScreenProps) {
  const t = useTranslations("Learn");
  const { entry, session, question, feedback, answer, next } = usePractice(plan);
  const texts = useTranslations(entry.messages);
  const locale = useLocale();
  if (!question) return <PracticeSummary entry={entry} session={session} onDone={onExit} />;
  const { itemId } = question;
  return (
    <Container component="main" maxWidth="md" sx={SCREEN}>
      <PracticeHeader session={session} onExit={onExit} />
      <Box sx={PICTURE}>
        {feedback?.pickedId ? (
          <Comparison entry={entry} solutionId={itemId} pickedId={feedback.pickedId} />
        ) : (
          <Paper elevation={0} sx={{ ...PICTURE, p: 1.5, borderRadius: "28px 28px 28px 12px" }}>
            <ItemPicture
              entry={entry}
              itemId={itemId}
              solutionLabel={feedback ? entry.itemLabel(itemId, locale) : null}
            />
          </Paper>
        )}
      </Box>
      <FocusedHeading
        key={session.answered}
        variant="h2"
        sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" }, textAlign: "center", outline: "none" }}
      >
        {texts("question")}
      </FocusedHeading>
      <AnswerArea
        entry={entry}
        question={question}
        feedback={feedback}
        round={session.answered}
        onAnswer={answer}
      />
      <Box sx={DOCK}>
        {feedback ? (
          <FeedbackPanel entry={entry} feedback={feedback} solutionId={itemId} onNext={next} />
        ) : (
          <Button
            variant="text"
            sx={{ minHeight: 48, justifySelf: "center" }}
            onClick={() => {
              answer(null);
            }}
          >
            {t("dontKnow")}
          </Button>
        )}
      </Box>
    </Container>
  );
}
