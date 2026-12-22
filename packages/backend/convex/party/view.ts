// What clients see of a party. `board` is the same for everybody, so Convex computes it once per
// change; it takes no token and reads no clock. `me` is the small personal part. Both are built
// from explicit fields: no ids, no seed; solution and points only for closed rounds.
import {
  MAX_PARTY_PLAYERS,
  expectedPlayers,
  hintsLeft,
  isAway,
  placements,
} from "@quizzme/quiz-core";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { query, type QueryCtx } from "../_generated/server";
import { findPlayer } from "../guest";
import { duelQuestion, duelQuestions } from "../registry";
import { codeValidator, tokenValidator } from "../validators";
import {
  allMembers,
  asPlayer,
  findMember,
  findParty,
  findRound,
  gameRounds,
  isIn,
  memberHints,
  roundAnswers,
  type Member,
  type Party,
  type PartyRound,
} from "./data";
import { takeOverAt } from "./lobby";
import type {
  PartyBoard,
  PartyBoardPlayer,
  PartyBoardRound,
  PartyMe,
  PartyResult,
  PartyVisitor,
} from "./shapes";

const totalOf = (member: Member): number => member.score + member.hintBonus;

function memberState(member: Member): PartyBoardPlayer["status"] {
  if (!isIn(member)) return "left";
  return isAway(member) ? "away" : "here";
}

/** Everyone present or with points in this game, best first. */
function boardPlayers(members: readonly Member[]): PartyBoardPlayer[] {
  const shown = members
    .filter(({ status, played }) => status === "in" || (status === "left" && played))
    .toSorted((a, b) => totalOf(b) - totalOf(a) || a.seat - b.seat);
  const places = placements(shown.map(totalOf));
  return shown.map((member, position) => ({
    seat: member.seat,
    name: member.name,
    score: member.score,
    hintBonus: member.hintBonus,
    place: places[position] ?? shown.length,
    lastPoints: member.lastPoints,
    status: memberState(member),
    played: member.played,
  }));
}

async function boardRound(
  ctx: QueryCtx,
  party: Party,
  round: PartyRound,
  members: readonly Member[],
): Promise<PartyBoardRound> {
  const { _id: roundId, index, status, startsAt, deadline, itemId } = round;
  const present = members.filter(isIn);
  const answeredBy = new Set((await roundAnswers(ctx, roundId)).map(({ memberId }) => memberId));
  const answered = present.filter(({ _id: memberId }) => answeredBy.has(memberId));
  const waiting = expectedPlayers(present.map(asPlayer), index).filter(
    ({ member: { _id: memberId } }) => !answeredBy.has(memberId),
  );
  return {
    index,
    status,
    startsAt,
    deadline,
    question: status === "pending" ? null : duelQuestion(party, index).publicQuestion,
    solutionItemId: status === "closed" ? itemId : null,
    answered: answered.length,
    expected: answered.length + waiting.length,
  };
}

/** The shared live view. The key is the proof of membership, see `me`. */
export const board = query({
  args: { inviteCode: codeValidator, key: v.string() },
  handler: async (ctx, { inviteCode, key }): Promise<PartyBoard | null> => {
    const party = await findParty(ctx, inviteCode);
    if (party?.viewKey !== key) return null;
    const { _id: partyId, phase, game, quizId, difficulty, hostSeat, roundIndex } = party;
    const members = await allMembers(ctx, partyId);
    const round = await findRound(ctx, party, roundIndex);
    const next = phase === "round-closed" ? await findRound(ctx, party, roundIndex + 1) : null;
    return {
      phase,
      game,
      quizId,
      difficulty,
      roundCount: party.config.roundCount,
      hostSeat,
      players: boardPlayers(members),
      round: round === null ? null : await boardRound(ctx, party, round, members),
      nextStartsAt: next?.startsAt ?? null,
      takeOverAt: takeOverAt(party),
    };
  },
});

interface MyRows {
  readonly answers: readonly Doc<"partyAnswers">[];
  readonly hints: readonly Doc<"partyHints">[];
}

async function myRows(ctx: QueryCtx, party: Party, me: Member): Promise<MyRows> {
  const { _id: memberId } = me;
  const { game, config } = party;
  const answers = await ctx.db
    .query("partyAnswers")
    .withIndex("by_member_game", (q) => q.eq("memberId", memberId).eq("game", game))
    .take(config.roundCount);
  return { answers, hints: await memberHints(ctx, memberId, game) };
}

function myRound(round: PartyRound, { answers, hints }: MyRows): PartyMe["round"] {
  const { _id: roundId, index, status } = round;
  const mine = answers.find((row) => row.roundId === roundId);
  const result =
    status === "closed" && mine !== undefined
      ? { correct: mine.correct, points: mine.points }
      : null;
  return {
    index,
    answer: mine?.answer ?? null,
    hint: hints.find((row) => row.roundId === roundId)?.hint ?? null,
    result,
  };
}

async function myResults(
  ctx: QueryCtx,
  party: Party,
  me: Member,
  { answers, hints }: MyRows,
): Promise<PartyResult[]> {
  const questions = duelQuestions(party);
  const rounds = await gameRounds(ctx, party);
  return rounds.flatMap(({ _id: roundId, index, itemId, status, cutOff = false }) => {
    const question = questions[index];
    const mine = answers.find((row) => row.roundId === roundId);
    // Rounds before joining, or while gone, say nothing about what the player knows.
    const tookPart = mine !== undefined || index >= me.firstRound;
    if (status !== "closed" || question === undefined || !tookPart) return [];
    return [
      {
        index,
        itemId,
        level: question.publicQuestion.level,
        me: mine === undefined ? null : { answer: mine.answer, correct: mine.correct },
        hints: { me: hints.some((row) => row.roundId === roundId) },
        cutOff,
      },
    ];
  });
}

async function memberView(ctx: QueryCtx, party: Party, me: Member): Promise<PartyMe> {
  const rows = await myRows(ctx, party, me);
  const round = await findRound(ctx, party, party.roundIndex);
  return {
    role: "member",
    seat: me.seat,
    key: party.viewKey,
    firstRound: me.firstRound,
    round: round === null ? null : myRound(round, rows),
    hintsLeft: hintsLeft(rows.hints.length),
    earnsBonus: me.firstRound === 0,
    results: party.phase === "finished" ? await myResults(ctx, party, me, rows) : null,
  };
}

async function visitorView(ctx: QueryCtx, party: Party, removed: boolean): Promise<PartyVisitor> {
  const { _id: partyId, phase, quizId, difficulty, hostSeat } = party;
  const present = (await allMembers(ctx, partyId)).filter(isIn);
  const free = present.length < MAX_PARTY_PLAYERS ? "yes" : "full";
  return {
    role: "visitor",
    phase,
    quizId,
    difficulty,
    hostName: present.find(({ seat }) => seat === hostSeat)?.name ?? "",
    playerCount: present.length,
    canJoin: removed ? "removed" : free,
  };
}

/** The caller's own part; everybody else, also without a name, gets a preview for joining. */
export const me = query({
  args: { token: tokenValidator, inviteCode: codeValidator },
  handler: async (ctx, { token, inviteCode }): Promise<PartyMe | PartyVisitor | null> => {
    const player = await findPlayer(ctx, token);
    const party = await findParty(ctx, inviteCode);
    if (party === null) return null;
    if (player === null) return await visitorView(ctx, party, false);
    const { _id: partyId } = party;
    const { _id: playerId } = player;
    const member = await findMember(ctx, partyId, playerId);
    return member !== null && isIn(member)
      ? await memberView(ctx, party, member)
      : await visitorView(ctx, party, member?.status === "removed");
  },
});
