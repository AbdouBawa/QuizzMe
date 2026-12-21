import {
  createSeededRng,
  DEFAULT_ANSWER_MODES,
  DEFAULT_MIX,
  type Question,
} from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { flagsQuiz, isFlagPrompt, type FlagPrompt } from "../src/logic";

const config = { count: 10, mix: DEFAULT_MIX, answerModes: DEFAULT_ANSWER_MODES };
const build = (seed: string) => flagsQuiz.buildQuestions(config, createSeededRng(seed));

const typed: Question<FlagPrompt> = {
  index: 0,
  itemId: "TD",
  level: "hard",
  mode: { kind: "type" },
  prompt: { kind: "flag", code: "td" },
  options: null,
};

describe("flagsQuiz", () => {
  test("same seed gives the same questions", () => {
    expect(build("duel-42")).toEqual(build("duel-42"));
  });

  test("10 questions follow the 40/30/30 mix", () => {
    const levels = build("mix").map((q) => q.level);
    expect(levels.filter((l) => l === "easy")).toHaveLength(4);
    expect(levels.filter((l) => l === "medium")).toHaveLength(3);
    expect(levels.filter((l) => l === "hard")).toHaveLength(3);
  });

  test("choice options contain the solution and have optionCount entries", () => {
    for (const question of build("options")) {
      if (question.mode.kind !== "choice") continue;
      expect(question.options).toHaveLength(question.mode.optionCount);
      expect(question.options).toContain(question.itemId);
    }
  });

  test("prompt is the lower-case flag code", () => {
    for (const question of build("prompt")) {
      expect(isFlagPrompt(question.prompt)).toBe(true);
      expect(question.prompt.code).toBe(question.itemId.toLowerCase());
    }
    expect(isFlagPrompt({ kind: "map", code: "td" })).toBe(false);
    expect(isFlagPrompt(null)).toBe(false);
  });

  test("typed answers in any language", () => {
    for (const text of ["tchad", "Chad", "Tschad"]) {
      expect(flagsQuiz.check(typed, { kind: "text", text }, "de")).toBe(true);
    }
    expect(flagsQuiz.check(typed, { kind: "text", text: "Niger" }, "de")).toBe(false);
  });

  test("choice answers", () => {
    const choice: Question<FlagPrompt> = {
      ...typed,
      level: "easy",
      mode: { kind: "choice", optionCount: 4 },
      options: ["NE", "TD", "ML", "SN"],
    };
    expect(flagsQuiz.check(choice, { kind: "choice", itemId: "TD" }, "en")).toBe(true);
    expect(flagsQuiz.check(choice, { kind: "choice", itemId: "NE" }, "en")).toBe(false);
  });
});
