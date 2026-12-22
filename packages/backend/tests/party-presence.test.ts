// Requirements (docs/research/lobby-plan.md): nobody waits for players who are gone; latecomers and
// players who come back play from the next question on; without players the game is over.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { advance, newConvex } from "./duel-setup";
import {
  answer,
  boardOf,
  byName,
  guest,
  join,
  meOf,
  nextQuestion,
  openGame,
  sitOut,
} from "./party-setup";

afterEach(() => {
  vi.useRealTimers();
});

const leave = (t: ReturnType<typeof newConvex>, inviteCode: string, n: number) =>
  t.mutation(api.party.lobby.leave, { token: guest(n), inviteCode });

describe("players who are gone", () => {
  test("after two missed questions nobody waits for them; waking up changes that", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    for (let index = 0; index < 2; index++) {
      await answer(t, inviteCode, 0);
      await answer(t, inviteCode, 1);
      expect((await boardOf(t, inviteCode)).phase).toBe("round-open");
      await advance(t, 15_000);
      await nextQuestion(t);
    }
    const board = await boardOf(t, inviteCode);
    expect(byName(board.players, 2).status).toBe("away");
    expect(board.round?.expected).toBe(2);
    await answer(t, inviteCode, 0);
    await answer(t, inviteCode, 1);
    expect((await boardOf(t, inviteCode)).phase).toBe("round-closed");
    await nextQuestion(t);
    await t.mutation(api.party.play.wake, { token: guest(2), inviteCode });
    expect(byName((await boardOf(t, inviteCode)).players, 2).status).toBe("here");
    expect((await boardOf(t, inviteCode)).round?.expected).toBe(3);
  });

  test("somebody who is away and answers is back in the next round", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    for (let index = 0; index < 2; index++) {
      await advance(t, 15_000);
      await nextQuestion(t);
    }
    await answer(t, inviteCode, 0);
    // Both are away, so the round still waits for the other one.
    expect((await boardOf(t, inviteCode)).phase).toBe("round-open");
    await advance(t, 15_000);
    const { players } = await boardOf(t, inviteCode);
    expect(byName(players, 0).status).toBe("here");
    expect(byName(players, 1).status).toBe("away");
  });

  test("whoever is away at the end gets no bonus for saved hints", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    for (let index = 0; index < 10; index++) {
      await answer(t, inviteCode, 0);
      // From the third question on nobody waits for the other one, so the round is closed already.
      if (index < 2) await advance(t, 15_000);
      if (index < 9) await nextQuestion(t);
    }
    const { phase, players } = await boardOf(t, inviteCode);
    expect(phase).toBe("finished");
    expect(byName(players, 0).hintBonus).toBeGreaterThan(0);
    expect(byName(players, 1)).toMatchObject({ hintBonus: 0, status: "away" });
  });

  test("the round closes at once when the last one it waits for leaves", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    await answer(t, inviteCode, 0);
    await answer(t, inviteCode, 1);
    await leave(t, inviteCode, 2);
    const board = await boardOf(t, inviteCode);
    expect(board.phase).toBe("round-closed");
    expect(board.players).toHaveLength(2);
  });

  test("the game is over at once when all have left, and nothing opens afterwards", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    await answer(t, inviteCode, 0);
    await answer(t, inviteCode, 1);
    await leave(t, inviteCode, 0);
    await leave(t, inviteCode, 1);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const rounds = await t.run(async (ctx) => await ctx.db.query("partyRounds").collect());
    expect(rounds.map(({ status }) => status)).toEqual(["closed"]);
    const preview = await t.query(api.party.view.me, { token: guest(0), inviteCode });
    expect(preview).toMatchObject({ role: "visitor", phase: "finished", playerCount: 0 });
  });
});

describe("latecomers", () => {
  test("play from the next question on, with no points, no bonus and only their rounds", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    await join(t, inviteCode, 2);
    expect((await meOf(t, inviteCode, 2)).firstRound).toBe(1);
    expect((await boardOf(t, inviteCode)).round?.expected).toBe(2);
    await expect(answer(t, inviteCode, 2)).rejects.toThrow("not-in-round");
    await answer(t, inviteCode, 0);
    await answer(t, inviteCode, 1);
    await nextQuestion(t);
    expect((await boardOf(t, inviteCode)).round?.expected).toBe(3);
    await answer(t, inviteCode, 2);
    await sitOut(t);
    const { players } = await boardOf(t, inviteCode);
    expect(byName(players, 2)).toMatchObject({ hintBonus: 0, played: true });
    expect(byName(players, 2).score).toBeGreaterThan(0);
    const me = await meOf(t, inviteCode, 2);
    expect(me.earnsBonus).toBe(false);
    expect(me.results?.map(({ index }) => index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  test("whoever comes back keeps the points but not the bonus", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    for (const n of [0, 1, 2]) await answer(t, inviteCode, n);
    const { score } = byName((await boardOf(t, inviteCode)).players, 2);
    expect(score).toBeGreaterThan(0);
    await leave(t, inviteCode, 2);
    await nextQuestion(t);
    await join(t, inviteCode, 2);
    await sitOut(t);
    const { players } = await boardOf(t, inviteCode);
    expect(byName(players, 2)).toMatchObject({ score, hintBonus: 0, status: "away" });
    const { results } = await meOf(t, inviteCode, 2);
    expect(results?.map(({ index }) => index)).toEqual([0, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
