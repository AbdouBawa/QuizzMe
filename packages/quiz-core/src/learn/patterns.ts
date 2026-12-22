import { isLearned, type ReviewItem } from "./review";

/** Two items that get mixed up, in either direction. */
export interface Confusion {
  readonly a: string;
  readonly b: string;
  readonly count: number;
}

/** Pairs that are mixed up, most often first. Pairs with a learned item are left out. */
export function confusions(items: readonly ReviewItem[]): Confusion[] {
  const pairs = new Map<string, Confusion>();
  for (const item of items.filter((candidate) => !isLearned(candidate))) {
    for (const [other, count] of Object.entries(item.confusedWith)) {
      const key = [item.itemId, other].toSorted().join("|");
      const known = pairs.get(key) ?? { a: item.itemId, b: other, count: 0 };
      pairs.set(key, { ...known, count: known.count + count });
    }
  }
  return [...pairs.values()].toSorted((x, y) => y.count - x.count);
}

/** What an item is mixed up with most often, whichever of the two was asked; null if nothing. */
export function rivalOf(items: readonly ReviewItem[], itemId: string): string | null {
  const pair = confusions(items).find(({ a, b }) => a === itemId || b === itemId);
  if (!pair) return null;
  return pair.a === itemId ? pair.b : pair.a;
}

export interface WeakGroup<TGroup extends string> {
  readonly group: TGroup;
  readonly count: number;
}

/** A group needs this many open mistakes before it is called a weak spot. */
const MIN_MISTAKES = 3;

/** The group (e.g. continent) with the most open mistakes, or null while there are too few. */
export function weakestGroup<TGroup extends string>(
  items: readonly ReviewItem[],
  groupOf: (itemId: string) => TGroup | null,
): WeakGroup<TGroup> | null {
  const counts = new Map<TGroup, number>();
  for (const item of items) {
    const group = isLearned(item) ? null : groupOf(item.itemId);
    if (group !== null) counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  const [top] = [...counts].toSorted(([, a], [, b]) => b - a);
  return top && top[1] >= MIN_MISTAKES ? { group: top[0], count: top[1] } : null;
}
