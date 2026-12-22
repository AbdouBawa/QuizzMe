// Requirement (user, 2026-12-22): a reload must not open the door for cheating. The clock goes on
// while the page is away, and edited progress in the browser storage gives nothing.
import { DUEL_CONFIG } from "@quizzme/quiz-core";
import { describe, expect, test } from "vitest";
import { localDuelReducer, type LocalDuelState } from "@/features/duel/local/local-duel-reducer";
import { newLocalDuel, type GameId } from "@/features/duel/local/local-duel-storage";
import { recheck } from "@/features/duel/local/recheck-progress";

const START = 1_000_000;
const GAME: GameId = {
  settings: { quizId: "flags", difficulty: "medium" },
  seed: 42,
  startedAt: START,
};
const fresh = () => newLocalDuel(GAME, "de");

/** Round 1 closed with a wrong answer of the player. */
function closedRound(): LocalDuelState {
  const state = fresh();
  const question = state.questions[0];
  const itemId = question?.options?.find((id) => id !== question.itemId) ?? "";
  const answer = { kind: "choice", itemId } as const;
  const answered = localDuelReducer(state, { type: "answer", answer, now: START + 1_000 });
  return localDuelReducer(answered, { type: "tick", now: START + DUEL_CONFIG.roundMs });
}
const NOW = START + DUEL_CONFIG.roundMs;

describe("saved progress is worked out again", () => {
  test("honest progress stays as it is", () => {
    const state = closedRound();
    const checked = recheck(fresh(), state, NOW);
    expect(checked?.results).toEqual(state.results);
    expect(checked?.me).toEqual(state.me);
  });

  test("edited points and right/wrong are thrown away", () => {
    const state = closedRound();
    const results = state.results.map((result) => ({
      ...result,
      me: result.me && { ...result.me, correct: true, points: 99_999 },
      opponent: null,
    }));
    expect(recheck(fresh(), { ...state, results }, NOW)?.results).toEqual(state.results);
  });

  test("a start time in the future (more time) or before the duel ends the game", () => {
    const state = fresh();
    expect(recheck(state, { ...state, roundStartedAt: START + 5_000 }, START + 1_000)).toBeNull();
    expect(recheck(state, { ...state, revealStartedAt: START + 5_000 }, START + 1_000)).toBeNull();
    expect(recheck(state, { ...state, roundStartedAt: START - 5_000 }, START + 1_000)).toBeNull();
    expect(recheck(state, state, START + 1_000)).not.toBeNull();
  });
});
