// Requirements (T6c, changed on 2026-12-22): one hint per question, two per duel. A hint costs
// 200 points on a correct answer and every saved one brings 100 at the end; it survives a reload and cannot be used twice. The bot has two as well.
import { DUEL_CONFIG, HINTS_PER_DUEL, scoreAnswer, type DuelDifficulty } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import {
  botHintShown,
  localDuelReducer,
  myHintsLeft,
  type LocalDuelState,
} from "@/features/duel/local/local-duel-reducer";
import {
  newLocalDuel,
  resumeGame,
  saveGame,
  STORAGE_KEY,
  type GameId,
  type StoragePort,
} from "@/features/duel/local/local-duel-storage";
import { QUIZ_IDS, getQuizEntry } from "@/quiz/registry";

const START = 1_000_000;
const LIMIT = DUEL_CONFIG.roundMs;

const gameOf = (difficulty: DuelDifficulty, seed = 42): GameId => ({
  settings: { quizId: "flags", difficulty },
  seed,
  startedAt: START,
});

const hintAt = (state: LocalDuelState, ms = 1_000) =>
  localDuelReducer(state, { type: "hint", now: START + ms });

function answerAt(state: LocalDuelState, itemId: string, ms: number): LocalDuelState {
  const answer = { kind: "choice", itemId } as const;
  return localDuelReducer(state, { type: "answer", answer, now: START + ms });
}

function memoryStorage(): StoragePort & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe("the player's hint", () => {
  test("is given once per question and is possible again in the next one", () => {
    const first = hintAt(newLocalDuel(gameOf("medium"), "de"));
    expect(first.hint?.kind).toBe("remove");
    expect(hintAt(first, 2_000)).toBe(first);
    let state = localDuelReducer(first, { type: "tick", now: START + LIMIT });
    expect(state.results[0]?.hints.me).toBe(true);
    state = localDuelReducer(state, { type: "next", now: START + LIMIT });
    expect(state.hint).toBeNull();
  });

  test("costs 200 points on a correct answer, also after a reload", () => {
    const state = newLocalDuel(gameOf("medium"), "de");
    const solution = state.questions[0]?.itemId ?? "";
    const full = answerAt(state, solution, 3_000).me?.points;
    const answered = answerAt(hintAt(state), solution, 3_000);
    expect(answered.me?.points).toBe((full ?? 0) - 200);
    const closed = localDuelReducer(answered, { type: "tick", now: START + LIMIT });
    for (const [saved, ms] of [
      [answered, 3_000],
      [closed, closed.revealStartedAt - START],
    ] as const) {
      const storage = memoryStorage();
      saveGame(storage, gameOf("medium"), saved);
      const resumed = resumeGame(storage, "de", START + ms)?.initial;
      expect(resumed?.me).toEqual(answered.me);
      expect(resumed?.results).toEqual(saved.results);
    }
  });

  test("two per duel, also after a reload", () => {
    const game = gameOf("medium");
    let state = newLocalDuel(game, "de");
    let now = START;
    for (const left of [1, 0]) {
      state = localDuelReducer(state, { type: "hint", now });
      expect(myHintsLeft(state)).toBe(left);
      now += LIMIT;
      state = localDuelReducer(state, { type: "tick", now });
      expect(myHintsLeft(state)).toBe(left);
      state = localDuelReducer(state, { type: "next", now });
    }
    const storage = memoryStorage();
    saveGame(storage, game, state);
    const resumed = resumeGame(storage, "de", now)?.initial;
    if (!resumed) throw new Error("not resumed");
    for (const duel of [state, resumed]) {
      expect(myHintsLeft(duel)).toBe(0);
      expect(localDuelReducer(duel, { type: "hint", now }).hint).toBeNull();
    }
  });

  test("is refused after answering and at the deadline", () => {
    const state = newLocalDuel(gameOf("medium"), "de");
    const answered = answerAt(state, state.questions[0]?.itemId ?? "", 500);
    expect(hintAt(answered).hint).toBeNull();
    expect(hintAt(state, LIMIT).hint).toBeNull();
  });

  test("a removed option that is sent anyway counts as wrong", () => {
    const state = hintAt(newLocalDuel(gameOf("easy"), "de"));
    if (state.hint?.kind !== "remove") throw new Error("expected removed options");
    const mine = answerAt(state, state.hint.removed[0] ?? "", 2_000).me;
    expect(mine).toMatchObject({ correct: false, points: 0 });
  });

  test.each(QUIZ_IDS)("%s: hard shows the first letter in the player's language", (quizId) => {
    const { definition } = getQuizEntry(quizId);
    for (const locale of ["de", "en"]) {
      const game = { ...gameOf("hard"), settings: { quizId, difficulty: "hard" } as const };
      const state = hintAt(newLocalDuel(game, locale));
      const name = definition.itemName(state.questions[0]?.itemId ?? "", locale);
      expect(state.hint).toEqual({ kind: "letter", letter: name.charAt(0) });
    }
  });
});

describe("a reload with a hint", () => {
  test("keeps the hint with its letter, also in another language", () => {
    const game = gameOf("hard");
    const state = hintAt(newLocalDuel(game, "de"));
    const storage = memoryStorage();
    saveGame(storage, game, state);
    const resumed = resumeGame(storage, "en", START + 2_000)?.initial;
    expect(resumed?.hint).toEqual(state.hint);
  });

  test("drops a stored hint that does not fit the question", () => {
    const game = gameOf("medium");
    const state = newLocalDuel(game, "de");
    const solution = state.questions[0]?.itemId ?? "";
    for (const hint of [
      { kind: "letter", letter: "A" },
      { kind: "remove", removed: [solution] },
      { kind: "remove", removed: ["??"] },
      { kind: "other" },
    ]) {
      const storage = memoryStorage();
      saveGame(storage, game, state);
      const raw = storage.data.get(STORAGE_KEY) ?? "";
      storage.data.set(STORAGE_KEY, raw.replace('"hint":null', `"hint":${JSON.stringify(hint)}`));
      expect(resumeGame(storage, "de", START + 1_000)).toBeNull();
    }
  });
});

/** Hints the bot takes in each of 200 duels. */
const hinted = (difficulty: DuelDifficulty) =>
  Array.from(
    { length: 200 },
    (_, seed) => newLocalDuel(gameOf(difficulty, seed), "de").botHints.filter(Boolean).length,
  );
const sum = (counts: readonly number[]) => counts.reduce((total, count) => total + count, 0);

/** The bot takes a hint in round 1 and answers it correctly. */
const isRightWithHint = ({ botHints, botPlans }: LocalDuelState) =>
  botHints[0] === true && botPlans[0]?.correct === true;

describe("the bot's hint", () => {
  test("comes sometimes, more often on easier duels, never more than twice", () => {
    const [easy, medium, hard] = [hinted("easy"), hinted("medium"), hinted("hard")];
    expect(sum(easy)).toBeGreaterThan(sum(medium));
    expect(sum(medium)).toBeGreaterThan(sum(hard));
    expect(sum(hard)).toBeGreaterThan(0);
    expect(Math.max(...easy)).toBe(HINTS_PER_DUEL);
  });

  test("shows up halfway to its answer and costs it points like everybody else", () => {
    let seed = 0;
    while (!isRightWithHint(newLocalDuel(gameOf("easy", seed), "de"))) seed++;
    const state = newLocalDuel(gameOf("easy", seed), "de");
    const elapsed = state.botPlans[0]?.elapsedMs ?? 0;
    const tick = (ms: number) => localDuelReducer(state, { type: "tick", now: START + ms });
    expect(botHintShown(tick(elapsed / 2 - 100))).toBe(false);
    expect(botHintShown(tick(elapsed / 2 + 1))).toBe(true);
    const closed = tick(LIMIT);
    expect(closed.results[0]?.hints.opponent).toBe(true);
    expect(closed.results[0]?.opponent?.points).toBe(
      scoreAnswer({ correct: true, elapsedMs: elapsed, limitMs: LIMIT, hintUsed: true }),
    );
  });
});
