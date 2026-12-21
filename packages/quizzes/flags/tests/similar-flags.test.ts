import { countries } from "@quizzme/geo-data";
import { createSeededRng, DEFAULT_ANSWER_MODES, DEFAULT_MIX } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { flagsQuiz, similarFlags } from "../src/logic";

const ids = new Set(countries.map((country) => country.id));

describe("similarFlags", () => {
  test("every id is a known country, never the country itself, no duplicates", () => {
    for (const country of countries) {
      const list = similarFlags(country.id);
      expect(list.every((id) => ids.has(id))).toBe(true);
      expect(list).not.toContain(country.id);
      expect(new Set(list).size).toBe(list.length);
    }
  });

  test("with the continent fallback every country has at least 5 candidates", () => {
    for (const country of countries) {
      const sameContinent = countries.filter(
        (other) => other.continent === country.continent && other.id !== country.id,
      );
      const candidates = new Set([...similarFlags(country.id), ...sameContinent.map((c) => c.id)]);
      expect(candidates.size).toBeGreaterThanOrEqual(5);
    }
  });

  test("known look-alikes come first", () => {
    expect(similarFlags("NO").slice(0, 4).toSorted()).toEqual(["DK", "FI", "IS", "SE"]);
    expect(similarFlags("TD").slice(0, 3)).toContain("RO");
    expect(similarFlags("ID").slice(0, 3)).toContain("MC");
    expect(similarFlags("IE").slice(0, 3)).toContain("CI");
    expect(similarFlags("SK").slice(0, 4)).toEqual(expect.arrayContaining(["SI", "RS"]));
    expect(similarFlags("AD").slice(0, 3)).toEqual(expect.arrayContaining(["RO", "MD"]));
    expect(similarFlags("BH")[0]).toBe("QA");
    expect(similarFlags("DE")[0]).toBe("BE");
    expect(similarFlags("SN").slice(0, 3)).toContain("ML");
  });
});

test("flag options are look-alikes: Norway gets Nordic crosses", () => {
  const config = {
    count: 197,
    mix: DEFAULT_MIX,
    answerModes: { ...DEFAULT_ANSWER_MODES, hard: DEFAULT_ANSWER_MODES.easy },
  };
  const question = flagsQuiz
    .buildQuestions(config, createSeededRng("nordic"))
    .find((q) => q.itemId === "NO");
  const others = (question?.options ?? []).filter((id) => id !== "NO");
  expect(others.length).toBeGreaterThanOrEqual(3);
  // NO is easy (4 options): 3 distractors drawn from the 4 best look-alikes.
  const best = similarFlags("NO").slice(0, 4);
  expect(others.every((id) => best.includes(id))).toBe(true);
});
