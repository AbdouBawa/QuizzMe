import { countries } from "@quizzme/geo-data";
import {
  createSeededRng,
  DEFAULT_ANSWER_MODES,
  DEFAULT_MIX,
  type Question,
} from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { CAPITALS_QUIZ_ID, capitalsQuiz, isCapitalPrompt, type CapitalPrompt } from "../src/logic";

const config = { count: 10, mix: DEFAULT_MIX, answerModes: DEFAULT_ANSWER_MODES };
const build = (seed: string) => capitalsQuiz.buildQuestions(config, createSeededRng(seed));
const countryIds = new Set(countries.map((country) => country.id));

const typed: Question<CapitalPrompt> = {
  index: 0,
  itemId: "DK",
  level: "hard",
  mode: { kind: "type" },
  prompt: { kind: "capital", countryId: "DK" },
  options: null,
};

describe("capitalsQuiz", () => {
  test("id and items", () => {
    expect(capitalsQuiz.id).toBe(CAPITALS_QUIZ_ID);
    expect(capitalsQuiz.items).toHaveLength(countries.length);
  });

  test("same seed gives the same questions", () => {
    expect(build("duel-42")).toEqual(build("duel-42"));
    expect(build("duel-42")).not.toEqual(build("duel-43"));
  });

  test("choice options are country ids and contain the solution", () => {
    for (const question of build("options")) {
      if (question.mode.kind !== "choice") continue;
      expect(question.options).toHaveLength(question.mode.optionCount);
      expect(question.options).toContain(question.itemId);
      for (const id of question.options ?? []) expect(countryIds.has(id)).toBe(true);
    }
  });

  test("prompt names the country of the question", () => {
    for (const question of build("prompt")) {
      expect(isCapitalPrompt(question.prompt)).toBe(true);
      expect(question.prompt.countryId).toBe(question.itemId);
    }
    expect(isCapitalPrompt({ kind: "flag", countryId: "DK" })).toBe(false);
    expect(isCapitalPrompt(null)).toBe(false);
  });

  test("typed answers in any language, with alias and typo", () => {
    for (const text of ["Kopenhagen", "Copenhagen", "Copenhague", "København", "Kopenhagn"]) {
      expect(capitalsQuiz.check(typed, { kind: "text", text }, "de"), text).toBe(true);
    }
    for (const text of ["Stockholm", "Dänemark", "Oslo", ""]) {
      expect(capitalsQuiz.check(typed, { kind: "text", text }, "de"), text).toBe(false);
    }
  });

  test("choice answers", () => {
    const choice: Question<CapitalPrompt> = {
      ...typed,
      level: "easy",
      mode: { kind: "choice", optionCount: 4 },
      options: ["SE", "DK", "NO", "FI"],
    };
    expect(capitalsQuiz.check(choice, { kind: "choice", itemId: "DK" }, "en")).toBe(true);
    expect(capitalsQuiz.check(choice, { kind: "choice", itemId: "SE" }, "en")).toBe(false);
  });
});

describe("typed answers in Arabic", () => {
  test("usual spellings and other names of a capital", () => {
    const cases = [
      ["BD", "داكا", true],
      ["SN", "داكا", false],
      ["SN", "داكار", true],
      ["PS", "رام الله", true],
      ["PS", "القدس", true],
      ["IN", "دلهي", true],
    ] as const;
    for (const [itemId, text, right] of cases) {
      const answer = { kind: "text", text } as const;
      expect(capitalsQuiz.check({ ...typed, itemId }, answer, "ar"), text).toBe(right);
    }
  });
});
