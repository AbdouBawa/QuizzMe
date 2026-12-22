// Requirements (docs/research/lobby-plan.md): all play the same ten questions; a round ends when
// everybody it waits for has answered; before a round closes nothing about solution or points gets out.
import { DUEL_DIFFICULTIES } from "@quizzme/quiz-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { ONLINE_QUIZZES, advance, newConvex } from "./duel-setup";
import {
  answer,
  answerFor,
  boardOf,
  byName,
  guest,
  meOf,
  nextQuestion,
  openGame,
  solutionOf,
  waitingRoom,
} from "./party-setup";

afterEach(() => {
  vi.useRealTimers();
});

const leave = (t: ReturnType<typeof newConvex>, inviteCode: string, n: number) =>
  t.mutation(api.party.lobby.leave, { token: guest(n), inviteCode });

describe("a whole game", () => {
  test.each([3, 8])(
    "with %i players",
    async (count) => {
      const t = newConvex();
      const inviteCode = await openGame(t, count);
      for (let index = 0; index < 10; index++) {
        expect((await boardOf(t, inviteCode)).round).toMatchObject({ index, answered: 0 });
        // The last player is always wrong, the others share the points of the same moment.
        for (let n = 0; n < count; n++) {
          await answer(t, inviteCode, n, n === count - 1 ? "wrong" : "right");
        }
        const board = await boardOf(t, inviteCode);
        expect(board.phase).toBe(index === 9 ? "finished" : "round-closed");
        expect(board.round?.solutionItemId).toBe(await solutionOf(t, index));
        if (index < 9) expect(board.nextStartsAt).toBeGreaterThan(Date.now());
        await nextQuestion(t);
      }
      const { players } = await boardOf(t, inviteCode);
      expect(players).toHaveLength(count);
      expect(byName(players, 0)).toMatchObject({ place: 1, played: true, status: "here" });
      expect(byName(players, count - 1)).toMatchObject({ place: count, score: 0 });
      expect(players.every(({ hintBonus }) => hintBonus > 0)).toBe(true);
      const { results } = await meOf(t, inviteCode, count - 1);
      expect(results).toHaveLength(10);
      expect(results?.every(({ me }) => me?.correct === false)).toBe(true);
    },
    20_000,
  );

  test("ends by itself when every tab is closed, without timers left over", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    const board = await boardOf(t, inviteCode);
    expect(board.phase).toBe("finished");
    expect(board.round?.index).toBe(9);
    expect(board.players.map(({ status }) => status)).toEqual(["away", "away", "away"]);
  });
});

describe("nothing gets out before the round closes", () => {
  const cases = ONLINE_QUIZZES.flatMap((quizId) =>
    DUEL_DIFFICULTIES.map((difficulty) => ({ quizId, difficulty })),
  );
  test.each(cases)("$quizId, $difficulty", async (choice) => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3, choice);
    for (let index = 0; index < 3; index++) {
      const before = await boardOf(t, inviteCode);
      const itemId = await solutionOf(t, index);
      await answer(t, inviteCode, 1);
      const after = await boardOf(t, inviteCode);
      // One more answer is all that the others learn.
      expect(after).toEqual({ ...before, round: { ...before.round, answered: 1 } });
      expect(after.round?.solutionItemId).toBeNull();
      const { options, prompt, ...question } = after.round?.question ?? {};
      expect(JSON.stringify({ ...after, round: { ...after.round, question } })).not.toContain(
        `"${itemId}"`,
      );
      if (choice.quizId !== "capitals") {
        expect(JSON.stringify(prompt)).not.toContain(`"${itemId}"`);
      }
      if (options != null) expect(options).toContain(itemId);
      expect((await meOf(t, inviteCode, 1)).round).toMatchObject({ index, result: null });
      expect((await meOf(t, inviteCode, 0)).round).toEqual({
        index,
        answer: null,
        hint: null,
        result: null,
      });
      expect((await meOf(t, inviteCode, 1)).results).toBeNull();
      await answer(t, inviteCode, 0, "wrong");
      await answer(t, inviteCode, 2, "wrong");
      expect((await meOf(t, inviteCode, 1)).round?.result?.correct).toBe(true);
      await nextQuestion(t);
    }
  });

  test("no ids, tokens or seed in any view, and no question while it is pending", async () => {
    const t = newConvex();
    const inviteCode = await waitingRoom(t, 2);
    await t.mutation(api.party.lobby.start, { token: guest(0), inviteCode });
    const pending = await boardOf(t, inviteCode);
    expect(pending.round).toMatchObject({ status: "pending", question: null });
    await advance(t, 3_000);
    const views = JSON.stringify([await boardOf(t, inviteCode), await meOf(t, inviteCode, 0)]);
    const rows = await t.run(async (ctx) => [
      ...(await ctx.db.query("parties").collect()),
      ...(await ctx.db.query("partyMembers").collect()),
      ...(await ctx.db.query("partyRounds").collect()),
      ...(await ctx.db.query("players").collect()),
    ]);
    for (const { _id: id } of rows) expect(views).not.toContain(id);
    expect(views).not.toContain(guest(0));
    expect(views).not.toContain("seed");
  });

  test("the board needs the right key", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    expect(await t.query(api.party.view.board, { inviteCode, key: "" })).toBeNull();
    expect(await t.query(api.party.view.board, { inviteCode: "ZZZZZZ", key: "" })).toBeNull();
  });
});

describe("answers and hints", () => {
  test("late, double, foreign and stale answers are rejected", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    const right = await answerFor(t, inviteCode, "right");
    const input = { inviteCode, game: 1, roundIndex: 0, answer: right };
    const { submitAnswer } = api.party.play;
    await t.mutation(submitAnswer, { ...input, token: guest(0) });
    await expect(t.mutation(submitAnswer, { ...input, token: guest(0) })).rejects.toThrow(
      "duplicate",
    );
    const mine = { ...input, token: guest(1) };
    await expect(t.mutation(submitAnswer, { ...mine, game: 2 })).rejects.toThrow("late");
    await expect(t.mutation(submitAnswer, { ...mine, roundIndex: 1 })).rejects.toThrow("not-open");
    const wrongShape = { kind: "choice", itemId: "XX" } as const;
    await expect(t.mutation(submitAnswer, { ...mine, answer: wrongShape })).rejects.toThrow(
      "invalid-answer",
    );
    await leave(t, inviteCode, 2);
    await expect(t.mutation(submitAnswer, { ...input, token: guest(2) })).rejects.toThrow(
      "not-a-member",
    );
    await advance(t, 15_000);
    await expect(t.mutation(submitAnswer, mine)).rejects.toThrow("late");
  });

  test("the last answers at the same moment close the round once", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 3);
    await Promise.all([0, 1, 2].map((n) => answer(t, inviteCode, n)));
    expect((await boardOf(t, inviteCode)).phase).toBe("round-closed");
    const rounds = await t.run(async (ctx) => await ctx.db.query("partyRounds").collect());
    expect(rounds.map(({ index, status }) => [index, status])).toEqual([
      [0, "closed"],
      [1, "pending"],
    ]);
  });

  test("two hints per game, private, the same one on a second request, fewer points", async () => {
    const t = newConvex();
    const inviteCode = await openGame(t, 2);
    const ask = async (n: number, roundIndex: number) =>
      await t.mutation(api.party.play.requestHint, {
        token: guest(n),
        inviteCode,
        game: 1,
        roundIndex,
        locale: "de",
      });
    const before = await boardOf(t, inviteCode);
    const hint = await ask(0, 0);
    expect(await ask(0, 0)).toEqual(hint);
    expect(await boardOf(t, inviteCode)).toEqual(before);
    expect((await meOf(t, inviteCode, 0)).round?.hint).toEqual(hint);
    expect((await meOf(t, inviteCode, 1)).round?.hint).toBeNull();
    for (let index = 0; index < 10; index++) {
      if (index === 1) await ask(0, index);
      if (index === 2) await expect(ask(0, index)).rejects.toThrow("no-hints-left");
      await answer(t, inviteCode, 0);
      await answer(t, inviteCode, 1);
      if (index < 9) await nextQuestion(t);
    }
    const { players } = await boardOf(t, inviteCode);
    expect(byName(players, 0).score).toBeLessThan(byName(players, 1).score);
    expect(byName(players, 0).hintBonus).toBe(0);
    expect(byName(players, 1).hintBonus).toBeGreaterThan(0);
  });
});
