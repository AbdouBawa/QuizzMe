// Shared setup for the party tests: named guests, a started game, short calls per player.
import type { Answer, DuelDifficulty } from "@quizzme/quiz-core";
import { api } from "../convex/_generated/api";
import type { QuizId } from "../convex/validators";
import { advance, answerName, token, type TestConvex } from "./duel-setup";

const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

/** Guest number `n` (from 0): "P1", "P2", … */
export const guest = (n: number): string => token(ALPHABET.charAt(n));
export const nameOf = (n: number): string => `P${String(n + 1)}`;

export interface Choice {
  readonly quizId: QuizId;
  readonly difficulty: DuelDifficulty;
}
const FLAGS: Choice = { quizId: "flags", difficulty: "medium" };

export async function ensure(t: TestConvex, n: number): Promise<string> {
  await t.mutation(api.players.ensure, { token: guest(n), name: nameOf(n) });
  return guest(n);
}

export const join = async (t: TestConvex, inviteCode: string, n: number): Promise<void> => {
  await t.mutation(api.party.lobby.join, { token: await ensure(t, n), inviteCode });
};

/** Guest 0 hosts, the others have joined; returns the invite code. */
export async function waitingRoom(t: TestConvex, count: number, choice = FLAGS): Promise<string> {
  const host = await ensure(t, 0);
  const { inviteCode } = await t.mutation(api.party.lobby.create, { token: host, ...choice });
  for (let n = 1; n < count; n++) await join(t, inviteCode, n);
  return inviteCode;
}

/** A started game whose first round is open. */
export async function openGame(t: TestConvex, count: number, choice = FLAGS): Promise<string> {
  const inviteCode = await waitingRoom(t, count, choice);
  await t.mutation(api.party.lobby.start, { token: guest(0), inviteCode });
  await advance(t, 3_000);
  return inviteCode;
}

export async function meOf(t: TestConvex, inviteCode: string, n: number) {
  const me = await t.query(api.party.view.me, { token: guest(n), inviteCode });
  if (me?.role !== "member") throw new Error(`${nameOf(n)} is not a member`);
  return me;
}

/** The shared view, opened with the key of guest `n`. */
export async function boardOf(t: TestConvex, inviteCode: string, n = 0) {
  const { key } = await meOf(t, inviteCode, n);
  const board = await t.query(api.party.view.board, { inviteCode, key });
  if (board === null) throw new Error("no board");
  return board;
}

/** Solution of round `index` in the newest game (test only: reads the database directly). */
export async function solutionOf(t: TestConvex, index: number): Promise<string> {
  return await t.run(async (ctx) => {
    const rounds = await ctx.db.query("partyRounds").order("desc").collect();
    const round = rounds.find((row) => row.index === index);
    if (round === undefined) throw new Error(`no round ${String(index)}`);
    return round.itemId;
  });
}

export async function answerFor(
  t: TestConvex,
  inviteCode: string,
  kind: "right" | "wrong",
): Promise<Answer> {
  const { round, quizId } = await boardOf(t, inviteCode);
  if (round?.question == null) throw new Error("no open question");
  const { options } = round.question;
  const itemId = await solutionOf(t, round.index);
  if (options === null) {
    const text = kind === "right" ? answerName(quizId, itemId, "de") : "Atlantis";
    return { kind: "text", text };
  }
  const other = options.find((option) => option !== itemId);
  return { kind: "choice", itemId: kind === "right" || other === undefined ? itemId : other };
}

/** Guest `n` answers the current question. */
export async function answer(
  t: TestConvex,
  inviteCode: string,
  n: number,
  kind: "right" | "wrong" = "right",
): Promise<void> {
  const { game, round } = await boardOf(t, inviteCode);
  await t.mutation(api.party.play.submitAnswer, {
    token: guest(n),
    inviteCode,
    game,
    roundIndex: round?.index ?? 0,
    answer: await answerFor(t, inviteCode, kind),
  });
}

/** Lets the solution pass until the next question is open. */
export const nextQuestion = (t: TestConvex) => advance(t, 3_000);

/** Nobody answers until the game is over. */
export async function sitOut(t: TestConvex): Promise<void> {
  for (let index = 0; index < 11; index++) {
    await advance(t, 15_000);
    await advance(t, 3_000);
  }
}

export const byName = <P extends { name: string }>(players: readonly P[], n: number): P => {
  const found = players.find(({ name }) => name === nameOf(n));
  if (found === undefined) throw new Error(`${nameOf(n)} is missing`);
  return found;
};
