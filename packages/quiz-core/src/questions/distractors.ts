import type { QuizItem } from "../model/quiz-definition";
import { shuffle, type Rng } from "../ports/rng";

/** Where wrong options come from. Both are optional; without them distractors are random. */
export interface DistractorSources<TItem extends QuizItem> {
  /** Item ids that are easy to confuse with the given item, best first. Unknown ids are ignored. */
  readonly similar?: (itemId: string) => readonly string[];
  /** Coarse group of an item (e.g. continent). Same group is the second choice. */
  readonly group?: (item: TItem) => string;
}

/**
 * Small option sets (easy) may vary: one extra look-alike joins the shuffle. Larger sets take the
 * best look-alikes as they are, so a strong look-alike (Denmark for Norway) is never dropped for
 * a weaker colour match.
 */
const SMALL_SET = 3;

function pushUnique(target: string[], taken: Set<string>, ids: readonly string[], max: number) {
  for (const id of ids) {
    if (target.length >= max) return;
    if (taken.has(id)) continue;
    taken.add(id);
    target.push(id);
  }
}

/**
 * Picks `count` wrong options for `solution`: first the best similar items (see SMALL_SET),
 * then random items of the same group, then random items of any group. No duplicates, never the
 * solution. Deterministic for a given rng.
 */
export function pickDistractors<TItem extends QuizItem>(
  rng: Rng,
  items: readonly TItem[],
  solution: TItem,
  count: number,
  sources: DistractorSources<TItem> = {},
): string[] {
  const known = new Set(items.map((item) => item.id));
  const taken = new Set([solution.id]);
  const result: string[] = [];
  const similar = [...new Set(sources.similar?.(solution.id) ?? [])].filter(
    (id) => id !== solution.id && known.has(id),
  );
  // The closest look-alike is always in; the rest of the top candidates are shuffled.
  const [best, ...others] = similar;
  const slack = count <= SMALL_SET ? 1 : 0;
  const top = best === undefined ? [] : [best, ...shuffle(rng, others.slice(0, count - 1 + slack))];
  pushUnique(result, taken, top, count);
  const group = sources.group;
  if (group && result.length < count) {
    const solutionGroup = group(solution);
    const sameGroup = items.filter((item) => group(item) === solutionGroup).map((item) => item.id);
    pushUnique(result, taken, shuffle(rng, sameGroup), count);
  }
  if (result.length < count) {
    pushUnique(
      result,
      taken,
      shuffle(
        rng,
        items.map((item) => item.id),
      ),
      count,
    );
  }
  return result;
}
