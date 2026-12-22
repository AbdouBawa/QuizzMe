import { LEVELS } from "../model/level";
import type { QuizItem } from "../model/quiz-definition";
import { shuffle, type Rng } from "../ports/rng";
import { isDue, isLearned, mainConfusion, type ReviewItem } from "./review";

/** Questions in one practice session (short enough to do one every day). */
const PRACTICE_COUNT = 10;

/** Most urgent first: lowest box, then missed most often, then waiting longest. */
const byUrgency = (a: ReviewItem, b: ReviewItem): number =>
  a.box - b.box || b.misses - a.misses || a.dueAt - b.dueAt;

/** Mistakes that are not learned yet, most urgent first. */
export function openMistakes(items: readonly ReviewItem[]): ReviewItem[] {
  return items.filter((item) => !isLearned(item)).toSorted(byUrgency);
}

/** Mistakes that should be practised now, most urgent first. */
export function dueMistakes(items: readonly ReviewItem[], now: number): ReviewItem[] {
  return openMistakes(items).filter((item) => isDue(item, now));
}

/**
 * The next session in random order: the due mistakes, or the open ones to practise ahead. Free
 * places go to what they are mixed up with. Otherwise the pair "Norway or Iceland?" would always
 * have the same answer, and the player would learn that instead of the difference.
 */
export function pickMistakes(
  pool: readonly QuizItem[],
  items: readonly ReviewItem[],
  now: number,
  rng: Rng,
): string[] {
  const known = new Set(pool.map((item) => item.id));
  const usable = items.filter((item) => known.has(item.itemId));
  const due = dueMistakes(usable, now);
  const mistakes = (due.length > 0 ? due : openMistakes(usable)).slice(0, PRACTICE_COUNT);
  const partners = mistakes
    .map((item) => mainConfusion(item))
    .filter((id) => id !== null)
    .filter((id) => known.has(id));
  const picked = new Set([...mistakes.map((item) => item.itemId), ...partners]);
  return shuffle(rng, [...picked].slice(0, PRACTICE_COUNT));
}

/**
 * Items that were never answered so far: easy ones first, random within a level. Once all were
 * asked, any items of all levels to refresh them.
 */
export function pickNewItems(
  pool: readonly QuizItem[],
  items: readonly ReviewItem[],
  rng: Rng,
): string[] {
  const seen = new Set(items.map((item) => item.itemId));
  const unseen = pool.filter((item) => !seen.has(item.id));
  const ordered =
    unseen.length === 0
      ? shuffle(rng, pool)
      : LEVELS.flatMap((level) =>
          shuffle(
            rng,
            unseen.filter((item) => item.level === level),
          ),
        );
  return ordered.slice(0, PRACTICE_COUNT).map((item) => item.id);
}
