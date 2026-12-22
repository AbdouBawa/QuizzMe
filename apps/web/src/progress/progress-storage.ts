// The learning progress in this browser (localStorage). There are no accounts yet.
import { FIRST_BOX, LEARNED_BOX, type ReviewItem } from "@quizzme/quiz-core";

/** The small part of the Storage API used here, so tests can pass a fake. */
export interface ProgressStoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LearningProgress {
  readonly items: readonly ReviewItem[];
  /** Duel rounds that were counted already, so a reload never counts a mistake twice. */
  readonly counted: readonly string[];
}

export const PROGRESS_KEY = "quizzme.learning.v1";
export const NO_PROGRESS: LearningProgress = { items: [], counted: [] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;
const isText = (value: unknown): value is string => typeof value === "string";

function isReviewItem(value: unknown): value is ReviewItem {
  return (
    isRecord(value) &&
    isText(value.quizId) &&
    isText(value.itemId) &&
    isCount(value.box) &&
    value.box >= FIRST_BOX &&
    value.box <= LEARNED_BOX &&
    typeof value.dueAt === "number" &&
    isCount(value.misses) &&
    isRecord(value.confusedWith) &&
    Object.values(value.confusedWith).every((count) => isCount(count))
  );
}

/** Damaged entries are dropped, the rest is kept: progress should not vanish for one bad item. */
export function parseProgress(raw: string | null): LearningProgress {
  if (raw === null) return NO_PROGRESS;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || !Array.isArray(data.items) || !Array.isArray(data.counted)) {
      return NO_PROGRESS;
    }
    return {
      items: data.items.filter((item) => isReviewItem(item)),
      counted: data.counted.filter((key) => isText(key)),
    };
  } catch {
    return NO_PROGRESS;
  }
}

/** The browser's localStorage, or null where it is missing or blocked. */
export function progressStorage(): ProgressStoragePort | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}
