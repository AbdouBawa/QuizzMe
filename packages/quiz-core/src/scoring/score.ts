export const CORRECT_POINTS = 500;
export const MAX_TIME_BONUS = 500;

export interface ScoreInput {
  readonly correct: boolean;
  /** Milliseconds from round start to the answer, measured by the server. */
  readonly elapsedMs: number;
  /** Round length in milliseconds. */
  readonly limitMs: number;
}

/** 500 for a correct answer plus up to 500 time bonus (linear). Wrong or late: 0. */
export function scoreAnswer({ correct, elapsedMs, limitMs }: ScoreInput): number {
  if (!correct || limitMs <= 0 || elapsedMs > limitMs) return 0;
  const remaining = Math.min(1, Math.max(0, 1 - elapsedMs / limitMs));
  return CORRECT_POINTS + Math.round(MAX_TIME_BONUS * remaining);
}
