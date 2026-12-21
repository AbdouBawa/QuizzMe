import { expect, test } from "vitest";
import { buildQuestions } from "../src/questions/build-questions";
import { createSeededRng } from "../src/ports/rng";
import { CONFIG, makeItems, tokenPrompt } from "./fixtures";

const items = makeItems({ easy: 10, medium: 10, hard: 10 });
const build = (seed: number | string, config = CONFIG, pool = items) =>
  buildQuestions({ items: pool, config, rng: createSeededRng(seed), prompt: tokenPrompt });

test("same seed gives identical questions, other seed differs", () => {
  expect(build("abc")).toEqual(build("abc"));
  expect(build("abc")).not.toEqual(build("abd"));
});

test("follows the mix, never repeats an item, numbers the questions", () => {
  const questions = build(7);
  const levels = questions.map((q) => q.level);
  expect(levels.filter((l) => l === "easy")).toHaveLength(4);
  expect(levels.filter((l) => l === "medium")).toHaveLength(3);
  expect(levels.filter((l) => l === "hard")).toHaveLength(3);
  expect(new Set(questions.map((q) => q.itemId)).size).toBe(10);
  expect(questions.map((q) => q.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("answer modes per level: 4 options, 6 options, typing", () => {
  for (const question of build(3)) {
    const expected = { easy: 4, medium: 6, hard: null }[question.level];
    expect(question.options?.length ?? null).toBe(expected);
    if (question.options) {
      expect(question.options).toContain(question.itemId);
      expect(new Set(question.options).size).toBe(question.options.length);
    }
  }
});

test("answer modes are configurable", () => {
  const config = {
    ...CONFIG,
    answerModes: {
      easy: { kind: "choice", optionCount: 2 },
      medium: { kind: "type" },
      hard: { kind: "choice", optionCount: 6 },
    },
  } as const;
  for (const question of build(4, config)) {
    const expected = { easy: 2, medium: null, hard: 6 }[question.level];
    expect(question.options?.length ?? null).toBe(expected);
  }
});

test("a level with too few items is filled from the nearest level", () => {
  const pool = makeItems({ easy: 10, medium: 10, hard: 1 });
  const questions = build(5, CONFIG, pool);
  expect(questions.filter((q) => q.level === "hard")).toHaveLength(1);
  expect(questions.filter((q) => q.level === "medium")).toHaveLength(5);
});

test("errors: too few items, impossible option count", () => {
  expect(() => build(1, { ...CONFIG, count: 31 })).toThrow(RangeError);
  const tooMany = {
    ...CONFIG,
    answerModes: { ...CONFIG.answerModes, easy: { kind: "choice", optionCount: 99 } },
  } as const;
  expect(() => build(1, tooMany)).toThrow(RangeError);
});
