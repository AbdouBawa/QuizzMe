"use client";

import {
  answerPractice,
  createSeededRng,
  FIRST_BOX,
  isFirstTry,
  mainConfusion,
  practiceMode,
  startPractice,
  type Answer,
  type PracticeSession,
  type Question,
} from "@quizzme/quiz-core";
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { answeredItem } from "@/progress/played-rounds";
import { recordAnswers } from "@/progress/progress-store";
import { getQuizEntry } from "@/quiz/registry";
import type { PracticePlan } from "./practice-plan";

/** Shown after an answer, until the player goes on. */
export interface Feedback {
  /** Null: the player said that they do not know it. */
  readonly answer: Answer | null;
  readonly correct: boolean;
  readonly pickedId: string | null;
}

/** The question for the first item in the queue; missed items get easier and with their rival. */
export function practiceQuestion(plan: PracticePlan, session: PracticeSession): Question | null {
  const [itemId] = session.queue;
  if (itemId === undefined) return null;
  const known = plan.items.find((item) => item.itemId === itemId);
  const rival = session.missed[itemId] ?? mainConfusion(known);
  const mode = practiceMode(isFirstTry(session, itemId) ? (known?.box ?? FIRST_BOX) : FIRST_BOX);
  const request = rival === null ? { itemId, mode } : { itemId, mode, include: rival };
  const rng = createSeededRng(`${String(plan.seed)}:${String(session.answered)}`);
  return getQuizEntry(plan.quizId).definition.buildQuestion(request, rng);
}

/** Runs a session. The first try of every item is saved at once, so leaving loses nothing. */
export function usePractice(plan: PracticePlan) {
  const locale = useLocale();
  const entry = getQuizEntry(plan.quizId);
  const [session, setSession] = useState(() => startPractice(plan.itemIds));
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const question = useMemo(() => practiceQuestion(plan, session), [plan, session]);

  const answer = (given: Answer | null) => {
    if (!question || feedback) return;
    const correct = given !== null && entry.definition.check(question, given, locale);
    const pickedId = given === null || correct ? null : answeredItem(entry, given, locale);
    const { itemId } = question;
    if (isFirstTry(session, itemId)) {
      const { quizId } = plan;
      recordAnswers([{ quizId, itemId, correct, helped: false, pickedId, at: Date.now() }]);
    }
    setFeedback({ answer: given, correct, pickedId });
  };
  const next = () => {
    if (!feedback) return;
    setSession(answerPractice(session, feedback));
    setFeedback(null);
  };
  return { entry, session, question, feedback, answer, next };
}
