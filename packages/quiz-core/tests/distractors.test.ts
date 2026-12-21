import { describe, expect, test } from "vitest";
import { buildQuestions } from "../src/questions/build-questions";
import { pickDistractors } from "../src/questions/distractors";
import { createSeededRng } from "../src/ports/rng";
import type { QuizItem } from "../src/model/quiz-definition";
import { CONFIG, tokenPrompt } from "./fixtures";

interface GroupedItem extends QuizItem {
  readonly region: string;
}

const item = (id: string, region: string): GroupedItem => ({ id, level: "easy", region });
const solution = item("NO", "north");
const items: GroupedItem[] = [
  solution,
  item("SE", "north"),
  item("DK", "north"),
  item("FI", "north"),
  item("IS", "north"),
  item("EE", "north"),
  item("LV", "north"),
  ...Array.from({ length: 20 }, (_, i) => item(`S${String(i)}`, "south")),
];
const similar = (id: string) => (id === "NO" ? ["SE", "DK", "FI", "IS", "XX", "NO", "SE"] : []);
const group = (value: GroupedItem) => value.region;
const pick = (seed: string, count: number, sources = { similar, group }) =>
  pickDistractors(createSeededRng(seed), items, solution, count, sources);

describe("pickDistractors", () => {
  test("prefers similar ids, ignoring unknown ids, duplicates and the solution", () => {
    for (const seed of ["a", "b", "c", "d"]) {
      const result = pick(seed, 4);
      expect(result.toSorted()).toEqual(["DK", "FI", "IS", "SE"]);
    }
  });

  test("small sets keep the closest look-alike and vary the rest", () => {
    const seen = new Set(
      Array.from({ length: 30 }, (_, i) => pick(String(i), 2).toSorted().join()),
    );
    expect(seen.size).toBeGreaterThan(1);
    for (let i = 0; i < 30; i += 1) expect(pick(String(i), 2)).toContain("SE");
  });

  test("larger sets never drop a top look-alike", () => {
    for (let i = 0; i < 30; i += 1) {
      expect(pick(String(i), 5).slice(0, 4).toSorted()).toEqual(["DK", "FI", "IS", "SE"]);
    }
  });

  test("falls back to the same group, then to all items", () => {
    const six = pick("x", 6);
    expect(six.slice(0, 4).toSorted()).toEqual(["DK", "FI", "IS", "SE"]);
    expect(six.slice(4).toSorted()).toEqual(["EE", "LV"]);
    const ten = pick("x", 10);
    expect(new Set(ten).size).toBe(10);
    expect(ten.slice(6).every((id) => id.startsWith("S") && id !== "SE")).toBe(true);
    expect(ten).not.toContain("NO");
  });

  test("without sources: random distinct ids, never the solution", () => {
    const result = pickDistractors(createSeededRng(1), items, solution, 5);
    expect(new Set(result).size).toBe(5);
    expect(result).not.toContain("NO");
  });

  test("deterministic for the same seed", () => {
    expect(pick("same", 5)).toEqual(pick("same", 5));
  });
});

test("buildQuestions uses similar items for the options", () => {
  const config = { ...CONFIG, count: 1, mix: { easy: 1, medium: 0, hard: 0 } } as const;
  const questions = buildQuestions({
    items: items.slice(0, 7),
    config,
    rng: createSeededRng("q"),
    prompt: tokenPrompt,
    similar: (id) => (id === "NO" ? ["SE", "DK", "FI"] : ["NO", "SE", "DK"]),
  });
  for (const question of questions) {
    const options = question.options ?? [];
    expect(options).toHaveLength(4);
    expect(options.filter((id) => id === question.itemId)).toHaveLength(1);
    expect(new Set(options).size).toBe(4);
    if (question.itemId === "NO") expect(options.toSorted()).toEqual(["DK", "FI", "NO", "SE"]);
  }
});
