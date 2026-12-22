// Round lifecycle of a party. Like the duel: two timers per round, and a timer that comes too late
// changes nothing. A game has a fixed number of rounds, so it ends even when nobody is there.
import {
  afterClose,
  expectedPlayers,
  hintBonus,
  isAway,
  scheduleRound,
  takesPart,
} from "@quizzme/quiz-core";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { duelQuestion } from "../registry";
import {
  allMembers,
  asPlayer,
  gameRounds,
  isIn,
  memberHints,
  roundAnswers,
  type Member,
  type Party,
  type PartyRound,
} from "./data";

/** Inserts round `index` as pending and schedules its opening and closing. */
export async function createRound(
  ctx: MutationCtx,
  party: Party,
  index: number,
  kind: "first" | "next",
): Promise<void> {
  const { _id: partyId, game, config } = party;
  const { startsAt, deadline } = scheduleRound(config, Date.now(), kind);
  const { itemId } = duelQuestion(party, index);
  const roundId = await ctx.db.insert("partyRounds", {
    partyId,
    game,
    index,
    itemId,
    status: "pending",
    startsAt,
    deadline,
  });
  await ctx.scheduler.runAt(startsAt, internal.party.rounds.open, { roundId });
  await ctx.scheduler.runAt(deadline, internal.party.rounds.close, { roundId });
}

/** What the closed round means for one member; null if it changes nothing. */
function booked(member: Member, answer: Doc<"partyAnswers"> | undefined, index: number) {
  if (answer !== undefined) {
    const { points } = answer;
    return { score: member.score + points, lastPoints: points, missed: 0, played: true };
  }
  if (takesPart(asPlayer(member), index)) {
    return { lastPoints: 0, missed: member.missed + 1, played: true };
  }
  return member.lastPoints === 0 ? null : { lastPoints: 0 };
}

/** The bonus for saved hints: only for members who were there from the first round to the last. */
async function bookHintBonus(
  ctx: MutationCtx,
  party: Party,
  member: Member,
  answered: boolean,
): Promise<void> {
  if (!isIn(member) || member.firstRound > 0) return;
  // `member` is from before the last round, so one more missed question costs nobody the bonus.
  if (isAway(member) && !answered) return;
  const { _id: memberId } = member;
  const used = await memberHints(ctx, memberId, party.game);
  await ctx.db.patch("partyMembers", memberId, { hintBonus: hintBonus(used.length) });
}

/** Closes a round once, books its points and moves the party on. */
async function closeRound(ctx: MutationCtx, party: Party, round: PartyRound): Promise<void> {
  if (round.status === "closed") return;
  const { _id: roundId, index } = round;
  const { _id: partyId } = party;
  const now = Date.now();
  await ctx.db.patch("partyRounds", roundId, { status: "closed", cutOff: now < round.deadline });
  const next = afterClose(index, party.config);
  const answers = await roundAnswers(ctx, roundId);
  for (const member of await allMembers(ctx, partyId)) {
    const { _id: memberId } = member;
    const answer = answers.find((row) => row.memberId === memberId);
    const change = booked(member, answer, index);
    if (change !== null) await ctx.db.patch("partyMembers", memberId, change);
    if (next.kind === "finish") await bookHintBonus(ctx, party, member, answer !== undefined);
  }
  if (next.kind === "finish") {
    await ctx.db.patch("parties", partyId, { phase: "finished", finishedAt: now });
    return;
  }
  await ctx.db.patch("parties", partyId, { phase: "round-closed" });
  await createRound(ctx, party, next.index, "next");
}

/** Closes the open round early once everybody it waits for has answered. */
export async function closeIfDone(
  ctx: MutationCtx,
  party: Party,
  round: PartyRound | null,
): Promise<void> {
  if (round?.status !== "open") return;
  const { _id: partyId } = party;
  const { _id: roundId } = round;
  const answers = await roundAnswers(ctx, roundId);
  const answered = new Set(answers.map(({ memberId }) => memberId));
  const members = await allMembers(ctx, partyId);
  const waiting = expectedPlayers(members.map(asPlayer), round.index).filter(
    ({ member: { _id: memberId } }) => !answered.has(memberId),
  );
  if (waiting.length === 0) await closeRound(ctx, party, round);
}

/** Ends a running game at once because nobody is left. Its timers find nothing to do. */
export async function endGame(ctx: MutationCtx, party: Party): Promise<void> {
  const { _id: partyId } = party;
  for (const { _id: roundId, status } of await gameRounds(ctx, party)) {
    if (status === "open") {
      await ctx.db.patch("partyRounds", roundId, { status: "closed", cutOff: true });
    }
    if (status === "pending") await ctx.db.delete("partyRounds", roundId);
  }
  await ctx.db.patch("parties", partyId, { phase: "finished", finishedAt: Date.now() });
}

export const open = internalMutation({
  args: { roundId: v.id("partyRounds") },
  handler: async (ctx, { roundId }): Promise<null> => {
    const round = await ctx.db.get("partyRounds", roundId);
    if (round?.status !== "pending") return null;
    await ctx.db.patch("partyRounds", roundId, { status: "open" });
    // The views follow roundIndex, so they move on only when the next question is visible.
    await ctx.db.patch("parties", round.partyId, { phase: "round-open", roundIndex: round.index });
    return null;
  },
});

export const close = internalMutation({
  args: { roundId: v.id("partyRounds") },
  handler: async (ctx, { roundId }): Promise<null> => {
    const round = await ctx.db.get("partyRounds", roundId);
    if (round === null) return null;
    const party = await ctx.db.get("parties", round.partyId);
    if (party !== null) await closeRound(ctx, party, round);
    return null;
  },
});
