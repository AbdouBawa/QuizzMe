import { createHint, createSeededRng, DUEL_DIFFICULTIES, DUEL_PRESETS } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { cities, citiesQuiz, distanceKm, getCity } from "../src/logic";

const duel = (difficulty: "easy" | "medium" | "hard", seed = 1) =>
  citiesQuiz.buildQuestions({ count: 10, ...DUEL_PRESETS[difficulty] }, createSeededRng(seed));

describe("city quiz", () => {
  test.each(DUEL_DIFFICULTIES)("%s: 10 different cities, the same for the same seed", (level) => {
    const questions = duel(level);
    expect(new Set(questions.map((question) => question.itemId)).size).toBe(10);
    expect(duel(level)).toEqual(questions);
  });

  test.each([
    ["easy", 4],
    ["medium", 6],
  ] as const)("%s: %i options, none too close to tell apart from the point", (level, count) => {
    for (let seed = 0; seed < 20; seed++) {
      for (const { itemId, options } of duel(level, seed)) {
        expect(options).toHaveLength(count);
        expect(options).toContain(itemId);
        const solution = getCity(itemId);
        for (const other of (options ?? []).filter((id) => id !== itemId)) {
          const city = getCity(other);
          if (!solution || !city) throw new Error("unknown city");
          expect(distanceKm(solution, city)).toBeGreaterThanOrEqual(150);
        }
      }
    }
  });

  test("wrong options are cities nearby", () => {
    const question = citiesQuiz.buildQuestion(
      { itemId: "paris", mode: { kind: "choice", optionCount: 4 } },
      createSeededRng(3),
    );
    const paris = getCity("paris");
    for (const id of question.options ?? []) {
      const city = getCity(id);
      if (!paris || !city) throw new Error("unknown city");
      expect(distanceKm(paris, city), id).toBeLessThan(1000);
    }
  });

  test("hard: typed, with typos, other languages and aliases; the joker gives the letter", () => {
    const [question] = duel("hard");
    if (!question) throw new Error("no question");
    expect(question.options).toBeNull();
    const city = getCity(question.itemId);
    if (!city) throw new Error("unknown city");
    expect(citiesQuiz.check(question, { kind: "text", text: city.names.ar }, "de")).toBe(true);
    expect(citiesQuiz.check(question, { kind: "text", text: "xyz" }, "de")).toBe(false);
    expect(createHint(question, citiesQuiz.itemName(city.id, "de"), 1)).toEqual({
      kind: "letter",
      letter: city.names.de.charAt(0),
    });
    const nyc = citiesQuiz.buildQuestion(
      { itemId: "newyorkcity", mode: { kind: "type" } },
      createSeededRng(0),
    );
    expect(citiesQuiz.check(nyc, { kind: "text", text: "NYC" }, "en")).toBe(true);
  });

  test.each([4, 6])("every city can be asked with %i options", (optionCount) => {
    for (const { id } of cities) {
      const { options } = citiesQuiz.buildQuestion(
        { itemId: id, mode: { kind: "choice", optionCount } },
        createSeededRng(2),
      );
      expect(new Set(options).size, id).toBe(optionCount);
      expect(options, id).toContain(id);
    }
  });
});
