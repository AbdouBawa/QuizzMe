/** Learning state of one item (spaced repetition). Fleshed out with the learn mode. */
export interface ReviewItem {
  readonly quizId: string;
  readonly itemId: string;
  readonly box: number;
  readonly dueAt: number;
}

/** Persists learning progress: localStorage for guests, Convex for accounts. */
export interface ProgressStore {
  load(quizId: string): Promise<readonly ReviewItem[]>;
  save(items: readonly ReviewItem[]): Promise<void>;
}
