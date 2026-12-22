// What a client may see of a duel (behind duels.view). Built from an explicit allowlist:
// no ids, no seed, no token hash; solution and answers only for closed rounds.
import {
  HINTS_PER_DUEL,
  PLAYERS_PER_DUEL,
  hintBonus,
  hintsLeft,
  totals,
  winner,
  type Answer,
  type DuelDifficulty,
  type DuelPhase,
  type Hint,
  type PublicQuestion,
} from "@quizzme/quiz-core";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { isMember } from "./lobby";
import { duelQuestion, type WirePrompt } from "./registry";
import { findRound } from "./rounds";
import type { QuizId } from "./validators";

export interface AnswerResult {
  readonly answer: Answer;
  readonly correct: boolean;
  readonly points: number;
}

export interface RoundView {
  readonly index: number;
  readonly status: Doc<"rounds">["status"];
  readonly startsAt: number;
  readonly deadline: number;
  /** Null while the round is pending. */
  readonly question: PublicQuestion<WirePrompt> | null;
  readonly myAnswered: boolean;
  readonly opponentAnswered: boolean;
  readonly myHint: Hint | null;
  /** Hints this player may still take in the duel. */
  readonly myHintsLeft: number;
  /** Only whether, never what: the opponent's hint content stays on the server. */
  readonly opponentHintUsed: boolean;
  /** Only for closed rounds. */
  readonly result: {
    readonly solutionItemId: string;
    readonly mine: AnswerResult | null;
    readonly theirs: AnswerResult | null;
  } | null;
}

export interface PlayerView {
  readonly name: string;
  /** Points of the closed rounds, without `hintBonus`. */
  readonly score: number;
  /** Extra points for hints that were not taken; 0 until the duel was played to the end. */
  readonly hintBonus: number;
}

export interface MemberView {
  readonly role: "member";
  readonly phase: DuelPhase;
  readonly quizId: QuizId;
  readonly roundCount: number;
  readonly difficulty: DuelDifficulty;
  readonly isHost: boolean;
  readonly me: PlayerView;
  readonly opponent: PlayerView | null;
  readonly round: RoundView | null;
  /** Set when the duel is finished. */
  readonly outcome: "won" | "lost" | "draw" | null;
}

export interface VisitorView {
  readonly role: "visitor";
  readonly phase: DuelPhase;
  readonly quizId: QuizId;
  readonly difficulty: DuelDifficulty;
  readonly hostName: string;
  readonly joinable: boolean;
}

const toResult = (answer: Doc<"answers"> | undefined): AnswerResult | null =>
  answer === undefined
    ? null
    : { answer: answer.answer, correct: answer.correct, points: answer.points };

interface RoundEntries {
  readonly mine: Doc<"answers"> | undefined;
  readonly theirs: Doc<"answers"> | undefined;
  /** All hints of the duel, not only of this round. */
  readonly hints: readonly Doc<"hints">[];
  readonly myId: Id<"players">;
}

function roundView(duel: Doc<"duels">, round: Doc<"rounds">, entries: RoundEntries): RoundView {
  const { mine, theirs, hints, myId } = entries;
  const { _id: roundId } = round;
  const roundHints = hints.filter((row) => row.roundId === roundId);
  const closed = round.status === "closed";
  const question =
    round.status === "pending" ? null : duelQuestion(duel, round.index).publicQuestion;
  return {
    index: round.index,
    status: round.status,
    startsAt: round.startsAt,
    deadline: round.deadline,
    question,
    myAnswered: mine !== undefined,
    opponentAnswered: theirs !== undefined,
    myHint: roundHints.find((row) => row.playerId === myId)?.hint ?? null,
    myHintsLeft: hintsLeft(hints.filter((row) => row.playerId === myId).length),
    opponentHintUsed: roundHints.some((row) => row.playerId !== myId),
    result: closed
      ? { solutionItemId: round.itemId, mine: toResult(mine), theirs: toResult(theirs) }
      : null,
  };
}

async function duelHints(ctx: QueryCtx, duelId: Id<"duels">) {
  return await ctx.db
    .query("hints")
    .withIndex("by_duel_player", (q) => q.eq("duelId", duelId))
    .take(PLAYERS_PER_DUEL * HINTS_PER_DUEL);
}

async function closedRoundIds(ctx: QueryCtx, duelId: Id<"duels">): Promise<Set<Id<"rounds">>> {
  const rounds = await ctx.db
    .query("rounds")
    .withIndex("by_duel_index", (q) => q.eq("duelId", duelId))
    .collect();
  return new Set(rounds.filter((round) => round.status === "closed").map(({ _id: id }) => id));
}

function outcome(
  phase: DuelPhase,
  me: PlayerView,
  opponent: PlayerView | null,
): MemberView["outcome"] {
  if (phase !== "finished" || opponent === null) return null;
  const result = winner(
    { playerId: "me", score: me.score + me.hintBonus },
    { playerId: "opponent", score: opponent.score + opponent.hintBonus },
  );
  if (result === "draw") return "draw";
  return result === "me" ? "won" : "lost";
}

const sameRound =
  ({ _id: roundId }: Doc<"rounds">) =>
  (answer: Doc<"answers">): boolean =>
    answer.roundId === roundId;

export async function memberView(
  ctx: QueryCtx,
  duel: Doc<"duels">,
  me: Doc<"players">,
): Promise<MemberView> {
  const { _id: duelId, hostId, guestId } = duel;
  const { _id: myId } = me;
  const opponentId = hostId === myId ? guestId : hostId;
  const opponent = opponentId === null ? null : await ctx.db.get("players", opponentId);
  const answers = await ctx.db
    .query("answers")
    .withIndex("by_duel", (q) => q.eq("duelId", duelId))
    .collect();
  const closed = await closedRoundIds(ctx, duelId);
  const scores = totals(
    answers.map((answer) => ({
      playerId: answer.playerId,
      points: answer.points,
      roundClosed: closed.has(answer.roundId),
    })),
  );
  const hints = await duelHints(ctx, duelId);
  const playedToEnd = duel.phase === "finished" && duel.forfeitedBy === undefined;
  const playerView = ({ _id: id, name }: Doc<"players">): PlayerView => ({
    name,
    score: scores[id] ?? 0,
    hintBonus: playedToEnd ? hintBonus(hints.filter((row) => row.playerId === id).length) : 0,
  });
  const mine = playerView(me);
  const theirs = opponent === null ? null : playerView(opponent);
  const round = await findRound(ctx, duelId, duel.roundIndex);
  const roundAnswers = round === null ? [] : answers.filter(sameRound(round));
  const forPlayer = (playerId: Id<"players"> | null) =>
    roundAnswers.find((answer) => answer.playerId === playerId);
  return {
    role: "member",
    phase: duel.phase,
    quizId: duel.quizId,
    roundCount: duel.config.roundCount,
    difficulty: duel.difficulty,
    isHost: hostId === myId,
    me: mine,
    opponent: theirs,
    round:
      round === null
        ? null
        : roundView(duel, round, {
            mine: forPlayer(myId),
            theirs: forPlayer(opponentId),
            hints,
            myId,
          }),
    outcome: outcome(duel.phase, mine, theirs),
  };
}

export async function visitorView(ctx: QueryCtx, duel: Doc<"duels">): Promise<VisitorView> {
  const host = await ctx.db.get("players", duel.hostId);
  return {
    role: "visitor",
    phase: duel.phase,
    quizId: duel.quizId,
    difficulty: duel.difficulty,
    hostName: host?.name ?? "",
    joinable: duel.phase === "lobby" && duel.guestId === null,
  };
}

export async function duelView(
  ctx: QueryCtx,
  duel: Doc<"duels">,
  me: Doc<"players">,
): Promise<MemberView | VisitorView> {
  const { _id: myId } = me;
  return isMember(duel, myId) ? await memberView(ctx, duel, me) : await visitorView(ctx, duel);
}
