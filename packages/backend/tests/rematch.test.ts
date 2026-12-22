// Requirements: a rematch needs both players, never a new link, and starts like any other duel.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import {
  GUEST,
  HOST,
  STRANGER,
  advance,
  lobby,
  newConvex,
  openDuel,
  type TestConvex,
} from "./duel-setup";

afterEach(() => {
  vi.useRealTimers();
});

/** A duel that is over, because the guest gave up. */
async function finishedDuel(t: TestConvex): Promise<string> {
  const inviteCode = await openDuel(t, "hard", "capitals");
  await t.mutation(api.forfeit.giveUp, { token: GUEST, inviteCode });
  return inviteCode;
}

const SAME = { quizId: "capitals", difficulty: "hard" } as const;
const MAP = { quizId: "map", difficulty: "easy" } as const;

const ask = (
  t: TestConvex,
  token: string,
  inviteCode: string,
  settings?: {
    quizId: "flags" | "map" | "capitals" | "cities";
    difficulty: "easy" | "medium" | "hard";
  },
) => t.mutation(api.rematch.ask, { token, inviteCode, ...(settings && { settings }) });

async function member(t: TestConvex, token: string, inviteCode: string) {
  const state = await t.query(api.online.state, { token, inviteCode });
  if (state?.role !== "member") throw new Error("not a member");
  return state;
}

async function agreed(t: TestConvex, inviteCode: string, first = HOST, second = GUEST) {
  await ask(t, first, inviteCode);
  const { inviteCode: next } = await ask(t, second, inviteCode);
  if (next === null) throw new Error("no rematch");
  return next;
}

const duelCount = (t: TestConvex) =>
  t.run(async (ctx) => (await ctx.db.query("duels").collect()).length);

describe("asking", () => {
  test("one player asks, the other one sees it, nothing starts yet", async () => {
    const t = newConvex();
    const inviteCode = await finishedDuel(t);
    expect((await member(t, HOST, inviteCode)).rematch).toEqual({
      askedBy: null,
      next: null,
      settings: SAME,
    });
    expect(await ask(t, HOST, inviteCode)).toEqual({ inviteCode: null });
    // A double click is not an agreement.
    expect(await ask(t, HOST, inviteCode)).toEqual({ inviteCode: null });
    expect((await member(t, HOST, inviteCode)).rematch).toEqual({
      askedBy: "me",
      next: null,
      settings: SAME,
    });
    expect((await member(t, GUEST, inviteCode)).rematch).toEqual({
      askedBy: "opponent",
      next: null,
      settings: SAME,
    });
    expect(await duelCount(t)).toBe(1);
  });

  test("only for the two players, and only once the duel is over", async () => {
    const t = newConvex();
    const running = await openDuel(t);
    await expect(ask(t, HOST, running)).rejects.toThrow("not-finished");
    await expect(ask(t, HOST, await lobby(t))).rejects.toThrow("not-finished");
    await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode: running });
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    await expect(ask(t, STRANGER, running)).rejects.toThrow("not-a-member");
  });
});

describe("agreeing", () => {
  test.each([
    { first: HOST, second: GUEST },
    { first: GUEST, second: HOST },
  ])("creates one duel with both, whoever asked first starts it", async ({ first, second }) => {
    const t = newConvex();
    const inviteCode = await finishedDuel(t);
    const next = await agreed(t, inviteCode, first, second);
    expect(next).not.toBe(inviteCode);
    // Asking again leads to the same duel.
    expect(await ask(t, first, inviteCode)).toEqual({ inviteCode: next });
    expect(await ask(t, second, inviteCode)).toEqual({ inviteCode: next });
    expect(await duelCount(t)).toBe(2);
    expect((await member(t, first, inviteCode)).rematch.next).toEqual({
      inviteCode: next,
      phase: "lobby",
    });

    const mine = await member(t, first, next);
    expect(mine).toMatchObject({
      phase: "lobby",
      quizId: "capitals",
      difficulty: "hard",
      isHost: true,
      isRematch: true,
      me: { score: 0 },
      rematch: {
        askedBy: null,
        next: null,
        settings: SAME,
      },
    });
    await expect(t.mutation(api.duels.start, { token: second, inviteCode: next })).rejects.toThrow(
      "not-host",
    );
    await t.mutation(api.duels.start, { token: first, inviteCode: next });
    await advance(t, 3_000);
    expect((await member(t, second, next)).phase).toBe("round-open");
  });

  test("starts by itself only right after the agreement", async () => {
    const t = newConvex();
    const begin = (token: string, inviteCode: string) =>
      t.mutation(api.rematch.begin, { token, inviteCode });
    const next = await agreed(t, await finishedDuel(t));
    await expect(begin(GUEST, next)).rejects.toThrow("not-host");
    await begin(HOST, next);
    expect((await member(t, HOST, next)).phase).not.toBe("lobby");

    await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode: next });
    const late = await agreed(t, next);
    await advance(t, 61_000);
    await begin(HOST, late);
    expect((await member(t, HOST, late)).phase).toBe("lobby");
    // The host can still start it in the lobby.
    await t.mutation(api.duels.start, { token: HOST, inviteCode: late });
    expect((await member(t, HOST, late)).phase).not.toBe("lobby");
  });
});

describe("the new duel", () => {
  test("the questions are new", async () => {
    const t = newConvex();
    await agreed(t, await finishedDuel(t));
    const seeds = await t.run(async (ctx) =>
      (await ctx.db.query("duels").collect()).map(({ seed }) => seed),
    );
    expect(new Set(seeds).size).toBe(2);
  });

  test("a stranger cannot get in and does not learn about the rematch", async () => {
    const t = newConvex();
    const inviteCode = await finishedDuel(t);
    const next = await agreed(t, inviteCode);
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    await expect(t.mutation(api.duels.join, { token: STRANGER, inviteCode: next })).rejects.toThrow(
      "duel-full",
    );
    const seen = await t.query(api.online.state, { token: STRANGER, inviteCode });
    expect(JSON.stringify(seen)).not.toContain(next);
  });

  test("a rematch can be followed by the next one", async () => {
    const t = newConvex();
    const next = await agreed(t, await finishedDuel(t));
    await t.mutation(api.duels.start, { token: HOST, inviteCode: next });
    await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode: next });
    const third = await agreed(t, next, GUEST, HOST);
    expect((await member(t, GUEST, third)).isHost).toBe(true);
  });
});

describe("another game", () => {
  test("the proposal is shown and played once the other one wants the same", async () => {
    const t = newConvex();
    const inviteCode = await finishedDuel(t);
    await ask(t, HOST, inviteCode, MAP);
    expect((await member(t, GUEST, inviteCode)).rematch).toEqual({
      askedBy: "opponent",
      next: null,
      settings: MAP,
    });
    const { inviteCode: next } = await ask(t, GUEST, inviteCode, MAP);
    if (next === null) throw new Error("no rematch");
    expect(await member(t, HOST, next)).toMatchObject({ ...MAP, isHost: true });
    // Nobody can change it after both agreed.
    expect(await ask(t, GUEST, inviteCode, SAME)).toEqual({ inviteCode: next });
    expect(await duelCount(t)).toBe(2);
  });

  test("something else is a counter-proposal, not an agreement", async () => {
    const t = newConvex();
    const inviteCode = await finishedDuel(t);
    await ask(t, HOST, inviteCode, MAP);
    expect(await ask(t, GUEST, inviteCode, { ...MAP, difficulty: "medium" })).toEqual({
      inviteCode: null,
    });
    expect((await member(t, HOST, inviteCode)).rematch).toMatchObject({
      askedBy: "opponent",
      settings: { quizId: "map", difficulty: "medium" },
    });
    // The old proposal is gone: asking for it again is a new one.
    expect(await ask(t, HOST, inviteCode, MAP)).toEqual({ inviteCode: null });
    const { inviteCode: next } = await ask(t, GUEST, inviteCode, MAP);
    expect(next).not.toBeNull();
    expect(await duelCount(t)).toBe(2);
  });

  test("a changed proposal cannot be accepted by a click on the old one", async () => {
    const t = newConvex();
    const inviteCode = await finishedDuel(t);
    await ask(t, HOST, inviteCode);
    await ask(t, HOST, inviteCode, MAP);
    expect(await ask(t, GUEST, inviteCode, SAME)).toEqual({ inviteCode: null });
    expect(await duelCount(t)).toBe(1);
  });
});
