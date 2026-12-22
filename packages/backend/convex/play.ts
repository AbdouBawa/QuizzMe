// Answer and hint handling behind duels.submitAnswer and duels.requestHint (plain helpers, no endpoints).
import {
  HINTS_PER_DUEL,
  PLAYERS_PER_DUEL,
  evaluateHintRequest,
  evaluateSubmission,
  scoreAnswer,
  shouldCloseEarly,
  type Answer,
  type Hint,
} from "@quizzme/quiz-core";
import { ConvexError, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { duelQuestion, type DuelQuestion, type DuelSpec } from "./registry";
import { closeRound, findRound } from "./rounds";
import { MAX_ANSWER_LENGTH, type hintValidator } from "./validators";

/** Rejects answers that do not fit the question: wrong kind, unknown option, overlong text. */
export function assertAnswerShape(question: DuelQuestion, answer: Answer): void {
  const { mode, options } = question.publicQuestion;
  if (answer.kind === "choice") {
    if (mode.kind !== "choice" || !(options ?? []).includes(answer.itemId)) {
      throw new ConvexError("invalid-answer");
    }
    return;
  }
  if (mode.kind !== "type" || answer.text.length > MAX_ANSWER_LENGTH) {
    throw new ConvexError("invalid-answer");
  }
}

async function hasAnswered(
  ctx: MutationCtx,
  roundId: Id<"rounds">,
  playerId: Id<"players">,
): Promise<boolean> {
  const existing = await ctx.db
    .query("answers")
    .withIndex("by_round_player", (q) => q.eq("roundId", roundId).eq("playerId", playerId))
    .first();
  return existing !== null;
}

async function findHint(
  ctx: MutationCtx,
  roundId: Id<"rounds">,
  playerId: Id<"players">,
): Promise<Doc<"hints"> | null> {
  return await ctx.db
    .query("hints")
    .withIndex("by_round_player", (q) => q.eq("roundId", roundId).eq("playerId", playerId))
    .unique();
}

async function answerCount(ctx: MutationCtx, roundId: Id<"rounds">): Promise<number> {
  const answers = await ctx.db
    .query("answers")
    .withIndex("by_round_player", (q) => q.eq("roundId", roundId))
    .take(PLAYERS_PER_DUEL);
  return answers.length;
}

/** The current question of the round, rebuilt from the seed and checked against the stored id. */
export function roundQuestion(
  duel: DuelSpec,
  round: { readonly index: number; readonly itemId: string },
): DuelQuestion {
  const question = duelQuestion(duel, round.index);
  if (question.itemId !== round.itemId) throw new Error("question-drift");
  return question;
}

/** Validates timing and shape, scores with server time, stores, and closes early if both answered. */
export async function submitAnswer(
  ctx: MutationCtx,
  duel: Doc<"duels">,
  playerId: Id<"players">,
  input: { roundIndex: number; answer: Answer },
): Promise<void> {
  const { _id: duelId } = duel;
  const round = await findRound(ctx, duelId, input.roundIndex);
  if (round === null) throw new ConvexError("not-open");
  const { _id: roundId } = round;
  const now = Date.now();
  const verdict = evaluateSubmission({
    round,
    alreadyAnswered: await hasAnswered(ctx, roundId, playerId),
    now,
  });
  if (!verdict.ok) throw new ConvexError(verdict.reason);
  const question = roundQuestion(duel, round);
  assertAnswerShape(question, input.answer);
  const correct = question.check(input.answer);
  const { elapsedMs } = verdict;
  const limitMs = duel.config.roundMs;
  const hintUsed = (await findHint(ctx, roundId, playerId)) !== null;
  const points = scoreAnswer({ correct, elapsedMs, limitMs, hintUsed });
  await ctx.db.insert("answers", {
    duelId,
    roundId,
    playerId,
    answer: input.answer,
    correct,
    points,
    elapsedMs,
  });
  if (shouldCloseEarly(await answerCount(ctx, roundId))) await closeRound(ctx, round);
}

/** The hint of a question, in the form the database stores. */
export function newHint(question: DuelQuestion, locale: string): Infer<typeof hintValidator> {
  const hint = question.hint(locale);
  return hint.kind === "remove" ? { ...hint, removed: [...hint.removed] } : { ...hint };
}

/** The player's hint for the open round: created once, a repeated request returns the same. Limited per duel. */
export async function requestHint(
  ctx: MutationCtx,
  duel: Doc<"duels">,
  playerId: Id<"players">,
  input: { roundIndex: number; locale: string },
): Promise<Hint> {
  const { _id: duelId } = duel;
  const round = await findRound(ctx, duelId, input.roundIndex);
  if (round === null) throw new ConvexError("not-open");
  const { _id: roundId } = round;
  const verdict = evaluateHintRequest({
    round,
    alreadyAnswered: await hasAnswered(ctx, roundId, playerId),
    now: Date.now(),
  });
  if (!verdict.ok) throw new ConvexError(verdict.reason);
  const stored = await findHint(ctx, roundId, playerId);
  if (stored !== null) return stored.hint;
  const taken = await ctx.db
    .query("hints")
    .withIndex("by_duel_player", (q) => q.eq("duelId", duelId).eq("playerId", playerId))
    .take(HINTS_PER_DUEL);
  if (taken.length >= HINTS_PER_DUEL) throw new ConvexError("no-hints-left");
  const hint = newHint(roundQuestion(duel, round), input.locale);
  await ctx.db.insert("hints", { duelId, roundId, playerId, hint });
  return hint;
}
