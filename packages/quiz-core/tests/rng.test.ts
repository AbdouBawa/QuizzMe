import { describe, expect, test } from "vitest";
import { createSeededRng, randomInt, shuffle } from "../src/ports/rng";

describe("createSeededRng", () => {
  test("same seed gives the same sequence", () => {
    const a = createSeededRng("duel-1");
    const b = createSeededRng("duel-1");
    const seqA = Array.from({ length: 5 }, () => a.next());
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(seqA);
  });

  test("different seeds differ and values stay in [0, 1)", () => {
    const a = createSeededRng(1);
    const b = createSeededRng(2);
    expect(a.next()).not.toBe(b.next());
    for (let i = 0; i < 1000; i++) {
      const value = a.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  test("shuffle keeps all elements and randomInt stays in range", () => {
    const rng = createSeededRng("x");
    expect(shuffle(rng, [1, 2, 3, 4, 5]).toSorted()).toEqual([1, 2, 3, 4, 5]);
    for (let i = 0; i < 100; i++) expect(randomInt(rng, 3)).toBeLessThan(3);
  });
});
