import {
  createSeededRng,
  DEFAULT_ANSWER_MODES,
  DEFAULT_MIX,
  type Question,
} from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { isMapPrompt, isOnMap, MAP_QUIZ_ID, mapQuiz, type MapPrompt } from "../src/logic";

const config = { count: 10, mix: DEFAULT_MIX, answerModes: DEFAULT_ANSWER_MODES };
const build = (seed: string) => mapQuiz.buildQuestions(config, createSeededRng(seed));

const typed: Question<MapPrompt> = {
  index: 0,
  itemId: "TD",
  level: "hard",
  mode: { kind: "type" },
  prompt: { kind: "map", countryId: "TD" },
  options: null,
};

describe("mapQuiz", () => {
  test("id and items: only countries on the map", () => {
    expect(mapQuiz.id).toBe(MAP_QUIZ_ID);
    expect(mapQuiz.items.length).toBeGreaterThan(190);
    expect(mapQuiz.items.every((item) => isOnMap(item.id))).toBe(true);
    expect(mapQuiz.items.map((item) => item.id)).not.toContain("TV");
  });

  test("same seed gives the same questions", () => {
    expect(build("duel-42")).toEqual(build("duel-42"));
  });

  test("questions and options only use countries on the map", () => {
    for (let seed = 0; seed < 30; seed += 1) {
      for (const question of build(`seed-${String(seed)}`)) {
        expect(isOnMap(question.itemId)).toBe(true);
        for (const option of question.options ?? []) expect(isOnMap(option)).toBe(true);
      }
    }
  });

  test("prompt is exactly { kind, countryId }", () => {
    for (const question of build("prompt")) {
      expect(question.prompt).toEqual({ kind: "map", countryId: question.itemId });
      expect(Object.keys(question.prompt).toSorted()).toEqual(["countryId", "kind"]);
      expect(isMapPrompt(question.prompt)).toBe(true);
    }
    expect(isMapPrompt({ kind: "flag", code: "td" })).toBe(false);
    expect(isMapPrompt(null)).toBe(false);
  });

  test("typed answers: names in any language, aliases, typos", () => {
    for (const text of ["tchad", "Chad", "Tschad", "Tchadd"]) {
      expect(mapQuiz.check(typed, { kind: "text", text }, "de")).toBe(true);
    }
    expect(mapQuiz.check(typed, { kind: "text", text: "Niger" }, "de")).toBe(false);
  });

  test("choice answers", () => {
    const choice: Question<MapPrompt> = {
      ...typed,
      level: "easy",
      mode: { kind: "choice", optionCount: 4 },
      options: ["NE", "TD", "ML", "SN"],
    };
    expect(mapQuiz.check(choice, { kind: "choice", itemId: "TD" }, "en")).toBe(true);
    expect(mapQuiz.check(choice, { kind: "choice", itemId: "NE" }, "en")).toBe(false);
  });
});
