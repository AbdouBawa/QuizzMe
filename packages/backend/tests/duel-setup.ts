// Shared setup for the duel tests: two guests, a started duel, fake timers.
import { countryName } from "@quizzme/geo-data";
import { capitalName } from "@quizzme/quiz-capitals";
import { cityName } from "@quizzme/quiz-cities";
import type { Answer, DuelDifficulty } from "@quizzme/quiz-core";
import { convexTest } from "convex-test";
import { vi } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";
import type { QuizId } from "../convex/validators";

const modules = import.meta.glob("../convex/**/*.ts");

/** A syntactically valid guest token (43 base64url characters). */
export const token = (seed: string): string => seed.repeat(43).slice(0, 43);

export const HOST = token("h");
export const GUEST = token("g");
export const STRANGER = token("s");

const create = () => convexTest(schema, modules);

export type TestConvex = ReturnType<typeof create>;

export function newConvex(): TestConvex {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-21T12:00:00Z"));
  return create();
}

/**
 * Lets due scheduled functions (open/close) run. Adds a few milliseconds, because the
 * test clock ticks by 1 ms per transaction, so a deadline lies slightly after "now + ms".
 */
export async function advance(t: TestConvex, ms: number): Promise<void> {
  vi.advanceTimersByTime(ms + 5);
  await t.finishInProgressScheduledFunctions();
}

export const ONLINE_QUIZZES = ["flags", "map", "capitals", "cities"] as const satisfies QuizId[];

/** What the player has to name in a quiz, in the given language. */
export const answerName = (quizId: QuizId, itemId: string, locale: string): string => {
  if (quizId === "cities") return cityName(itemId, locale);
  return quizId === "capitals" ? capitalName(itemId, locale) : countryName(itemId, locale);
};

/** Host and guest exist and are in a lobby; returns the invite code. */
export async function lobby(
  t: TestConvex,
  difficulty?: DuelDifficulty,
  quizId: QuizId = "flags",
): Promise<string> {
  await t.mutation(api.players.ensure, { token: HOST, name: "Ada" });
  await t.mutation(api.players.ensure, { token: GUEST, name: "Ben" });
  const { inviteCode } = await t.mutation(api.duels.create, {
    token: HOST,
    quizId,
    difficulty,
  });
  await t.mutation(api.duels.join, { token: GUEST, inviteCode });
  return inviteCode;
}

/** A started duel whose first round is open. */
export async function openDuel(
  t: TestConvex,
  difficulty?: DuelDifficulty,
  quizId: QuizId = "flags",
): Promise<string> {
  const inviteCode = await lobby(t, difficulty, quizId);
  await t.mutation(api.duels.start, { token: HOST, inviteCode });
  await advance(t, 3_000);
  return inviteCode;
}

/** Server-side solution of round `index` (test only: reads the database directly). */
export async function solution(t: TestConvex, index: number): Promise<string> {
  return await t.run(async (ctx) => {
    const round = await ctx.db
      .query("rounds")
      .filter((q) => q.eq(q.field("index"), index))
      .first();
    if (round === null) throw new Error(`no round ${String(index)}`);
    return round.itemId;
  });
}

/** The correct answer for round `index`, in the answer kind the question asks for. */
export async function correctAnswer(
  t: TestConvex,
  inviteCode: string,
  index: number,
): Promise<Answer> {
  const view = await t.query(api.duels.view, { token: HOST, inviteCode });
  const itemId = await solution(t, index);
  if (view?.role !== "member" || view.round?.question == null) throw new Error("no open question");
  return view.round.question.mode.kind === "choice"
    ? { kind: "choice", itemId }
    : { kind: "text", text: answerName(view.quizId, itemId, "de") };
}

/** A wrong answer of the right kind. */
export async function wrongAnswer(
  t: TestConvex,
  inviteCode: string,
  index: number,
): Promise<Answer> {
  const view = await t.query(api.duels.view, { token: HOST, inviteCode });
  const itemId = await solution(t, index);
  const question = view?.role === "member" ? view.round?.question : null;
  if (question == null) throw new Error("no open question");
  const other = question.options?.find((option) => option !== itemId);
  return other === undefined
    ? { kind: "text", text: "Atlantis" }
    : { kind: "choice", itemId: other };
}
