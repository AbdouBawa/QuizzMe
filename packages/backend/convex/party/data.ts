// Reading a party and its members (plain helpers, no endpoints).
import { DUEL_CONFIG, HINTS_PER_DUEL, type PartyPlayer } from "@quizzme/quiz-core";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { requirePlayer } from "../guest";
import { parseInviteCode } from "../validators";

export type Party = Doc<"parties">;
export type Member = Doc<"partyMembers">;
export type PartyRound = Doc<"partyRounds">;

/** Rows per party, with everyone who left or was removed. Upper bound of every member query. */
export const MAX_MEMBER_ROWS = 24;

export async function findParty(ctx: QueryCtx, inviteCode: string): Promise<Party | null> {
  const code = parseInviteCode(inviteCode);
  return await ctx.db
    .query("parties")
    .withIndex("by_invite_code", (q) => q.eq("inviteCode", code))
    .unique();
}

/** All members by seat, including those who left or were removed. */
export async function allMembers(ctx: QueryCtx, partyId: Id<"parties">): Promise<Member[]> {
  return await ctx.db
    .query("partyMembers")
    .withIndex("by_party_seat", (q) => q.eq("partyId", partyId))
    .take(MAX_MEMBER_ROWS);
}

export const isIn = ({ status }: Member): boolean => status === "in";

export const asPlayer = (member: Member): PartyPlayer & { readonly member: Member } => ({
  present: isIn(member),
  firstRound: member.firstRound,
  missed: member.missed,
  member,
});

export async function findMember(
  ctx: QueryCtx,
  partyId: Id<"parties">,
  playerId: Id<"players">,
): Promise<Member | null> {
  return await ctx.db
    .query("partyMembers")
    .withIndex("by_party_player", (q) => q.eq("partyId", partyId).eq("playerId", playerId))
    .unique();
}

export interface Target {
  readonly token: string;
  readonly inviteCode: string;
}

/** The calling guest and the party; both must exist. */
export async function requireParty(ctx: QueryCtx, { token, inviteCode }: Target) {
  const player = await requirePlayer(ctx, token);
  const party = await findParty(ctx, inviteCode);
  if (party === null) throw new ConvexError("party-not-found");
  return { player, party };
}

/** The party and the calling guest as one of its present members. */
export async function requireMember(ctx: QueryCtx, target: Target) {
  const { player, party } = await requireParty(ctx, target);
  const { _id: partyId } = party;
  const { _id: playerId } = player;
  const me = await findMember(ctx, partyId, playerId);
  if (me === null || !isIn(me)) throw new ConvexError("not-a-member");
  return { party, me };
}

/** Like requireMember, for what only the host may do. */
export async function requireHost(ctx: QueryCtx, target: Target) {
  const found = await requireMember(ctx, target);
  if (found.party.hostSeat !== found.me.seat) throw new ConvexError("not-host");
  return found;
}

/** Round `index` of the current game, or null. */
export async function findRound(
  ctx: QueryCtx,
  party: Party,
  index: number,
): Promise<PartyRound | null> {
  const { _id: partyId, game } = party;
  return await ctx.db
    .query("partyRounds")
    .withIndex("by_party_game_index", (q) =>
      q.eq("partyId", partyId).eq("game", game).eq("index", index),
    )
    .unique();
}

export async function gameRounds(ctx: QueryCtx, party: Party): Promise<PartyRound[]> {
  const { _id: partyId, game } = party;
  return await ctx.db
    .query("partyRounds")
    .withIndex("by_party_game_index", (q) => q.eq("partyId", partyId).eq("game", game))
    .take(DUEL_CONFIG.roundCount);
}

/** The answers of one round, at most one per member. */
export async function roundAnswers(
  ctx: QueryCtx,
  roundId: Id<"partyRounds">,
): Promise<Doc<"partyAnswers">[]> {
  return await ctx.db
    .query("partyAnswers")
    .withIndex("by_round_member", (q) => q.eq("roundId", roundId))
    .take(MAX_MEMBER_ROWS);
}

export async function memberHints(
  ctx: QueryCtx,
  memberId: Id<"partyMembers">,
  game: number,
): Promise<Doc<"partyHints">[]> {
  return await ctx.db
    .query("partyHints")
    .withIndex("by_member_game", (q) => q.eq("memberId", memberId).eq("game", game))
    .take(HINTS_PER_DUEL);
}
