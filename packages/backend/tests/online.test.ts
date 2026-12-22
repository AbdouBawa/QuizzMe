// Requirements: the live state survives a reload without revealing anything early, and giving up
// ends the duel for good, whatever timers are still scheduled.
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import {
  GUEST,
  HOST,
  STRANGER,
  advance,
  correctAnswer,
  lobby,
  newConvex,
  openDuel,
  wrongAnswer,
  type TestConvex,
} from "./duel-setup";

afterEach(() => {
  vi.useRealTimers();
});

async function member(t: TestConvex, token: string, inviteCode: string) {
  const state = await t.query(api.online.state, { token, inviteCode });
  if (state?.role !== "member") throw new Error("not a member");
  return state;
}

/** Runs far past every scheduled opening and closing. */
async function runAllTimers(t: TestConvex) {
  for (let i = 0; i < 6; i++) await advance(t, 20_000);
}

describe("online.state", () => {
  test("shows the own answer to its owner only, without right or wrong", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const answer = await wrongAnswer(t, inviteCode, 0);
    await t.mutation(api.duels.submitAnswer, { token: HOST, inviteCode, roundIndex: 0, answer });
    const mine = await member(t, HOST, inviteCode);
    expect(mine.myAnswer).toEqual(answer);
    expect(mine.round?.result).toBeNull();
    expect(mine.results).toBeNull();
    const theirs = await member(t, GUEST, inviteCode);
    expect(theirs.myAnswer).toBeNull();
    expect(theirs.round?.opponentAnswered).toBe(true);
    expect(JSON.stringify(theirs)).not.toContain("correct");
  });

  test("tells when the next round starts while the solution is shown", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    expect((await member(t, HOST, inviteCode)).nextStartsAt).toBeNull();
    await advance(t, 15_000);
    const state = await member(t, HOST, inviteCode);
    expect(state.phase).toBe("round-closed");
    const left = (state.nextStartsAt ?? 0) - Date.now();
    expect(left).toBeGreaterThan(2_900);
    expect(left).toBeLessThanOrEqual(3_000);
  });

  test("lists all rounds with answers and hint flags at the end", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    await t.mutation(api.duels.requestHint, {
      token: GUEST,
      inviteCode,
      roundIndex: 0,
      locale: "de",
    });
    const answer = await correctAnswer(t, inviteCode, 0);
    await t.mutation(api.duels.submitAnswer, { token: HOST, inviteCode, roundIndex: 0, answer });
    for (let i = 0; i < 10; i++) {
      await advance(t, 15_000);
      await advance(t, 3_000);
    }
    const state = await member(t, HOST, inviteCode);
    expect(state.phase).toBe("finished");
    expect(state.outcome).toBe("won");
    expect(state.results?.map((round) => round.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(state.results?.[0]).toMatchObject({
      me: { answer, correct: true },
      opponent: null,
      hints: { me: false, opponent: true },
    });
    expect((await member(t, GUEST, inviteCode)).results?.[0]?.hints).toEqual({
      me: true,
      opponent: false,
    });
  });

  test("a stranger sees only the join preview, with or without a name", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const nameless = await t.query(api.online.state, { token: STRANGER, inviteCode });
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    expect(await t.query(api.online.state, { token: STRANGER, inviteCode })).toEqual(nameless);
    expect(nameless).toEqual({
      role: "visitor",
      quizId: "flags",
      difficulty: "medium",
      phase: "round-open",
      hostName: "Ada",
      joinable: false,
    });
  });
});

describe("saved hints", () => {
  test("bring points at the end and can decide the duel", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    await t.mutation(api.duels.requestHint, {
      token: GUEST,
      inviteCode,
      roundIndex: 0,
      locale: "de",
    });
    // Nobody answers, so only the hints make a difference.
    for (let i = 0; i < 10; i++) {
      expect((await member(t, HOST, inviteCode)).me.hintBonus).toBe(0);
      await advance(t, 15_000);
      await advance(t, 3_000);
    }
    expect(await member(t, HOST, inviteCode)).toMatchObject({
      phase: "finished",
      outcome: "won",
      me: { score: 0, hintBonus: 200 },
      opponent: { score: 0, hintBonus: 100 },
    });
    expect((await member(t, GUEST, inviteCode)).outcome).toBe("lost");
  });
});

describe("clock.now", () => {
  test("returns the server time, for known guests only", async () => {
    const t = newConvex();
    await lobby(t);
    const now = await t.mutation(api.clock.now, { token: HOST });
    expect(Math.abs(now - Date.now())).toBeLessThan(50);
    await expect(t.mutation(api.clock.now, { token: STRANGER })).rejects.toThrow("unknown-player");
  });
});

describe("forfeit.giveUp", () => {
  const PHASES = {
    countdown: async (t: TestConvex) => {
      const inviteCode = await lobby(t);
      await t.mutation(api.duels.start, { token: HOST, inviteCode });
      return inviteCode;
    },
    "round-open": async (t: TestConvex) => await openDuel(t),
    "round-closed": async (t: TestConvex) => {
      const inviteCode = await openDuel(t);
      await advance(t, 15_000);
      return inviteCode;
    },
  } as const;

  test.each(["countdown", "round-open", "round-closed"] as const)(
    "in phase %s ends the duel, and no old timer brings it back",
    async (phase) => {
      const t = newConvex();
      const inviteCode = await PHASES[phase](t);
      expect((await member(t, HOST, inviteCode)).phase).toBe(phase);
      await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode });
      const ended = await member(t, HOST, inviteCode);
      expect(ended).toMatchObject({ phase: "finished", outcome: "lost", forfeited: "me" });
      await runAllTimers(t);
      expect(await member(t, HOST, inviteCode)).toEqual(ended);
      expect(await member(t, GUEST, inviteCode)).toMatchObject({
        phase: "finished",
        outcome: "won",
        forfeited: "opponent",
        me: { hintBonus: 0 },
      });
    },
  );

  test("the leader who gives up still loses; answers and hints afterwards are rejected", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const answer = await correctAnswer(t, inviteCode, 0);
    const wrong = await wrongAnswer(t, inviteCode, 0);
    await t.mutation(api.duels.submitAnswer, { token: HOST, inviteCode, roundIndex: 0, answer });
    await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode });
    const guest = await member(t, GUEST, inviteCode);
    expect(guest.opponent?.score).toBeGreaterThan(guest.me.score);
    expect(guest.outcome).toBe("won");
    const round = { token: GUEST, inviteCode, roundIndex: 0 };
    await expect(t.mutation(api.duels.submitAnswer, { ...round, answer: wrong })).rejects.toThrow(
      "late",
    );
    await expect(t.mutation(api.duels.requestHint, { ...round, locale: "de" })).rejects.toThrow(
      "late",
    );
  });

  test.each([
    ["round-open", true],
    ["round-closed", false],
  ] as const)("in phase %s the last round is cut off: %s", async (phase, cutOff) => {
    const t = newConvex();
    const inviteCode = await PHASES[phase](t);
    await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode });
    const { results } = await member(t, GUEST, inviteCode);
    expect(results).toHaveLength(1);
    expect(results?.[0]).toMatchObject({ me: null, cutOff });
  });

  test("only the first one counts when both give up", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    await t.mutation(api.forfeit.giveUp, { token: HOST, inviteCode });
    await t.mutation(api.forfeit.giveUp, { token: GUEST, inviteCode });
    expect((await member(t, GUEST, inviteCode)).outcome).toBe("won");
  });

  test("is not possible in the lobby or for strangers", async () => {
    const t = newConvex();
    const inviteCode = await lobby(t);
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    const giveUp = (token: string) => t.mutation(api.forfeit.giveUp, { token, inviteCode });
    await expect(giveUp(HOST)).rejects.toThrow("not-started");
    await expect(giveUp(STRANGER)).rejects.toThrow("not-a-member");
  });
});
