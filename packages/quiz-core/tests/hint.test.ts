// Requirements (T6c, changed on 2026-12-22): the hint is a joker, two per player and duel and no
// cost in points. Easy and medium lose half of the answers (50:50), hard shows the first letter.
import { describe, expect, test } from "vitest";
import { createHint, evaluateHintRequest, hintBonus, hintsLeft } from "../src/hint/hint";
import { buildQuestions } from "../src/questions/build-questions";
import { createSeededRng } from "../src/ports/rng";
import { CONFIG, makeItems, tokenPrompt } from "./fixtures";

const items = makeItems({ easy: 20, medium: 20, hard: 20 });
const questionsOf = (seed: number) =>
  buildQuestions({ items, config: CONFIG, rng: createSeededRng(seed), prompt: tokenPrompt });

describe("createHint", () => {
  test("takes half of the options away, never the solution, always the same ones", () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const question of questionsOf(seed)) {
        if (question.options === null) continue;
        const hint = createHint(question, "Name", seed);
        if (hint.kind !== "remove") throw new Error("expected removed options");
        expect(new Set(hint.removed).size).toBe(question.options.length / 2);
        expect(hint.removed).not.toContain(question.itemId);
        for (const id of hint.removed) expect(question.options).toContain(id);
        expect(createHint(question, "Name", seed)).toEqual(hint);
      }
    }
  });

  test("a typed question shows the first letter of the name", () => {
    const question = questionsOf(1).find((q) => q.mode.kind === "type");
    if (!question) throw new Error("no typed question");
    expect(createHint(question, "Österreich", 1)).toEqual({ kind: "letter", letter: "Ö" });
    // Arabic: without the article, but "ألمانيا" only looks like it has one.
    expect(createHint(question, "الصين", 1)).toEqual({ kind: "letter", letter: "ص" });
    expect(createHint(question, "ألمانيا", 1)).toEqual({ kind: "letter", letter: "أ" });
  });
});

test("two hints per duel, never fewer than none left", () => {
  expect([0, 1, 2, 3].map((used) => hintsLeft(used))).toEqual([2, 1, 0, 0]);
  // Every hint that was saved is worth 100 points at the end.
  expect([0, 1, 2, 3].map((used) => hintBonus(used))).toEqual([200, 100, 0, 0]);
});

describe("evaluateHintRequest", () => {
  const round = { status: "open", startsAt: 100, deadline: 200 } as const;
  const ask = (now: number, alreadyAnswered = false) =>
    evaluateHintRequest({ round, alreadyAnswered, now });

  test("only open, before the deadline and before answering", () => {
    expect(ask(150)).toEqual({ ok: true });
    expect(ask(150, true)).toEqual({ ok: false, reason: "answered" });
    expect(ask(201)).toEqual({ ok: false, reason: "late" });
    expect(ask(99)).toEqual({ ok: false, reason: "not-open" });
  });
});
