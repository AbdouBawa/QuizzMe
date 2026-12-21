import { expect, test } from "vitest";
import { buildQuestions } from "../src/questions/build-questions";
import { toPublicQuestion } from "../src/model/question";
import { createSeededRng } from "../src/ports/rng";
import { CONFIG, makeItems, tokenPrompt } from "./fixtures";

const items = makeItems({ easy: 20, medium: 20, hard: 20 });

test("serialized PublicQuestion contains no solution fields", () => {
  const questions = buildQuestions({
    items,
    config: CONFIG,
    rng: createSeededRng(1),
    prompt: tokenPrompt,
  });
  for (const question of questions) {
    const json = JSON.stringify(toPublicQuestion(question));
    expect(json).not.toContain("itemId");
    if (question.mode.kind === "type") expect(json).not.toContain(question.itemId);
    expect(Object.keys(toPublicQuestion(question)).toSorted()).toEqual(
      ["index", "level", "mode", "options", "prompt"].toSorted(),
    );
  }
});

test("toPublicQuestion drops extra fields a caller might have added", () => {
  const question = {
    index: 0,
    itemId: "TD",
    level: "hard",
    mode: { kind: "type" },
    prompt: "x",
    options: null,
    secret: 1,
  } as const;
  expect(toPublicQuestion(question)).toEqual({
    index: 0,
    level: "hard",
    mode: { kind: "type" },
    prompt: "x",
    options: null,
  });
});

test("the solution is spread over all option positions", () => {
  const positions = new Set<number>();
  for (let seed = 0; seed < 50; seed++) {
    const questions = buildQuestions({
      items,
      config: CONFIG,
      rng: createSeededRng(seed),
      prompt: tokenPrompt,
    });
    for (const question of questions) {
      if (question.options?.length === 4) positions.add(question.options.indexOf(question.itemId));
    }
  }
  expect([...positions].toSorted()).toEqual([0, 1, 2, 3]);
});
