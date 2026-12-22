import { review, type ReviewAnswer, type ReviewItem } from "@quizzme/quiz-core";
import {
  NO_PROGRESS,
  parseProgress,
  PROGRESS_KEY,
  progressStorage,
  type LearningProgress,
} from "./progress-storage";

/** An answer to learn from. With a key it counts only once, however often it is recorded. */
export interface RecordedAnswer extends ReviewAnswer {
  readonly key?: string;
}

/** Enough for 500 duels: an old link shows its result again and must not count twice. */
const KEPT_KEYS = 5000;

const idOf = (item: Pick<ReviewItem, "quizId" | "itemId">) => `${item.quizId}/${item.itemId}`;

/** Pure: the progress after these answers; the same object if nothing changes. */
export function withAnswers(
  progress: LearningProgress,
  answers: readonly RecordedAnswer[],
): LearningProgress {
  const counted = new Set(progress.counted);
  const fresh = answers.filter(({ key }) => key === undefined || !counted.has(key));
  if (fresh.length === 0) return progress;
  const items = new Map(progress.items.map((item) => [idOf(item), item]));
  for (const answer of fresh) {
    const next = review(items.get(idOf(answer)), answer);
    if (next) items.set(idOf(next), next);
    if (answer.key !== undefined) counted.add(answer.key);
  }
  return { items: [...items.values()], counted: [...counted].slice(-KEPT_KEYS) };
}

// The last known progress: the snapshot for React, and the memory if the browser stores nothing.
let current = NO_PROGRESS;
let currentRaw: string | null = null;
const listeners = new Set<() => void>();

/** The current progress; the same object until something changed (also in another tab). */
export function readProgress(): LearningProgress {
  try {
    const raw = progressStorage()?.getItem(PROGRESS_KEY) ?? null;
    if (raw !== currentRaw) {
      currentRaw = raw;
      current = parseProgress(raw);
    }
  } catch {
    // Storage blocked: go on with what this page knows.
  }
  return current;
}

export function recordAnswers(answers: readonly RecordedAnswer[]): void {
  const before = readProgress();
  const next = withAnswers(before, answers);
  if (next === before) return;
  current = next;
  try {
    const raw = JSON.stringify(next);
    const storage = progressStorage();
    storage?.setItem(PROGRESS_KEY, raw);
    if (storage) currentRaw = raw;
  } catch {
    // Storage full or blocked: the progress lasts until the page is closed.
  }
  for (const listener of listeners) listener();
}

export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  globalThis.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener("storage", listener);
  };
}
