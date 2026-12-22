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
} from "./duel-setup";

afterEach(() => {
  vi.useRealTimers();
});

describe("lobby", () => {
  test("create returns a 6-character code, join is idempotent, a third player is rejected", async () => {
    const t = newConvex();
    const inviteCode = await lobby(t);
    expect(inviteCode).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
    await t.mutation(api.duels.join, { token: GUEST, inviteCode });
    await t.mutation(api.duels.join, { token: HOST, inviteCode });
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    await expect(t.mutation(api.duels.join, { token: STRANGER, inviteCode })).rejects.toThrow(
      "duel-full",
    );
    const preview = await t.query(api.duels.view, { token: STRANGER, inviteCode });
    expect(preview).toEqual({
      role: "visitor",
      phase: "lobby",
      quizId: "flags",
      difficulty: "medium",
      hostName: "Ada",
      joinable: false,
    });
  });

  test("every duel has the fixed format: 10 questions, medium difficulty by default", async () => {
    const t = newConvex();
    await t.mutation(api.players.ensure, { token: HOST, name: "Ada" });
    const { inviteCode } = await t.mutation(api.duels.create, { token: HOST, quizId: "flags" });
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      roundCount: 10,
      difficulty: "medium",
    });
    // Count and time cannot be chosen any more: unknown arguments are rejected.
    const removedOption = { roundCount: 5 };
    await expect(
      t.mutation(api.duels.create, { token: HOST, quizId: "flags", ...removedOption }),
    ).rejects.toThrow("Unexpected field `roundCount`");
  });

  test("only the host starts, and only with an opponent", async () => {
    const t = newConvex();
    await t.mutation(api.players.ensure, { token: HOST, name: "Ada" });
    const { inviteCode } = await t.mutation(api.duels.create, { token: HOST, quizId: "flags" });
    await expect(t.mutation(api.duels.start, { token: HOST, inviteCode })).rejects.toThrow(
      "no-opponent",
    );
    await t.mutation(api.players.ensure, { token: GUEST, name: "Ben" });
    await t.mutation(api.duels.join, { token: GUEST, inviteCode });
    await expect(t.mutation(api.duels.start, { token: GUEST, inviteCode })).rejects.toThrow(
      "not-host",
    );
    await t.mutation(api.duels.start, { token: HOST, inviteCode });
    const view = await t.query(api.duels.view, { token: GUEST, inviteCode });
    expect(view).toMatchObject({ role: "member", phase: "countdown", isHost: false });
    expect(view?.role === "member" ? view.round : undefined).toMatchObject({
      index: 0,
      status: "pending",
      question: null,
    });
  });
});

describe("a full duel", () => {
  test("ten rounds: correct answers score with server time, scores only after close", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    let hostScore = 0;
    for (let index = 0; index < 10; index++) {
      const view = await t.query(api.duels.view, { token: HOST, inviteCode });
      expect(view).toMatchObject({ phase: "round-open", round: { index, status: "open" } });
      await advance(t, 1_500);
      const right = await correctAnswer(t, inviteCode, index);
      const wrong = await wrongAnswer(t, inviteCode, index);
      await t.mutation(api.duels.submitAnswer, {
        token: HOST,
        inviteCode,
        roundIndex: index,
        answer: right,
      });
      const midRound = await t.query(api.duels.view, { token: GUEST, inviteCode });
      // The host's points are not visible before the round closes.
      expect(midRound).toMatchObject({
        opponent: { score: hostScore },
        round: { opponentAnswered: true, result: null },
      });
      await t.mutation(api.duels.submitAnswer, {
        token: GUEST,
        inviteCode,
        roundIndex: index,
        answer: wrong,
      });
      const closed = await t.query(api.duels.view, { token: HOST, inviteCode });
      hostScore += 950;
      expect(closed).toMatchObject({
        me: { score: hostScore },
        opponent: { score: 0 },
        round: {
          index,
          status: "closed",
          result: { mine: { correct: true, points: 950 }, theirs: { correct: false, points: 0 } },
        },
      });
      await advance(t, 3_000);
    }
    const end = await t.query(api.duels.view, { token: GUEST, inviteCode });
    expect(end).toMatchObject({
      phase: "finished",
      outcome: "lost",
      me: { score: 0, hintBonus: 200 },
      opponent: { score: 9_500, hintBonus: 200 },
    });
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      outcome: "won",
    });
  });

  test("after an early close the old deadline timer neither closes nor skips the next round", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    for (const token of [HOST, GUEST]) {
      const answer = await wrongAnswer(t, inviteCode, 0);
      await t.mutation(api.duels.submitAnswer, { token, inviteCode, roundIndex: 0, answer });
    }
    // Reveal: the closed round 0 stays visible until round 1 opens.
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      phase: "round-closed",
      round: { index: 0, status: "closed" },
    });
    await advance(t, 3_000);
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      phase: "round-open",
      round: { index: 1, status: "open" },
    });
    // Round 0's original deadline (15 s after its start) passes while round 1 is still running.
    await advance(t, 12_000);
    expect(await t.query(api.duels.view, { token: HOST, inviteCode })).toMatchObject({
      phase: "round-open",
      round: { index: 1, status: "open", myAnswered: false },
    });
  });
});
