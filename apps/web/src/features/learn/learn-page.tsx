"use client";

import {
  createSeededRng,
  dueMistakes,
  pickMistakes,
  pickNewItems,
  type ReviewItem,
} from "@quizzme/quiz-core";
import { useState } from "react";
import { readProgress } from "@/progress/progress-store";
import { getQuizEntry, isQuizId, QUIZ_IDS, type QuizId } from "@/quiz/registry";
import { LearnOverview } from "./learn-overview";
import { PracticeScreen } from "./practice-screen";
import type { PracticeKind, PracticePlan } from "./practice-plan";

const itemsOf = (quizId: QuizId): ReviewItem[] =>
  readProgress().items.filter((item) => item.quizId === quizId);

/** The quiz from the address, else the first one with waiting mistakes. */
function firstQuiz(quiz: string | undefined, now: number): QuizId {
  if (quiz !== undefined && isQuizId(quiz)) return quiz;
  return QUIZ_IDS.find((id) => dueMistakes(itemsOf(id), now).length > 0) ?? "flags";
}

function planPractice(quizId: QuizId, kind: PracticeKind, now: number): PracticePlan {
  const items = itemsOf(quizId);
  const pool = getQuizEntry(quizId).definition.items;
  const rng = createSeededRng(now);
  const itemIds =
    kind === "mistakes" ? pickMistakes(pool, items, now, rng) : pickNewItems(pool, items, rng);
  return { quizId, itemIds, items, seed: now };
}

/** Practise alone: overview of the own mistakes, then sessions without opponent and timer. */
export function LearnPage({ quiz }: { quiz?: string | undefined }) {
  const [quizId, setQuizId] = useState(() => firstQuiz(quiz, Date.now()));
  const [plan, setPlan] = useState<PracticePlan | null>(null);
  const [returned, setReturned] = useState(false);
  const start = (kind: PracticeKind) => {
    const next = planPractice(quizId, kind, Date.now());
    setPlan(next.itemIds.length > 0 ? next : null);
  };
  if (!plan) {
    return <LearnOverview quizId={quizId} returned={returned} onQuiz={setQuizId} onStart={start} />;
  }
  return (
    <PracticeScreen
      key={plan.seed}
      plan={plan}
      onExit={() => {
        setReturned(true);
        setPlan(null);
      }}
    />
  );
}
