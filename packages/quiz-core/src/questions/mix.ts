import { LEVELS, type Level, type Mix } from "../model/level";

export type LevelCounts = Record<Level, number>;

/** Splits `count` by the mix weights with the largest-remainder method (ties: easy, medium, hard). */
export function splitByMix(count: number, mix: Mix): LevelCounts {
  const total = LEVELS.reduce((sum, level) => sum + Math.max(0, mix[level]), 0);
  if (!Number.isInteger(count) || count < 0)
    throw new RangeError("count must be a non-negative integer");
  if (total <= 0) throw new RangeError("mix needs at least one positive weight");
  const exact = LEVELS.map((level) => (count * Math.max(0, mix[level])) / total);
  const result: LevelCounts = { easy: 0, medium: 0, hard: 0 };
  LEVELS.forEach((level, i) => {
    result[level] = Math.floor(exact[i] ?? 0);
  });
  let missing = count - LEVELS.reduce((sum, level) => sum + result[level], 0);
  const byRemainder = LEVELS.map((level, i) => ({
    level,
    rest: (exact[i] ?? 0) - result[level],
    i,
  })).toSorted((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { level } of byRemainder) {
    if (missing <= 0) break;
    result[level] += 1;
    missing -= 1;
  }
  return result;
}

/** Order in which other levels fill a shortfall: nearest level first. */
const FALLBACK: Readonly<Record<Level, readonly Level[]>> = {
  easy: ["medium", "hard"],
  medium: ["easy", "hard"],
  hard: ["medium", "easy"],
};

/**
 * Caps each level at the items available and moves the shortfall to the nearest level
 * that still has items. Throws if there are fewer items than questions overall.
 */
export function fitToAvailable(wanted: LevelCounts, available: LevelCounts): LevelCounts {
  const total = LEVELS.reduce((sum, level) => sum + wanted[level], 0);
  const supply = LEVELS.reduce((sum, level) => sum + available[level], 0);
  if (supply < total)
    throw new RangeError(`need ${String(total)} items, only ${String(supply)} available`);
  const result: LevelCounts = { ...wanted };
  for (const level of LEVELS) {
    let shortfall = result[level] - available[level];
    if (shortfall <= 0) continue;
    result[level] = available[level];
    for (const other of FALLBACK[level]) {
      const room = available[other] - result[other];
      const moved = Math.min(room, shortfall);
      if (moved <= 0) continue;
      result[other] += moved;
      shortfall -= moved;
    }
  }
  return result;
}
