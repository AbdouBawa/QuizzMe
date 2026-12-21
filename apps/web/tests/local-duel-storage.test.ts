// Requirement: after a reload during a local bot game the player is back in the same game, with
// the remaining time continuing from absolute timestamps. Invalid data shows the setup instead.
import { DUEL_CONFIG } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { localDuelReducer, type LocalDuelState } from "@/features/duel/local/local-duel-reducer";
import {
  clearGame,
  loadGame,
  newLocalDuel,
  resumeGame,
  saveGame,
  STORAGE_KEY,
  type GameId,
  type StoragePort,
} from "@/features/duel/local/local-duel-storage";

const START = 5_000_000;
const LIMIT = DUEL_CONFIG.roundMs;
const REVEAL = DUEL_CONFIG.revealMs;
const GAME: GameId = {
  settings: { quizId: "capitals", difficulty: "medium" },
  seed: 77,
  startedAt: START,
};

function memoryStorage(): StoragePort & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const fresh = () => newLocalDuel(GAME, "de");

/** The state after the player answered round 0 at 2 s. */
function answeredOnce(): LocalDuelState {
  const state = fresh();
  const question = state.questions[0];
  if (!question?.options) throw new Error("medium has options");
  return localDuelReducer(state, {
    type: "answer",
    answer: { kind: "choice", itemId: question.itemId },
    now: START + 2_000,
  });
}

function restore(storage: StoragePort, now: number): LocalDuelState {
  const resumed = resumeGame(storage, "de", now);
  if (!resumed) throw new Error("nothing to resume");
  expect(resumed.game).toEqual(GAME);
  return resumed.initial;
}

/** Plays the whole duel to its normal end: answers every round, waits for the bot, goes on. */
function playedToTheEnd(): LocalDuelState {
  let state = fresh();
  while (state.phase !== "finished") {
    const { roundStartedAt, round, questions } = state;
    const itemId = questions[round]?.itemId ?? "";
    const answer = { kind: "choice", itemId } as const;
    state = localDuelReducer(state, { type: "answer", answer, now: roundStartedAt + 1_000 });
    state = localDuelReducer(state, { type: "tick", now: roundStartedAt + LIMIT });
    state = localDuelReducer(state, { type: "next", now: roundStartedAt + LIMIT + REVEAL });
  }
  return state;
}

describe("save and restore", () => {
  test("restoring gives the same game: questions, bot, own answer, scores", () => {
    const before = answeredOnce();
    const storage = memoryStorage();
    saveGame(storage, GAME, before);
    const after = restore(storage, START + 3_000);
    expect(after.questions).toEqual(before.questions);
    expect(after.botPlans).toEqual(before.botPlans);
    expect(after.me).toEqual(before.me);
    expect(after.round).toBe(before.round);
    expect(after.roundStartedAt).toBe(START);
    expect(after.phase).toBe("question");
  });

  test("the time keeps running: the round start does not move, the clock is the current time", () => {
    const storage = memoryStorage();
    saveGame(storage, GAME, fresh());
    const after = restore(storage, START + 4_000);
    expect(after.roundStartedAt).toBe(START);
    expect(after.now - after.roundStartedAt).toBe(4_000);
  });

  test("a restored reveal continues with the remaining pause", () => {
    const closed = localDuelReducer(fresh(), { type: "tick", now: START + LIMIT });
    expect(closed.phase).toBe("reveal");
    const storage = memoryStorage();
    saveGame(storage, GAME, closed);
    const after = restore(storage, START + LIMIT + 1_000);
    expect(after.phase).toBe("reveal");
    expect(DUEL_CONFIG.revealMs - (after.now - after.revealStartedAt)).toBe(REVEAL - 1_000);
    expect(after.results).toEqual(closed.results);
  });
});

describe("a deadline that passed during the reload", () => {
  test("an expired question closes with no answer and moves on like the timer would", () => {
    const storage = memoryStorage();
    saveGame(storage, GAME, fresh());
    const after = restore(storage, START + LIMIT + 500);
    expect(after.phase).toBe("reveal");
    expect(after.results).toHaveLength(1);
    expect(after.results[0]?.me).toBeNull();
  });

  test("an expired reveal starts the next round at its original start time", () => {
    const storage = memoryStorage();
    saveGame(storage, GAME, fresh());
    const after = restore(storage, START + LIMIT + REVEAL + 2_000);
    expect(after.phase).toBe("question");
    expect(after.round).toBe(1);
    expect(after.roundStartedAt).toBe(START + LIMIT + REVEAL);
    expect(after.results).toHaveLength(1);
  });

  test("a long absence finishes the game", () => {
    const storage = memoryStorage();
    saveGame(storage, GAME, fresh());
    const after = restore(storage, START + (LIMIT + REVEAL) * DUEL_CONFIG.roundCount + 10_000);
    expect(after.phase).toBe("finished");
    expect(after.results).toHaveLength(DUEL_CONFIG.roundCount);
  });
});

describe("a finished game and clearing", () => {
  test("a duel played to its end comes back as the same result", () => {
    const before = playedToTheEnd();
    expect(before.results).toHaveLength(DUEL_CONFIG.roundCount);
    const storage = memoryStorage();
    saveGame(storage, GAME, before);
    const after = restore(storage, before.now + 60_000);
    expect(after.phase).toBe("finished");
    expect(after.forfeited).toBe(false);
    expect(after.results).toEqual(before.results);
  });

  test("clearing removes the saved game", () => {
    const storage = memoryStorage();
    saveGame(storage, GAME, fresh());
    clearGame(storage);
    expect(loadGame(storage)).toBeNull();
  });
});

type Memory = ReturnType<typeof memoryStorage>;

function savedFresh(): Memory {
  const storage = memoryStorage();
  saveGame(storage, GAME, fresh());
  return storage;
}

function stored(storage: Memory): Record<string, unknown> {
  const parsed: unknown = JSON.parse(storage.data.get(STORAGE_KEY) ?? "{}");
  return typeof parsed === "object" && parsed !== null
    ? Object.fromEntries(Object.entries(parsed))
    : {};
}

function write(storage: Memory, value: unknown): void {
  storage.data.set(STORAGE_KEY, JSON.stringify(value));
}

/** One closed round, with some of its fields changed. */
function withFirstResult(change: Record<string, unknown>): Memory {
  const storage = memoryStorage();
  saveGame(storage, GAME, localDuelReducer(fresh(), { type: "tick", now: START + LIMIT }));
  const base = stored(storage);
  const progress = base.progress as { results: object[] };
  write(storage, {
    ...base,
    progress: { ...progress, results: [{ ...progress.results[0], ...change }] },
  });
  return storage;
}

describe("saved rounds must belong to the questions of this duel", () => {
  test("unchanged: resumed; another country or round number: ignored", () => {
    const now = START + LIMIT + 1;
    expect(resumeGame(withFirstResult({}), "de", now)).not.toBeNull();
    const other = fresh().questions[1]?.itemId;
    expect(resumeGame(withFirstResult({ itemId: other }), "de", now)).toBeNull();
    expect(resumeGame(withFirstResult({ index: 1 }), "de", now)).toBeNull();
  });
});

describe("invalid or old data is ignored", () => {
  test("nothing, garbage, wrong version", () => {
    expect(loadGame(null)).toBeNull();
    expect(loadGame(memoryStorage())).toBeNull();
    const storage = memoryStorage();
    storage.data.set(STORAGE_KEY, "{not json");
    expect(loadGame(storage)).toBeNull();
    write(storage, { ...stored(savedFresh()), version: 0 });
    expect(loadGame(storage)).toBeNull();
  });

  test("unknown quiz or difficulty, bad numbers, wrong phase, wrong round count", () => {
    const base = stored(savedFresh());
    const game = { ...(base.game as object), settings: { quizId: "nope", difficulty: "medium" } };
    const progress = base.progress as Record<string, unknown>;
    const storage = memoryStorage();
    for (const broken of [
      { ...base, game },
      { ...base, game: { ...(base.game as object), seed: "x" } },
      { ...base, progress: { ...progress, phase: "lobby" } },
      { ...base, progress: { ...progress, round: 99 } },
      { ...base, progress: { ...progress, roundStartedAt: null } },
      { ...base, progress: { ...progress, me: { answer: 1 } } },
      { ...base, progress: { ...progress, results: [{}] } },
      { ...base, progress: { ...progress, phase: "reveal" } },
    ]) {
      write(storage, broken);
      expect(loadGame(storage)).toBeNull();
    }
  });
});
