// Duel state machine as pure functions: phases, round timing, answer admission, totals.
// The server (Convex) stores the state and supplies the time; this file only decides.

/** Timing and length of a duel. All durations in milliseconds. */
export interface DuelConfig {
  readonly roundCount: number;
  /** Time to answer one question. */
  readonly roundMs: number;
  /** Pause between both players being ready and the first question. */
  readonly countdownMs: number;
  /** Pause after a round closes, while the solution is shown. */
  readonly revealMs: number;
}

export const DEFAULT_DUEL_CONFIG: DuelConfig = {
  roundCount: 10,
  roundMs: 15_000,
  countdownMs: 3_000,
  revealMs: 3_000,
};

/** Allowed question counts per duel (the setup UI uses the default only). */
export const ROUND_COUNT_OPTIONS: readonly number[] = [5, 10, 15];
/** Allowed answer times per question in milliseconds. */
export const ROUND_MS_OPTIONS: readonly number[] = [10_000, 15_000, 20_000];

/**
 * Duel config from optional choices. Missing values use DEFAULT_DUEL_CONFIG; values outside
 * the allowlists throw a RangeError, so a later quick-match only has to match quiz and difficulty.
 */
export function duelConfig(choice: { roundCount?: number; roundMs?: number }): DuelConfig {
  const roundCount = choice.roundCount ?? DEFAULT_DUEL_CONFIG.roundCount;
  const roundMs = choice.roundMs ?? DEFAULT_DUEL_CONFIG.roundMs;
  if (!ROUND_COUNT_OPTIONS.includes(roundCount)) throw new RangeError("roundCount not allowed");
  if (!ROUND_MS_OPTIONS.includes(roundMs)) throw new RangeError("roundMs not allowed");
  return { ...DEFAULT_DUEL_CONFIG, roundCount, roundMs };
}

/**
 * lobby: waiting for the second player; countdown: first round scheduled;
 * round-open: a question is running; round-closed: solution shown, next round scheduled;
 * finished: all rounds closed.
 */
export type DuelPhase = "lobby" | "countdown" | "round-open" | "round-closed" | "finished";

/** Status of one round: scheduled, running, or over (solution may be shown). */
export type RoundStatus = "pending" | "open" | "closed";

export interface RoundTiming {
  readonly startsAt: number;
  readonly deadline: number;
}

/** Start and deadline of the next round: the first after the countdown, later ones after the reveal. */
export function scheduleRound(
  config: DuelConfig,
  now: number,
  kind: "first" | "next",
): RoundTiming {
  const startsAt = now + (kind === "first" ? config.countdownMs : config.revealMs);
  return { startsAt, deadline: startsAt + config.roundMs };
}

export interface SubmissionInput {
  readonly round: { readonly status: RoundStatus } & RoundTiming;
  readonly alreadyAnswered: boolean;
  /** Server time of the submission. */
  readonly now: number;
}

export type SubmissionRejection = "not-open" | "late" | "duplicate";

export type SubmissionResult =
  | { readonly ok: true; readonly elapsedMs: number }
  | { readonly ok: false; readonly reason: SubmissionRejection };

/**
 * Decides whether an answer counts. Time is checked independently of the stored status,
 * because the scheduler that closes the round may run a little after the deadline.
 */
export function evaluateSubmission({
  round,
  alreadyAnswered,
  now,
}: SubmissionInput): SubmissionResult {
  if (alreadyAnswered) return { ok: false, reason: "duplicate" };
  if (round.status === "closed" || now > round.deadline) return { ok: false, reason: "late" };
  if (round.status !== "open" || now < round.startsAt) return { ok: false, reason: "not-open" };
  return { ok: true, elapsedMs: now - round.startsAt };
}

/** A round closes before its deadline as soon as every player has answered. */
export function shouldCloseEarly(answerCount: number, playerCount = 2): boolean {
  return answerCount >= playerCount;
}

export type AfterClose =
  { readonly kind: "next"; readonly index: number } | { readonly kind: "finish" };

/** What follows the round with `index`: the next round, or the end of the duel. */
export function afterClose(index: number, config: DuelConfig): AfterClose {
  const next = index + 1;
  return next < config.roundCount ? { kind: "next", index: next } : { kind: "finish" };
}

export interface ScoredAnswer {
  readonly playerId: string;
  readonly points: number;
  /** Only answers of closed rounds count, so an open round never reveals a result. */
  readonly roundClosed: boolean;
}

/** Points per player, from closed rounds only. Players without answers are missing (= 0). */
export function totals(answers: readonly ScoredAnswer[]): Readonly<Record<string, number>> {
  const result: Record<string, number> = {};
  for (const answer of answers) {
    if (!answer.roundClosed) continue;
    result[answer.playerId] = (result[answer.playerId] ?? 0) + answer.points;
  }
  return result;
}

/** The player with more points, or "draw". */
export function winner(
  a: { readonly playerId: string; readonly score: number },
  b: { readonly playerId: string; readonly score: number },
): string {
  if (a.score === b.score) return "draw";
  return a.score > b.score ? a.playerId : b.playerId;
}
