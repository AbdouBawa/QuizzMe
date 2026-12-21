/** Difficulty of an item, fixed in advance. */
export type Level = "easy" | "medium" | "hard";

/** All levels in canonical order (used for tie-breaking and iteration). */
export const LEVELS: readonly Level[] = ["easy", "medium", "hard"];

/** Share of each level in a duel, e.g. 40/30/30. Weights need not sum to 100. */
export type Mix = Readonly<Record<Level, number>>;

export const DEFAULT_MIX: Mix = { easy: 40, medium: 30, hard: 30 };

export function isLevel(value: unknown): value is Level {
  return value === "easy" || value === "medium" || value === "hard";
}
