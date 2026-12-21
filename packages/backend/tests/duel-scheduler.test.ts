import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { GUEST, HOST, advance, lobby, newConvex, openDuel, wrongAnswer } from "./duel-setup";

afterEach(() => {
  vi.useRealTimers();
});

describe("scheduler", () => {
  test("nobody answers: the round closes at the deadline and the next one is scheduled", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    await advance(t, 14_000);
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      phase: "round-open",
      round: { index: 0, status: "open" },
    });
    await advance(t, 1_000);
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      phase: "round-closed",
      me: { score: 0 },
      round: { index: 0, status: "closed", result: { mine: null, theirs: null } },
    });
    const pending = await t.run(
      async (ctx) =>
        await ctx.db
          .query("rounds")
          .filter((q) => q.eq(q.field("index"), 1))
          .first(),
    );
    expect(pending).toMatchObject({ status: "pending" });
    await advance(t, 3_000);
    expect(await t.query(api.duels.view, { token: GUEST, inviteCode })).toMatchObject({
      phase: "round-open",
      round: { index: 1, status: "open" },
    });
  });

  test("answers during the countdown are not accepted", async () => {
    const t = newConvex();
    const inviteCode = await lobby(t);
    await t.mutation(api.duels.start, { token: HOST, inviteCode });
    await expect(
      t.mutation(api.duels.submitAnswer, {
        token: HOST,
        inviteCode,
        roundIndex: 0,
        answer: { kind: "text", text: "Chad" },
      }),
    ).rejects.toThrow("not-open");
  });

  test("a late answer is rejected, even before the scheduler has closed the round", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const answer = await wrongAnswer(t, inviteCode, 0);
    // Move the clock past the deadline without firing timers: the round is still "open".
    vi.setSystemTime(Date.now() + 16_000);
    await expect(
      t.mutation(api.duels.submitAnswer, { token: GUEST, inviteCode, roundIndex: 0, answer }),
    ).rejects.toThrow("late");
    await advance(t, 0);
    await expect(
      t.mutation(api.duels.submitAnswer, { token: GUEST, inviteCode, roundIndex: 0, answer }),
    ).rejects.toThrow("late");
  });
});
