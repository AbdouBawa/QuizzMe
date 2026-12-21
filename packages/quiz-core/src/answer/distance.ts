interface Rows {
  readonly prevPrev: readonly number[];
  readonly prev: readonly number[];
  readonly row: readonly number[];
}

/** One cell of the OSA matrix: insert, delete, substitute, or swap two neighbours. */
function cell(a: string, b: string, i: number, j: number, rows: Rows): number {
  const cost = a[i - 1] === b[j - 1] ? 0 : 1;
  const insert = (rows.row[j - 1] ?? 0) + 1;
  const remove = (rows.prev[j] ?? 0) + 1;
  const substitute = (rows.prev[j - 1] ?? 0) + cost;
  let value = Math.min(insert, remove, substitute);
  const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
  if (swapped) value = Math.min(value, (rows.prevPrev[j - 2] ?? 0) + 1);
  return value;
}

/**
 * Damerau-Levenshtein distance (optimal string alignment): insert, delete, substitute,
 * swap two neighbours. Returns `max + 1` as soon as the distance must exceed `max`.
 */
export function damerauLevenshtein(a: string, b: string, max = Infinity): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row.push(cell(a, b, i, j, { prevPrev, prev, row }));
    if (Math.min(...row) > max) return max + 1;
    prevPrev = prev;
    prev = row;
  }
  return prev[b.length] ?? 0;
}
