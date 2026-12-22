import type { AnswerMode } from "../model/answer";

/** The last box: the item is learned and only comes back after a new mistake. */
export const LEARNED_BOX = 5;
/** The first box: due at once. */
export const FIRST_BOX = 1;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Practising a bit earlier than yesterday still counts as "the next day". */
const TOLERANCE = 4 * HOUR;
/** Days until an item is due again, by the box it moves to. */
const DAYS_BY_BOX: Readonly<Record<number, number>> = { 2: 1, 3: 3, 4: 7 };

/** Learning state of one item (Leitner boxes, spaced repetition). */
export interface ReviewItem {
  readonly quizId: string;
  readonly itemId: string;
  /** 1 (just missed) to LEARNED_BOX. */
  readonly box: number;
  /** From this time on the item should be practised (meaningless once learned). */
  readonly dueAt: number;
  /** How often it was missed, ever. */
  readonly misses: number;
  /** What was answered instead: item id → how often. */
  readonly confusedWith: Readonly<Record<string, number>>;
}

/** One answer that counts for learning. */
export interface ReviewAnswer {
  readonly quizId: string;
  readonly itemId: string;
  readonly correct: boolean;
  /** A joker helped, so a correct answer proves nothing. */
  readonly helped: boolean;
  /** The wrong item that was answered, if known. */
  readonly pickedId: string | null;
  readonly at: number;
}

export const isLearned = (item: ReviewItem): boolean => item.box >= LEARNED_BOX;

export const isDue = (item: ReviewItem, now: number): boolean =>
  !isLearned(item) && item.dueAt <= now;

function missed(item: ReviewItem | undefined, answer: ReviewAnswer): ReviewItem {
  const { quizId, itemId, pickedId, at } = answer;
  const confusedWith = { ...item?.confusedWith };
  if (pickedId !== null && pickedId !== itemId) {
    confusedWith[pickedId] = (confusedWith[pickedId] ?? 0) + 1;
  }
  return {
    quizId,
    itemId,
    box: FIRST_BOX,
    dueAt: at,
    misses: (item?.misses ?? 0) + 1,
    confusedWith,
  };
}

/**
 * The learning state after an answer. Wrong: back to box 1, due at once. Correct when due: one box
 * up, due later. Correct before it is due or with a joker: nothing changes. An item that was never
 * missed counts as learned with the first correct answer; undefined means "still unknown".
 */
export function review(item: ReviewItem | undefined, answer: ReviewAnswer): ReviewItem | undefined {
  if (!answer.correct) return missed(item, answer);
  if (answer.helped) return item;
  const { quizId, itemId, at } = answer;
  if (!item) return { quizId, itemId, box: LEARNED_BOX, dueAt: at, misses: 0, confusedWith: {} };
  if (!isDue(item, at)) return item;
  const box = item.box + 1;
  const days = DAYS_BY_BOX[box];
  return { ...item, box, dueAt: days === undefined ? at : at + days * DAY - TOLERANCE };
}

/** The better an item is known, the harder it is asked: 4 options, 6 options, typing. */
export function practiceMode(box: number): AnswerMode {
  if (box <= FIRST_BOX) return { kind: "choice", optionCount: 4 };
  return box === 2 ? { kind: "choice", optionCount: 6 } : { kind: "type" };
}

/** What the item is mixed up with most often, or null. */
export function mainConfusion(item: ReviewItem | undefined): string | null {
  const [top] = Object.entries(item?.confusedWith ?? {}).toSorted(([, a], [, b]) => b - a);
  return top?.[0] ?? null;
}
