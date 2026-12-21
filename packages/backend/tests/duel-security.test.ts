import { afterEach, describe, expect, test, vi } from "vitest";
import { DUEL_CONFIG, DUEL_DIFFICULTIES, DUEL_PRESETS } from "@quizzme/quiz-core";
import { api } from "../convex/_generated/api";
import { duelQuestions } from "../convex/registry";
import {
  GUEST,
  HOST,
  STRANGER,
  advance,
  newConvex,
  openDuel,
  solution,
  token,
  wrongAnswer,
  type TestConvex,
} from "./duel-setup";

afterEach(() => {
  vi.useRealTimers();
});

/** Keys that must never appear in a view of an unfinished round. */
const SECRET_KEYS = new Set([
  "itemId",
  "solutionItemId",
  "correct",
  "points",
  "answer",
  "elapsedMs",
  "tokenHash",
  "token",
  "seed",
  "_id",
  "hostId",
  "guestId",
  "duelId",
  "roundId",
  "playerId",
]);

interface Leaf {
  readonly path: string;
  readonly value: unknown;
  readonly isKey: boolean;
}

function leaves(value: unknown, path = ""): Leaf[] {
  if (Array.isArray(value))
    return value.flatMap((item, i) => leaves(item, `${path}[${String(i)}]`));
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, item]) => [
      { path: `${path}.${key}`, value: key, isKey: true },
      ...leaves(item, `${path}.${key}`),
    ]);
  }
  return [{ path, value, isKey: false }];
}

/** Asserts that a view of a not yet closed round reveals nothing about the solution. */
function expectNoLeak(view: unknown, solutionId: string): void {
  const all = leaves(view);
  const keys = all.filter((leaf) => leaf.isKey);
  expect(keys.filter((leaf) => SECRET_KEYS.has(String(leaf.value)))).toEqual([]);
  const hits = all.filter(
    (leaf) =>
      !leaf.isKey &&
      typeof leaf.value === "string" &&
      leaf.value.toLowerCase() === solutionId.toLowerCase(),
  );
  // A choice question lists the solution among its options; that is the only allowed place.
  for (const hit of hits) expect(hit.path).toMatch(/^\.round\.question\.options\[\d+\]$/);
}

async function viewOf(t: TestConvex, who: string, inviteCode: string): Promise<unknown> {
  return await t.query(api.duels.view, { token: who, inviteCode });
}

describe("no solution before the round closes", () => {
  test.each(DUEL_DIFFICULTIES)(
    "%s: every round, both players, before and after one answer",
    async (difficulty) => {
      const t = newConvex();
      const inviteCode = await openDuel(t, difficulty);
      const preset = DUEL_PRESETS[difficulty].answerModes;
      for (let index = 0; index < 10; index++) {
        const solutionId = await solution(t, index);
        for (const who of [HOST, GUEST]) expectNoLeak(await viewOf(t, who, inviteCode), solutionId);
        const view = await t.query(api.duels.view, { token: HOST, inviteCode });
        const question = view?.role === "member" ? view.round?.question : null;
        if (question == null) throw new Error("question missing");
        expect(question.mode).toEqual(preset[question.level]);
        if (question.mode.kind === "choice") {
          expect(question.options).toHaveLength(question.mode.optionCount);
        }
        // The prompt is exactly the opaque asset id, never the country code.
        expect(Object.keys(question.prompt).toSorted()).toEqual(["asset", "kind"]);
        expect(question.prompt.asset).toMatch(/^[A-Za-z0-9_-]{12}$/);
        if (question.mode.kind === "type") expect(question.options).toBeNull();
        const answer = await wrongAnswer(t, inviteCode, index);
        await t.mutation(api.duels.submitAnswer, {
          token: HOST,
          inviteCode,
          roundIndex: index,
          answer,
        });
        for (const who of [HOST, GUEST]) expectNoLeak(await viewOf(t, who, inviteCode), solutionId);
        await advance(t, 15_000);
        await advance(t, 3_000);
      }
    },
  );

  test("the solution appears once the round is closed", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const solutionId = await solution(t, 0);
    await advance(t, 15_000);
    expect(await viewOf(t, GUEST, inviteCode)).toMatchObject({
      round: { index: 0, status: "closed", result: { solutionItemId: solutionId } },
    });
  });
});

describe("identity", () => {
  test("foreign, unknown and malformed tokens are rejected", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const answer = await wrongAnswer(t, inviteCode, 0);
    const submit = (who: string) =>
      t.mutation(api.duels.submitAnswer, { token: who, inviteCode, roundIndex: 0, answer });
    await t.mutation(api.players.ensure, { token: STRANGER, name: "Eve" });
    await expect(submit(STRANGER)).rejects.toThrow("not-a-member");
    await expect(submit(token("x"))).rejects.toThrow("unknown-player");
    await expect(submit("short")).rejects.toThrow("invalid-token");
    expect(await viewOf(t, STRANGER, inviteCode)).toEqual({
      role: "visitor",
      phase: "round-open",
      hostName: "Ada",
      joinable: false,
    });
  });

  test("the server stores only a hash of the token and never returns it", async () => {
    const t = newConvex();
    expect(await t.mutation(api.players.ensure, { token: HOST, name: "  Ada  " })).toEqual({
      name: "Ada",
    });
    const players = await t.run(async (ctx) => await ctx.db.query("players").collect());
    expect(JSON.stringify(players)).not.toContain(HOST);
    expect(players[0]?.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("answer checks", () => {
  test("duplicate answers and answers that do not fit the question are rejected", async () => {
    const t = newConvex();
    const inviteCode = await openDuel(t);
    const answer = await wrongAnswer(t, inviteCode, 0);
    const submit = (input: typeof answer) =>
      t.mutation(api.duels.submitAnswer, {
        token: GUEST,
        inviteCode,
        roundIndex: 0,
        answer: input,
      });
    const wrongKind =
      answer.kind === "choice"
        ? { kind: "text" as const, text: "Chad" }
        : { kind: "choice" as const, itemId: "TD" };
    await expect(submit(wrongKind)).rejects.toThrow("invalid-answer");
    if (answer.kind === "choice") {
      const notOffered = { kind: "choice" as const, itemId: "XX" };
      await expect(submit(notOffered)).rejects.toThrow("invalid-answer");
    }
    await submit(answer);
    await expect(submit(answer)).rejects.toThrow("duplicate");
  });
});

describe("Israel (IL) is not in the pool (user decision)", () => {
  test.each(DUEL_DIFFICULTIES)("%s: the duel never asks or offers IL", (difficulty) => {
    for (let seed = 0; seed < 25; seed++) {
      const questions = duelQuestions({
        quizId: "flags",
        seed,
        config: DUEL_CONFIG,
        settings: DUEL_PRESETS[difficulty],
      });
      for (const question of questions) {
        expect(question.itemId).not.toBe("IL");
        expect(question.publicQuestion.options ?? []).not.toContain("IL");
      }
    }
  });
});
