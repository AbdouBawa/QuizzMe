import type { ReviewItem } from "@quizzme/quiz-core";
import type { QuizId } from "@/quiz/registry";

/** Practise the own mistakes, or meet items that were never asked before. */
export type PracticeKind = "mistakes" | "new";

/** A session that is about to start. */
export interface PracticePlan {
  readonly quizId: QuizId;
  readonly kind: PracticeKind;
  readonly itemIds: readonly string[];
  /** What was known about this quiz's items when the session started. */
  readonly items: readonly ReviewItem[];
  readonly seed: number;
}
