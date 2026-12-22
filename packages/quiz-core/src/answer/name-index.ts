import { withoutArabicArticle } from "./arabic";
import { damerauLevenshtein } from "./distance";
import { normalize } from "./normalize";

/** All accepted names of one item (display names in every language plus aliases). */
export interface NameEntry {
  readonly id: string;
  readonly names: readonly string[];
}

export interface SearchHit {
  readonly id: string;
  /** The name that matched, as given in the entry (not normalized). */
  readonly name: string;
}

/** Matches typed answers and powers autocomplete over a fixed set of items. */
export interface NameIndex {
  /** Item id for a typed answer, or null if nothing (or more than one item) fits. */
  match(input: string): string | null;
  /** Autocomplete suggestions, best first, one hit per item. */
  search(input: string, limit?: number): SearchHit[];
}

/** Allowed typos, scaled by the length of the candidate name. */
export function typoTolerance(normalizedName: string): number {
  if (normalizedName.length <= 4) return 0;
  if (normalizedName.length <= 8) return 1;
  return 2;
}

interface IndexedName {
  readonly id: string;
  readonly name: string;
  readonly key: string;
}

function buildNames(entries: readonly NameEntry[]): IndexedName[] {
  const seen = new Set<string>();
  const result: IndexedName[] = [];
  for (const entry of entries) {
    // Arabic names also count without the article: "صين" for "الصين".
    const spellings = entry.names.flatMap((name) => [
      { name, key: normalize(name) },
      { name, key: normalize(withoutArabicArticle(name)) },
    ]);
    for (const { name, key } of spellings) {
      const unique = `${entry.id}\u0000${key}`;
      if (key === "" || seen.has(unique)) continue;
      seen.add(unique);
      result.push({ id: entry.id, name, key });
    }
  }
  return result;
}

function bestFuzzyId(names: readonly IndexedName[], key: string): string | null {
  const best = new Map<string, number>();
  for (const candidate of names) {
    const tolerance = typoTolerance(candidate.key);
    const distance = damerauLevenshtein(key, candidate.key, tolerance);
    if (distance > tolerance) continue;
    best.set(candidate.id, Math.min(distance, best.get(candidate.id) ?? Infinity));
  }
  let winner: string | null = null;
  let winnerDistance = Infinity;
  let tie = false;
  for (const [id, distance] of best) {
    if (distance < winnerDistance) {
      winner = id;
      winnerDistance = distance;
      tie = false;
    } else if (distance === winnerDistance) {
      tie = true;
    }
  }
  return tie ? null : winner;
}

function rank(candidate: IndexedName, key: string): number | null {
  if (candidate.key === key) return 0;
  if (candidate.key.startsWith(key)) return 1;
  if (candidate.key.split(" ").some((word) => word.startsWith(key))) return 2;
  const prefix = candidate.key.slice(0, key.length);
  const tolerance = typoTolerance(prefix);
  return damerauLevenshtein(key, prefix, tolerance) <= tolerance ? 3 : null;
}

/** The typed text, then without an article the name may not have: "البيرو" for "بيرو". */
function inputKeys(input: string): string[] {
  const keys = [normalize(input), normalize(withoutArabicArticle(input))];
  return [...new Set(keys)].filter((key) => key !== "");
}

/** How well a name fits any of the keys; the text as typed wins over the one without article. */
function bestRank(candidate: IndexedName, keys: readonly string[]): number | null {
  const ranks = keys.flatMap((key, index) => {
    const score = rank(candidate, key);
    return score === null ? [] : [score + index / 2];
  });
  return ranks.length > 0 ? Math.min(...ranks) : null;
}

/** Builds an index over the given entries. Exact matches win; typos only if unambiguous. */
export function createNameIndex(entries: readonly NameEntry[]): NameIndex {
  const names = buildNames(entries);
  return {
    match(input) {
      const keys = inputKeys(input);
      for (const key of keys) {
        const exact = new Set(names.filter((n) => n.key === key).map((n) => n.id));
        if (exact.size > 0) return exact.size === 1 ? ([...exact][0] ?? null) : null;
      }
      for (const key of keys) {
        const id = bestFuzzyId(names, key);
        if (id !== null) return id;
      }
      return null;
    },
    search(input, limit = 8) {
      const keys = inputKeys(input);
      if (keys.length === 0) return [];
      const best = new Map<string, { hit: SearchHit; score: number }>();
      for (const candidate of names) {
        const score = bestRank(candidate, keys);
        const current = best.get(candidate.id);
        if (score === null || (current && current.score <= score)) continue;
        best.set(candidate.id, { hit: { id: candidate.id, name: candidate.name }, score });
      }
      return [...best.values()]
        .toSorted((a, b) => a.score - b.score || a.hit.name.localeCompare(b.hit.name))
        .slice(0, limit)
        .map((entry) => entry.hit);
    },
  };
}
