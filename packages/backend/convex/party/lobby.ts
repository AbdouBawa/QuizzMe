// Around the game: create, join, leave, remove, choose, start and play again. Every function first
// resolves the caller from the guest token and checks membership or the host's rights itself.
import {
  DUEL_CONFIG,
  DUEL_PRESETS,
  MAX_PARTY_PLAYERS,
  MIN_PARTY_PLAYERS,
  isAway,
} from "@quizzme/quiz-core";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { mutation, type MutationCtx } from "../_generated/server";
import { requirePlayer } from "../guest";
import { MAX_CODE_ATTEMPTS, randomCode, randomSeed } from "../lobby";
import {
  codeValidator,
  difficultyValidator,
  quizIdValidator,
  tokenValidator,
  type DuelChoice,
} from "../validators";
import {
  MAX_MEMBER_ROWS,
  allMembers,
  findMember,
  findRound,
  isIn,
  requireHost,
  requireMember,
  requireParty,
  type Member,
  type Party,
} from "./data";
import { closeIfDone, createRound, endGame } from "./rounds";

/** After the game the others wait this long for the host before anyone may play again. */
export const TAKE_OVER_MS = 30_000;

const targetArgs = { token: tokenValidator, inviteCode: codeValidator };
const choiceArgs = { quizId: quizIdValidator, difficulty: difficultyValidator };

/** What a member starts a game with. */
const FRESH = { score: 0, lastPoints: 0, missed: 0, firstRound: 0, played: false, hintBonus: 0 };

async function freeCode(ctx: MutationCtx): Promise<string> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const inviteCode = randomCode();
    const taken = await ctx.db
      .query("parties")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
      .first();
    if (taken === null) return inviteCode;
  }
  throw new ConvexError("no-free-code");
}

const choiceFields = ({ quizId, difficulty }: DuelChoice) => ({
  quizId,
  difficulty,
  settings: DUEL_PRESETS[difficulty],
});

export const create = mutation({
  args: { token: tokenValidator, ...choiceArgs },
  handler: async (ctx, { token, ...choice }): Promise<{ inviteCode: string }> => {
    const { _id: playerId, name } = await requirePlayer(ctx, token);
    const inviteCode = await freeCode(ctx);
    const partyId = await ctx.db.insert("parties", {
      ...choiceFields(choice),
      inviteCode,
      viewKey: crypto.randomUUID(),
      hostSeat: 1,
      nextSeat: 2,
      game: 1,
      phase: "lobby",
      seed: randomSeed(),
      config: DUEL_CONFIG,
      roundIndex: 0,
    });
    await ctx.db.insert("partyMembers", {
      ...FRESH,
      partyId,
      playerId,
      name,
      seat: 1,
      status: "in",
    });
    return { inviteCode };
  },
});

/** The first round somebody who comes now can still play from its start. */
function nextRound({ phase, roundIndex, config }: Party): number {
  if (phase === "lobby" || phase === "countdown") return 0;
  return phase === "finished" ? config.roundCount : roundIndex + 1;
}

/** A new seat, or the old one with its points for somebody who comes back. */
async function takeSeat(
  ctx: MutationCtx,
  party: Party,
  player: Doc<"players">,
  members: readonly Member[],
): Promise<number> {
  const { _id: partyId, nextSeat } = party;
  const { _id: playerId, name } = player;
  const firstRound = nextRound(party);
  const known = members.find((member) => member.playerId === playerId);
  if (known !== undefined) {
    const { _id: memberId, seat } = known;
    await ctx.db.patch("partyMembers", memberId, { status: "in", name, firstRound, missed: 0 });
    return seat;
  }
  if (members.length >= MAX_MEMBER_ROWS) throw new ConvexError("party-full");
  await ctx.db.insert("partyMembers", {
    ...FRESH,
    partyId,
    playerId,
    name,
    firstRound,
    seat: nextSeat,
    status: "in",
  });
  await ctx.db.patch("parties", partyId, { nextSeat: nextSeat + 1 });
  return nextSeat;
}

/** Joins at any time; joining again is a no-op. Whoever comes into an empty party is its host. */
export const join = mutation({
  args: targetArgs,
  handler: async (ctx, target): Promise<null> => {
    const { player, party } = await requireParty(ctx, target);
    const { _id: partyId } = party;
    const { _id: playerId } = player;
    const known = await findMember(ctx, partyId, playerId);
    if (known?.status === "in") return null;
    if (known?.status === "removed") throw new ConvexError("removed");
    const members = await allMembers(ctx, partyId);
    const present = members.filter(isIn);
    if (present.length >= MAX_PARTY_PLAYERS) throw new ConvexError("party-full");
    const seat = await takeSeat(ctx, party, player, members);
    if (present.length === 0) await ctx.db.patch("parties", partyId, { hostSeat: seat });
    return null;
  },
});

/** The next host: the first seat that is still playing, otherwise the first one present. */
async function passHost(
  ctx: MutationCtx,
  partyId: Id<"parties">,
  present: readonly Member[],
): Promise<void> {
  const next = present.find((member) => !isAway(member)) ?? present[0];
  if (next !== undefined) await ctx.db.patch("parties", partyId, { hostSeat: next.seat });
}

/** Leaves the party. Points already won stay in the standings of the game. */
export const leave = mutation({
  args: targetArgs,
  handler: async (ctx, target): Promise<null> => {
    const { player, party } = await requireParty(ctx, target);
    const { _id: partyId, phase } = party;
    const { _id: playerId } = player;
    const me = await findMember(ctx, partyId, playerId);
    if (me === null || !isIn(me)) return null;
    const { _id: memberId } = me;
    if (phase === "lobby" || !me.played) await ctx.db.delete("partyMembers", memberId);
    else await ctx.db.patch("partyMembers", memberId, { status: "left" });
    const present = (await allMembers(ctx, partyId)).filter(isIn);
    if (party.hostSeat === me.seat) await passHost(ctx, partyId, present);
    if (phase === "lobby" || phase === "finished") return null;
    if (present.length === 0) await endGame(ctx, party);
    else await closeIfDone(ctx, party, await findRound(ctx, party, party.roundIndex));
    return null;
  },
});

function assertWaiting({ phase }: Party): void {
  if (phase !== "lobby") throw new ConvexError("already-started");
}

/** The host sends somebody away before the game. They cannot come back or watch any more. */
export const remove = mutation({
  args: { ...targetArgs, seat: v.number() },
  handler: async (ctx, { seat, ...target }): Promise<null> => {
    const { party, me } = await requireHost(ctx, target);
    assertWaiting(party);
    const { _id: partyId } = party;
    const member = (await allMembers(ctx, partyId)).find((row) => row.seat === seat);
    if (member === undefined || seat === me.seat || !isIn(member)) return null;
    const { _id: memberId } = member;
    await ctx.db.patch("partyMembers", memberId, { status: "removed" });
    await ctx.db.patch("parties", partyId, { viewKey: crypto.randomUUID() });
    return null;
  },
});

/** The host chooses another quiz or difficulty before the game. */
export const configure = mutation({
  args: { ...targetArgs, ...choiceArgs },
  handler: async (ctx, { quizId, difficulty, ...target }): Promise<null> => {
    const { party } = await requireHost(ctx, target);
    assertWaiting(party);
    const { _id: partyId } = party;
    await ctx.db.patch("parties", partyId, choiceFields({ quizId, difficulty }));
    return null;
  },
});

export const start = mutation({
  args: targetArgs,
  handler: async (ctx, target): Promise<null> => {
    const { party } = await requireHost(ctx, target);
    assertWaiting(party);
    const { _id: partyId } = party;
    const present = (await allMembers(ctx, partyId)).filter(isIn);
    if (present.length < MIN_PARTY_PLAYERS) throw new ConvexError("not-enough-players");
    await ctx.db.patch("parties", partyId, { phase: "countdown", roundIndex: 0 });
    await createRound(ctx, party, 0, "first");
    return null;
  },
});

/** From when on every member may play again, not only the host. */
export const takeOverAt = ({ phase, finishedAt }: Party): number | null =>
  phase === "finished" && finishedAt !== undefined ? finishedAt + TAKE_OVER_MS : null;

/**
 * After a game: everyone back to the waiting room, with new questions. The host may do this at
 * once, everybody else after a while (they become the host), in case the host is gone.
 */
export const again = mutation({
  args: targetArgs,
  handler: async (ctx, target): Promise<null> => {
    const { party, me } = await requireMember(ctx, target);
    // Somebody else was faster.
    if (party.phase === "lobby") return null;
    if (party.phase !== "finished") throw new ConvexError("not-finished");
    if (party.hostSeat !== me.seat && Date.now() < (takeOverAt(party) ?? 0)) {
      throw new ConvexError("not-host");
    }
    const { _id: partyId } = party;
    for (const member of await allMembers(ctx, partyId)) {
      const { _id: memberId, status } = member;
      if (status === "left") await ctx.db.delete("partyMembers", memberId);
      if (status !== "in") continue;
      // Whoever was away stays so until they touch the page: nobody waits for a closed tab, and it
      // does not become the host.
      const missed = isAway(member) && member.seat !== me.seat ? member.missed : 0;
      await ctx.db.patch("partyMembers", memberId, { ...FRESH, missed });
    }
    await ctx.db.patch("parties", partyId, {
      phase: "lobby",
      game: party.game + 1,
      seed: randomSeed(),
      roundIndex: 0,
      hostSeat: me.seat,
      finishedAt: undefined,
    });
    return null;
  },
});
