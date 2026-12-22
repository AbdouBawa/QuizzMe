import { describe, expect, test } from "vitest";
import { checkAnswer } from "../src/answer/check";
import { createNameIndex } from "../src/answer/name-index";
import type { Question } from "../src/model/question";
import { scoreAnswer } from "../src/scoring/score";
import { createFixedClock } from "../src/ports/clock";

const names = createNameIndex([
  { id: "TD", names: ["Tschad", "Chad"] },
  { id: "NE", names: ["Niger"] },
]);
const choice: Question = {
  index: 0,
  itemId: "TD",
  level: "easy",
  mode: { kind: "choice", optionCount: 2 },
  prompt: null,
  options: ["NE", "TD"],
};
const typed: Question = { ...choice, level: "hard", mode: { kind: "type" }, options: null };

describe("checkAnswer", () => {
  test("choice", () => {
    expect(checkAnswer(choice, { kind: "choice", itemId: "TD" }, names)).toBe(true);
    expect(checkAnswer(choice, { kind: "choice", itemId: "NE" }, names)).toBe(false);
    expect(checkAnswer(choice, { kind: "text", text: "Chad" }, names)).toBe(false);
  });

  test("typed", () => {
    expect(checkAnswer(typed, { kind: "text", text: "chad" }, names)).toBe(true);
    expect(checkAnswer(typed, { kind: "text", text: "Tschadd" }, names)).toBe(true);
    expect(checkAnswer(typed, { kind: "text", text: "Niger" }, names)).toBe(false);
    expect(checkAnswer(typed, { kind: "choice", itemId: "TD" }, names)).toBe(false);
  });
});

describe("scoreAnswer", () => {
  test("500 plus a linear time bonus", () => {
    expect(scoreAnswer({ correct: true, elapsedMs: 0, limitMs: 10_000, hintUsed: false })).toBe(
      1000,
    );
    expect(scoreAnswer({ correct: true, elapsedMs: 2_500, limitMs: 10_000, hintUsed: false })).toBe(
      875,
    );
    expect(
      scoreAnswer({ correct: true, elapsedMs: 10_000, limitMs: 10_000, hintUsed: false }),
    ).toBe(500);
  });

  test("wrong, late or broken input gives 0", () => {
    expect(scoreAnswer({ correct: false, elapsedMs: 0, limitMs: 10_000, hintUsed: false })).toBe(0);
    expect(
      scoreAnswer({ correct: true, elapsedMs: 10_001, limitMs: 10_000, hintUsed: false }),
    ).toBe(0);
    expect(scoreAnswer({ correct: true, elapsedMs: 0, limitMs: 0, hintUsed: false })).toBe(0);
    expect(scoreAnswer({ correct: true, elapsedMs: -50, limitMs: 10_000, hintUsed: false })).toBe(
      1000,
    );
  });

  test("works with the fixed clock", () => {
    const clock = createFixedClock(1_000);
    const start = clock.now();
    clock.advance(4_000);
    expect(
      scoreAnswer({
        correct: true,
        elapsedMs: clock.now() - start,
        limitMs: 8_000,
        hintUsed: false,
      }),
    ).toBe(750);
  });

  test("a hint takes 200 off a correct answer and never goes below 0", () => {
    const answer = { elapsedMs: 2_500, limitMs: 10_000, hintUsed: true };
    expect(scoreAnswer({ ...answer, correct: true })).toBe(675);
    expect(scoreAnswer({ ...answer, correct: true, elapsedMs: 10_000 })).toBe(300);
    expect(scoreAnswer({ ...answer, correct: false })).toBe(0);
  });
});
