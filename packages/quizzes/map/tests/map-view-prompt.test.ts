import { describe, expect, test } from "vitest";
import { mapQuiz, mapShapeKey, mapShapeRef } from "../src/logic";
import { isMapViewPrompt, targetShapeKey } from "../src/view/map-view-prompt";

describe("map prompt of an online duel", () => {
  test("marks the same shape as the local prompt, for every country", () => {
    for (const { id } of mapQuiz.items) {
      const shape = mapShapeRef(id) ?? "";
      const local = targetShapeKey({ kind: "map", countryId: id });
      expect(targetShapeKey({ kind: "map-shape", shape }), id).toBe(local);
      expect(local).toBe(mapShapeKey(id));
    }
  });

  test("a country without a shape and an unknown number mark nothing", () => {
    expect(mapShapeRef("TV")).toBeUndefined();
    expect(targetShapeKey({ kind: "map-shape", shape: "999" })).toBeUndefined();
  });

  test("only the two known prompts are accepted", () => {
    expect(isMapViewPrompt({ kind: "map", countryId: "TD" })).toBe(true);
    expect(isMapViewPrompt({ kind: "map-shape", shape: "148" })).toBe(true);
    for (const other of [
      null,
      "map",
      { kind: "map-shape" },
      { kind: "capital", countryId: "TD" },
    ]) {
      expect(isMapViewPrompt(other)).toBe(false);
    }
  });
});
