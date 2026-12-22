import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import {
  GUEST,
  HOST,
  ONLINE_QUIZZES,
  STRANGER,
  advance,
  answerName,
  correctAnswer,
  newConvex,
  openDuel,
  solution,
  type TestConvex,
} from "./duel-setup";

afterEach(() => {
  vi.useRealTimers();
});

const ask = (t: TestConvex, token: string, inviteCode: string, locale: "de" | "en" = "de") =>
  t.mutation(api.duels.requestHint, { token, inviteCode, roundIndex: 0, locale });

async function roundOf(t: TestConvex, token: string, inviteCode: string) {
  const view = await t.query(api.duels.view, { token, inviteCode });
  if (view?.role !== "member" || view.round === null) throw new Error("no round");
  return view.round;
}

async function removedBy(t: TestConvex, token: string, inviteCode: string) {
  const hint = await ask(t, token, inviteCode);
  if (hint.kind !== "remove") throw new Error("expected removed options");
  return hint.removed;
}

describe("duels.requestHint", () => {
  test.each(["easy", "medium"] as const)(
    "%s: half of the options, all wrong, the same for both",
    async (level) => {
      const t = newConvex();
      const code = await openDuel(t, level);
      const removed = await removedBy(t, HOST, code);
      expect(removed).not.toContain(await solution(t, 0));
      const { question } = await roundOf(t, HOST, code);
      expect(new Set(removed).size).toBe((question?.options?.length ?? 0) / 2);
      for (const id of removed) expect(question?.options).toContain(id);
      expect(await removedBy(t, HOST, code)).toEqual(removed);
      expect(await removedBy(t, GUEST, code)).toEqual(removed);
    },
  );

  test.each(
    ONLINE_QUIZZES.flatMap((quizId) =>
      (["de", "en"] as const).map((locale) => ({ quizId, locale })),
    ),
  )("$quizId, hard: first letter of the $locale name, once", async ({ quizId, locale }) => {
    const t = newConvex();
    const code = await openDuel(t, "hard", quizId);
    const letter = answerName(quizId, await solution(t, 0), locale).charAt(0);
    expect(await ask(t, HOST, code, locale)).toEqual({ kind: "letter", letter });
    // Asking again in another language does not reveal a second letter.
    const other = locale === "de" ? "en" : "de";
    expect(await ask(t, HOST, code, other)).toEqual({ kind: "letter", letter });
  });
});

describe("hints in a duel", () => {
  test("the opponent only learns that a hint was taken", async () => {
    const t = newConvex();
    const code = await openDuel(t, "hard");
    const hint = await ask(t, HOST, code);
    const theirs = await roundOf(t, GUEST, code);
    expect(theirs).toMatchObject({ myHint: null, opponentHintUsed: true });
    expect(JSON.stringify(theirs)).not.toContain("letter");
    const mine = await roundOf(t, HOST, code);
    expect(mine).toMatchObject({ myHint: hint, opponentHintUsed: false });
  });

  test("a hint costs 200 points on a correct answer, only for the player who took it", async () => {
    const t = newConvex();
    const code = await openDuel(t);
    await ask(t, HOST, code);
    const answer = await correctAnswer(t, code, 0);
    for (const token of [HOST, GUEST]) {
      await t.mutation(api.duels.submitAnswer, {
        token,
        inviteCode: code,
        roundIndex: 0,
        answer,
      });
    }
    const { result } = await roundOf(t, HOST, code);
    const [mine, theirs] = [result?.mine?.points ?? 0, result?.theirs?.points ?? 0];
    expect(theirs).toBeGreaterThan(900);
    // Both answered at about the same moment; the server clock may tick in between.
    expect(Math.abs(theirs - mine - 200)).toBeLessThan(10);
  });

  test("two per duel: the third is refused, for this player only", async () => {
    const t = newConvex();
    const code = await openDuel(t);
    const request = (token: string, roundIndex: number) =>
      t.mutation(api.duels.requestHint, { token, inviteCode: code, roundIndex, locale: "de" });
    for (const [roundIndex, left] of [1, 0].entries()) {
      const hint = await request(HOST, roundIndex);
      expect((await roundOf(t, HOST, code)).myHintsLeft).toBe(left);
      // Asking again in the same round returns the same hint and uses up nothing.
      expect(await request(HOST, roundIndex)).toEqual(hint);
      expect((await roundOf(t, HOST, code)).myHintsLeft).toBe(left);
      // Round ends without answers, reveal, next round.
      await advance(t, 15_000);
      await advance(t, 3_000);
    }
    await expect(request(HOST, 2)).rejects.toThrow("no-hints-left");
    expect((await roundOf(t, GUEST, code)).myHintsLeft).toBe(2);
    await expect(request(GUEST, 2)).resolves.toBeDefined();
  });

  test("a removed option counts as wrong", async () => {
    const t = newConvex();
    const code = await openDuel(t);
    const [itemId] = await removedBy(t, HOST, code);
    if (itemId === undefined) throw new Error("nothing removed");
    for (const token of [HOST, GUEST]) {
      await t.mutation(api.duels.submitAnswer, {
        token,
        inviteCode: code,
        roundIndex: 0,
        answer: { kind: "choice", itemId },
      });
    }
    const { result } = await roundOf(t, HOST, code);
    expect(result?.mine).toMatchObject({ correct: false, points: 0 });
  });

  test("not after answering, not after the deadline, not for strangers", async () => {
    const t = newConvex();
    const code = await openDuel(t);
    const answer = await correctAnswer(t, code, 0);
    await t.mutation(api.duels.submitAnswer, {
      token: HOST,
      inviteCode: code,
      roundIndex: 0,
      answer,
    });
    await expect(ask(t, HOST, code)).rejects.toThrow("answered");
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    await expect(ask(t, STRANGER, code)).rejects.toThrow("not-a-member");
    await advance(t, 15_000);
    await expect(ask(t, GUEST, code)).rejects.toThrow("late");
  });
});
