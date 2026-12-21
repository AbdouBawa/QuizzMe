import { countries, EXCLUDED_COUNTRY_IDS } from "@quizzme/geo-data";
import { createSeededRng, DEFAULT_ANSWER_MODES, DEFAULT_MIX } from "@quizzme/quiz-core";
import { expect, test } from "vitest";
import { isOnMap, mapNeighbors, mapQuiz } from "../src/logic";

const mapIds = countries.filter((country) => isOnMap(country.id)).map((country) => country.id);

// The generated lists have 8 entries; excluded countries are dropped when the list is loaded.
const MIN_NEIGHBORS = 8 - EXCLUDED_COUNTRY_IDS.length;

test("every map country has enough nearby map countries, never itself or an excluded one", () => {
  for (const id of mapIds) {
    const list = mapNeighbors(id);
    expect(list.length).toBeGreaterThanOrEqual(MIN_NEIGHBORS);
    expect(list.some((other) => EXCLUDED_COUNTRY_IDS.includes(other))).toBe(false);
    expect(list).not.toContain(id);
    expect(list.every((other) => isOnMap(other))).toBe(true);
    expect(new Set(list).size).toBe(list.length);
  }
});

test("shared borders come first", () => {
  expect(mapNeighbors("DE")).toEqual(expect.arrayContaining(["FR", "PL", "AT", "CH", "NL"]));
  expect(mapNeighbors("NO").slice(0, 3)).toContain("SE");
  expect(mapNeighbors("NZ").slice(0, 3)).toContain("FJ");
});

test("map options for Germany are its neighbors", () => {
  const config = {
    count: mapIds.length,
    mix: DEFAULT_MIX,
    answerModes: { ...DEFAULT_ANSWER_MODES, hard: DEFAULT_ANSWER_MODES.medium },
  };
  const question = mapQuiz
    .buildQuestions(config, createSeededRng("de"))
    .find((q) => q.itemId === "DE");
  const others = (question?.options ?? []).filter((id) => id !== "DE");
  expect(others.length).toBeGreaterThanOrEqual(3);
  expect(others.every((id) => mapNeighbors("DE").includes(id))).toBe(true);
});
