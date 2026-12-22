// Requirements (docs/research/lobby-plan.md): up to eight players join with a code; only the host
// chooses, removes and starts; the party goes on when somebody leaves, also the host.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { advance, newConvex } from "./duel-setup";
import {
  answer,
  boardOf,
  byName,
  ensure,
  guest,
  join,
  meOf,
  nextQuestion,
  openGame,
  sitOut,
  waitingRoom,
} from "./party-setup";

afterEach(() => {
  vi.useRealTimers();
});

const names = (board: { players: readonly { name: string }[] }) =>
  board.players.map(({ name }) => name);

describe("joining", () => {
  test("everybody sees everybody, joining twice changes nothing", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 3);
    await join(t, inviteCode.toLowerCase(), 2);
    const board = await boardOf(t, inviteCode, 2);
    expect(names(board)).toEqual(["P1", "P2", "P3"]);
    expect(board).toMatchObject({ phase: "lobby", hostSeat: 1, round: null, roundCount: 10 });
  });

  test("the ninth player is told that the party is full, also in the preview", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 8);
    await expect(join(t, inviteCode, 8)).rejects.toThrow("party-full");
    expect(await t.query(api.party.view.me, { token: guest(8), inviteCode })).toMatchObject({
      role: "visitor",
      canJoin: "full",
      playerCount: 8,
    });
    await t.mutation(api.party.lobby.leave, { token: guest(3), inviteCode });
    await join(t, inviteCode, 8);
    expect(names(await boardOf(t, inviteCode))).toHaveLength(8);
  });

  test("two at once for the last place: only one gets it", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 7);
    await ensure(t, 7);
    await ensure(t, 8);
    const target = (n: number) => ({ token: guest(n), inviteCode });
    const results = await Promise.allSettled([
      t.mutation(api.party.lobby.join, target(7)),
      t.mutation(api.party.lobby.join, target(8)),
    ]);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(names(await boardOf(t, inviteCode))).toHaveLength(8);
  });

  test("a preview needs no name; unknown codes give nothing", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 2);
    expect(await t.query(api.party.view.me, { token: guest(9), inviteCode })).toEqual({
      role: "visitor",
      phase: "lobby",
      quizId: "flags",
      difficulty: "medium",
      hostName: "P1",
      playerCount: 2,
      canJoin: "yes",
    });
    const unknown = { token: guest(9), inviteCode: "ZZZZZZ" };
    expect(await t.query(api.party.view.me, unknown)).toBeNull();
    await ensure(t, 9);
    await expect(t.mutation(api.party.lobby.join, unknown)).rejects.toThrow("party-not-found");
  });
});

describe("the host", () => {
  test("only the host chooses, removes and starts, and not alone", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 2);
    const other = { token: guest(1), inviteCode };
    const map = { quizId: "map", difficulty: "hard" } as const;
    const { start, remove, configure, leave } = api.party.lobby;
    await expect(t.mutation(start, other)).rejects.toThrow("not-host");
    await expect(t.mutation(remove, { ...other, seat: 1 })).rejects.toThrow("not-host");
    await expect(t.mutation(configure, { ...other, ...map })).rejects.toThrow("not-host");

    const host = { token: guest(0), inviteCode };
    await t.mutation(configure, { ...host, ...map });
    expect(await boardOf(t, inviteCode, 1)).toMatchObject(map);
    await t.mutation(leave, other);
    await expect(t.mutation(start, host)).rejects.toThrow("not-enough-players");
    await expect(t.mutation(start, other)).rejects.toThrow("not-a-member");
  });

  test("starting twice at once starts one game", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 2);
    const host = { token: guest(0), inviteCode };
    const results = await Promise.allSettled([
      t.mutation(api.party.lobby.start, host),
      t.mutation(api.party.lobby.start, host),
    ]);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    const rounds = await t.run(async (ctx) => await ctx.db.query("partyRounds").collect());
    expect(rounds).toHaveLength(1);
    const { remove, configure } = api.party.lobby;
    await expect(t.mutation(remove, { ...host, seat: 2 })).rejects.toThrow("already-started");
    await expect(
      t.mutation(configure, { ...host, quizId: "map", difficulty: "easy" }),
    ).rejects.toThrow("already-started");
  });

  test("a removed player is out: no view, no coming back; the others keep playing", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 3);
    const { key, seat } = await meOf(t, inviteCode, 1);
    await t.mutation(api.party.lobby.remove, { token: guest(0), inviteCode, seat });
    expect(await t.query(api.party.view.board, { inviteCode, key })).toBeNull();
    expect(await t.query(api.party.view.me, { token: guest(1), inviteCode })).toMatchObject({
      role: "visitor",
      canJoin: "removed",
    });
    await expect(join(t, inviteCode, 1)).rejects.toThrow("removed");
    expect(names(await boardOf(t, inviteCode, 2))).toEqual(["P1", "P3"]);
  });

  test("the host cannot remove themselves", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 2);
    await t.mutation(api.party.lobby.remove, { token: guest(0), inviteCode, seat: 1 });
    expect(names(await boardOf(t, inviteCode))).toEqual(["P1", "P2"]);
  });
});

describe("leaving", () => {
  test("the next player becomes host and can start", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 3);
    await t.mutation(api.party.lobby.leave, { token: guest(0), inviteCode });
    await t.mutation(api.party.lobby.leave, { token: guest(0), inviteCode });
    const board = await boardOf(t, inviteCode, 1);
    expect(names(board)).toEqual(["P2", "P3"]);
    expect(board.hostSeat).toBe((await meOf(t, inviteCode, 1)).seat);
    await t.mutation(api.party.lobby.start, { token: guest(1), inviteCode });
  });

  test("whoever comes into an empty party is its host", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 1);
    await t.mutation(api.party.lobby.leave, { token: guest(0), inviteCode });
    await join(t, inviteCode, 1);
    const { hostSeat } = await boardOf(t, inviteCode, 1);
    expect(hostSeat).toBe((await meOf(t, inviteCode, 1)).seat);
  });

  test("in a game the host role goes to somebody who is still playing", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    for (let round = 0; round < 2; round++) {
      await answer(t, inviteCode, 0);
      await answer(t, inviteCode, 2);
      vi.advanceTimersByTime(18_020);
      await t.finishInProgressScheduledFunctions();
      vi.advanceTimersByTime(3_020);
      await t.finishInProgressScheduledFunctions();
    }
    expect(byName((await boardOf(t, inviteCode)).players, 1).status).toBe("away");
    await t.mutation(api.party.lobby.leave, { token: guest(0), inviteCode });
    const board = await boardOf(t, inviteCode, 2);
    expect(board.hostSeat).toBe((await meOf(t, inviteCode, 2)).seat);
    expect(byName(board.players, 0)).toMatchObject({ status: "left", played: true });
  });
});

describe("playing again", () => {
  test("the host brings everybody back with new questions and no points", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    await answer(t, inviteCode, 1);
    const { again, leave } = api.party.lobby;
    await expect(t.mutation(again, { token: guest(0), inviteCode })).rejects.toThrow(
      "not-finished",
    );
    await sitOut(t);
    await t.mutation(leave, { token: guest(2), inviteCode });
    expect((await boardOf(t, inviteCode)).phase).toBe("finished");
    expect(names(await boardOf(t, inviteCode))).toContain("P3");

    await t.mutation(again, { token: guest(0), inviteCode });
    await t.mutation(again, { token: guest(0), inviteCode });
    const board = await boardOf(t, inviteCode);
    expect(board).toMatchObject({ phase: "lobby", game: 2, round: null, takeOverAt: null });
    expect(names(board)).toEqual(["P1", "P2"]);
    expect(board.players.every(({ score, played }) => score === 0 && !played)).toBe(true);
    expect((await meOf(t, inviteCode, 1)).hintsLeft).toBe(2);
  });

  test("the others can take over after 30 seconds, and the faster one becomes host", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    for (let index = 0; index < 10; index++) {
      await answer(t, inviteCode, 0);
      await answer(t, inviteCode, 1);
      vi.advanceTimersByTime(3_020);
      await t.finishInProgressScheduledFunctions();
    }
    const target = { token: guest(1), inviteCode };
    expect((await boardOf(t, inviteCode)).phase).toBe("finished");
    await expect(t.mutation(api.party.lobby.again, target)).rejects.toThrow("not-host");
    vi.advanceTimersByTime(30_000);
    await t.mutation(api.party.lobby.again, target);
    const board = await boardOf(t, inviteCode);
    expect(board).toMatchObject({ phase: "lobby", game: 2 });
    expect(board.hostSeat).toBe((await meOf(t, inviteCode, 1)).seat);
  });

  test("whoever was away stays away and does not become host", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    for (let index = 0; index < 10; index++) {
      await answer(t, inviteCode, 0);
      await answer(t, inviteCode, 2);
      // From the third question on nobody waits for the second player any more.
      if (index < 2) await advance(t, 15_000);
      if (index < 9) await nextQuestion(t);
    }
    await t.mutation(api.party.lobby.again, { token: guest(0), inviteCode });
    expect(byName((await boardOf(t, inviteCode)).players, 1).status).toBe("away");
    await t.mutation(api.party.lobby.leave, { token: guest(0), inviteCode });
    const { hostSeat } = await boardOf(t, inviteCode, 2);
    expect(hostSeat).toBe((await meOf(t, inviteCode, 2)).seat);
    await t.mutation(api.party.play.wake, { token: guest(1), inviteCode });
    expect(byName((await boardOf(t, inviteCode, 2)).players, 1).status).toBe("here");
  });
});
