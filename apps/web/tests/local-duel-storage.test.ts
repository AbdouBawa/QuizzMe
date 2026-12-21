// Requirement: after a reload during a local bot game the player is back in the same game, with
// the remaining time continuing from absolute timestamps. Invalid data shows the setup instead.
import { DUEL_CONFIG } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import {
  initLocalDuel,
  localDuelReducer,
  type LocalDuelState,
} from "@/features/duel/local/local-duel-reducer";
import {
  clearGame,
  loadGame,
  restoreLocalDuel,
  saveGame,
  STORAGE_KEY,
  type GameId,
  type StoragePort,
} from "@/features/duel/local/local-duel-storage";
import { getQuizEntry } from "@/features/duel/registry";

const START = 5_000_000;
const LIMIT = DUEL_CONFIG.roundMs;
const REVEAL = DUEL_CONFIG.revealMs;
const GAME: GameId = {
  settings: { quizId: "capitals", difficulty: "medium" },
  seed: 77,
  startedAt: START,
};
const definition = getQuizEntry("capitals").definition;

function memoryStorage(): StoragePort & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const fresh = () =>
  initLocalDuel({
    definition,
    settings: GAME.settings,
    locale: "de",
    seed: GAME.seed,
    now: START,
  });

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
  const saved = loadGame(storage);
  if (!saved) throw new Error("nothing saved");
  return restoreLocalDuel({ saved, definition, locale: "de", now });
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
  test("a finished game comes back as finished (result screen)", () => {
    const storage = memoryStorage();
    saveGame(storage, GAME, localDuelReducer(fresh(), { type: "forfeit", now: START + 1 }));
    const after = restore(storage, START + 2);
    expect(after.phase).toBe("finished");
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
