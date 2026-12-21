// Lobby logic behind duels.create, duels.join and duels.start (plain helpers, no endpoints).
import { DUEL_PRESETS, duelConfig, type DuelConfig, type DuelDifficulty } from "@quizzme/quiz-core";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { QuizId } from "./registry";
import { createRound } from "./rounds";
import { INVITE_ALPHABET, INVITE_LENGTH, parseInviteCode } from "./validators";

const MAX_CODE_ATTEMPTS = 10;

function randomCode(): string {
  let code = "";
  for (let i = 0; i < INVITE_LENGTH; i++) {
    code += INVITE_ALPHABET.charAt(Math.floor(Math.random() * INVITE_ALPHABET.length));
  }
  return code;
}

export async function findDuel(ctx: QueryCtx, inviteCode: string): Promise<Doc<"duels"> | null> {
  const code = parseInviteCode(inviteCode);
  return await ctx.db
    .query("duels")
    .withIndex("by_invite_code", (q) => q.eq("inviteCode", code))
    .unique();
}

export async function requireDuel(ctx: QueryCtx, inviteCode: string): Promise<Doc<"duels">> {
  const duel = await findDuel(ctx, inviteCode);
  if (duel === null) throw new ConvexError("duel-not-found");
  return duel;
}

export function isMember(duel: Doc<"duels">, playerId: Id<"players">): boolean {
  return duel.hostId === playerId || duel.guestId === playerId;
}

function safeConfig(choice: { roundCount?: number; roundMs?: number }): DuelConfig {
  try {
    return duelConfig(choice);
  } catch {
    throw new ConvexError("invalid-config");
  }
}

export async function createDuel(
  ctx: MutationCtx,
  hostId: Id<"players">,
  options: { quizId: QuizId; difficulty: DuelDifficulty; roundCount?: number; roundMs?: number },
): Promise<{ inviteCode: string }> {
  const { quizId, difficulty } = options;
  const config = safeConfig(options);
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const inviteCode = randomCode();
    const taken = await ctx.db
      .query("duels")
      .withIndex("by_invite_code", (q) => q.eq("inviteCode", inviteCode))
      .first();
    if (taken !== null) continue;
    await ctx.db.insert("duels", {
      inviteCode,
      quizId,
      hostId,
      guestId: null,
      phase: "lobby",
      // Independent of the invite code: knowing the link does not reveal the questions.
      seed: Math.floor(Math.random() * 2 ** 32),
      config,
      difficulty,
      settings: DUEL_PRESETS[difficulty],
      roundIndex: 0,
    });
    return { inviteCode };
  }
  throw new ConvexError("no-free-code");
}

/** Joins as guest. Joining again (host or guest) is a no-op; a third player is rejected. */
export async function joinDuel(
  ctx: MutationCtx,
  duel: Doc<"duels">,
  playerId: Id<"players">,
): Promise<void> {
  if (isMember(duel, playerId)) return;
  if (duel.guestId !== null) throw new ConvexError("duel-full");
  if (duel.phase !== "lobby") throw new ConvexError("not-joinable");
  const { _id: duelId } = duel;
  await ctx.db.patch("duels", duelId, { guestId: playerId });
}

/** Host only, with a guest present: starts the countdown and schedules round 0. */
export async function startDuel(
  ctx: MutationCtx,
  duel: Doc<"duels">,
  playerId: Id<"players">,
): Promise<void> {
  if (duel.hostId !== playerId) throw new ConvexError("not-host");
  if (duel.guestId === null) throw new ConvexError("no-opponent");
  if (duel.phase !== "lobby") throw new ConvexError("already-started");
  const { _id: duelId } = duel;
  await ctx.db.patch("duels", duelId, { phase: "countdown", roundIndex: 0 });
  await createRound(ctx, duel, 0, "first");
}
