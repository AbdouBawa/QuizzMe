import { expect, test } from "vitest";
import { DEFAULT_DUEL_DIFFICULTY, DUEL_DIFFICULTIES, DUEL_PRESETS } from "../src/duel/difficulty";
import { LEVELS } from "../src/model/level";

const optionCounts = (difficulty: (typeof DUEL_DIFFICULTIES)[number]) =>
  LEVELS.map((level) => DUEL_PRESETS[difficulty].answerModes[level]);

const choice = (optionCount: number) => ({ kind: "choice", optionCount });

test("only easy, medium and hard exist, medium is the default", () => {
  expect(DUEL_DIFFICULTIES).toEqual(["easy", "medium", "hard"]);
  expect(DEFAULT_DUEL_DIFFICULTY).toBe("medium");
});

test("level mix is 60/30/10, 40/30/30 and 20/30/50", () => {
  expect(DUEL_PRESETS.easy.mix).toEqual({ easy: 60, medium: 30, hard: 10 });
  expect(DUEL_PRESETS.medium.mix).toEqual({ easy: 40, medium: 30, hard: 30 });
  expect(DUEL_PRESETS.hard.mix).toEqual({ easy: 20, medium: 30, hard: 50 });
});

test("easy has 4 options, medium 6 options, hard is typing only, on every level", () => {
  expect(optionCounts("easy")).toEqual([choice(4), choice(4), choice(4)]);
  expect(optionCounts("medium")).toEqual([choice(6), choice(6), choice(6)]);
  expect(optionCounts("hard")).toEqual([{ kind: "type" }, { kind: "type" }, { kind: "type" }]);
});
