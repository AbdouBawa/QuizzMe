import { DUEL_CONFIG } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import {
  initLocalDuel,
  localDuelReducer,
  totalScores,
  type LocalDuelState,
} from "@/features/duel/local/local-duel-reducer";
import { getQuizEntry } from "@/features/duel/registry";
import { DEFAULT_SETTINGS, type DuelSettings } from "@/features/duel/types";

const START = 1_000_000;
const LIMIT = DUEL_CONFIG.roundMs;

function newDuel(): LocalDuelState {
  return initLocalDuel({
    definition: getQuizEntry("flags").definition,
    settings: DEFAULT_SETTINGS,
    locale: "de",
    seed: 42,
    now: START,
  });
}

function current(state: LocalDuelState) {
  const question = state.questions[state.round];
  if (!question) throw new Error("no question");
  return question;
}

const correctAnswer = (state: LocalDuelState) => {
  const q = current(state);
  return q.mode.kind === "choice"
    ? ({ kind: "choice", itemId: q.itemId } as const)
    : ({ kind: "text", text: getQuizEntry("flags").itemLabel(q.itemId, "en") } as const);
};

describe("local duel reducer", () => {
  test("same seed builds the same duel of 10 questions", () => {
    expect(newDuel().questions).toEqual(newDuel().questions);
    expect(newDuel().questions).toHaveLength(DUEL_CONFIG.roundCount);
  });

  test("own answer waits for the bot, then the round reveals", () => {
    let state = newDuel();
    const plan = state.botPlans[0];
    if (!plan) throw new Error("no plan");
    state = localDuelReducer(state, {
      type: "answer",
      answer: correctAnswer(state),
      now: START + 100,
    });
    expect(state.me?.points).toBeGreaterThan(900);
    expect(state.phase).toBe("question");
    state = localDuelReducer(state, { type: "tick", now: START + plan.elapsedMs });
    expect(state.phase).toBe("reveal");
    expect(state.results[0]?.opponent?.correct).toBe(plan.correct);
  });

  test("answers after the reveal are ignored", () => {
    let state = newDuel();
    state = localDuelReducer(state, { type: "tick", now: START + LIMIT });
    expect(state.phase).toBe("reveal");
    expect(state.results[0]?.me).toBeNull();
    const after = localDuelReducer(state, {
      type: "answer",
      answer: correctAnswer(state),
      now: START + LIMIT + 1,
    });
    expect(after).toBe(state);
  });

  test("a wrong answer scores 0", () => {
    let state = newDuel();
    state = localDuelReducer(state, {
      type: "answer",
      answer: { kind: "text", text: "xyz" },
      now: START + 50,
    });
    state = localDuelReducer(state, { type: "tick", now: START + LIMIT });
    expect(state.results[0]?.me).toMatchObject({ correct: false, points: 0 });
  });

  test("plays through to the end and sums the scores", () => {
    let state = newDuel();
    let now = START;
    for (let round = 0; round < DUEL_CONFIG.roundCount; round++) {
      state = localDuelReducer(state, {
        type: "answer",
        answer: correctAnswer(state),
        now: now + 10,
      });
      now += LIMIT;
      state = localDuelReducer(state, { type: "tick", now });
      expect(state.phase).toBe("reveal");
      state = localDuelReducer(state, { type: "next", now });
    }
    expect(state.phase).toBe("finished");
    expect(state.results).toHaveLength(DUEL_CONFIG.roundCount);
    expect(state.results.every((r) => r.me?.correct)).toBe(true);
    const scores = totalScores(state.results);
    expect(scores.me).toBe(state.results.reduce((sum, r) => sum + (r.me?.points ?? 0), 0));
  });
});

describe("late answers", () => {
  test("an answer after the time limit counts as no answer", () => {
    const state = localDuelReducer(newDuel(), {
      type: "answer",
      answer: { kind: "text", text: "x" },
      now: START + LIMIT,
    });
    expect(state.phase).toBe("reveal");
    expect(state.results[0]?.me).toBeNull();
  });
});

const buildAt = (difficulty: DuelSettings["difficulty"]) =>
  initLocalDuel({
    definition: getQuizEntry("flags").definition,
    settings: { ...DEFAULT_SETTINGS, difficulty },
    locale: "de",
    seed: 9,
    now: START,
  }).questions;

describe("difficulty", () => {
  test("easy: 4 options, medium: 6 options, hard: typing only", () => {
    expect(buildAt("easy").every((q) => q.options?.length === 4)).toBe(true);
    expect(buildAt("medium").every((q) => q.options?.length === 6)).toBe(true);
    expect(buildAt("hard").every((q) => q.options === null && q.mode.kind === "type")).toBe(true);
  });
});

describe("giving up", () => {
  test("forfeit ends the duel at once and marks it as given up", () => {
    const state = localDuelReducer(newDuel(), { type: "forfeit", now: START + 1_000 });
    expect(state.phase).toBe("finished");
    expect(state.forfeited).toBe(true);
  });

  test("forfeit works during the reveal and a finished duel stays unchanged", () => {
    let state = localDuelReducer(newDuel(), { type: "tick", now: START + LIMIT });
    expect(state.phase).toBe("reveal");
    state = localDuelReducer(state, { type: "forfeit", now: START + LIMIT + 1 });
    expect(state).toMatchObject({ phase: "finished", forfeited: true });
    expect(localDuelReducer(state, { type: "forfeit", now: START + LIMIT + 2 })).toBe(state);
  });

  test("a normal duel is not marked as given up", () => {
    expect(newDuel().forfeited).toBe(false);
  });
});
