import {
  DUEL_CONFIG,
  DUEL_PRESETS,
  createSeededRng,
  scoreAnswer,
  type Answer,
  type Question,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import {
  type DuelSettings,
  type PlayerAnswer,
  type RoundResult,
  type Scores,
} from "@/features/duel/types";
import { planBot, type BotPlan } from "./bot";

export type LocalDuelPhase = "question" | "reveal" | "finished";

export interface LocalDuelState {
  readonly definition: QuizDefinition;
  readonly locale: string;
  readonly limitMs: number;
  readonly questions: readonly Question[];
  readonly botPlans: readonly BotPlan[];
  readonly phase: LocalDuelPhase;
  /** Index of the current round. */
  readonly round: number;
  readonly roundStartedAt: number;
  /** When the round closed and the reveal began (absolute time; 0 before the first reveal). */
  readonly revealStartedAt: number;
  /** Last known time (from ticks and actions). */
  readonly now: number;
  readonly me: PlayerAnswer | null;
  readonly opponent: PlayerAnswer | null;
  readonly results: readonly RoundResult[];
  /** The player gave up: the duel is over and counts as lost, whatever the score. */
  readonly forfeited: boolean;
}

export type LocalDuelAction =
  | { readonly type: "answer"; readonly answer: Answer; readonly now: number }
  | { readonly type: "tick"; readonly now: number }
  | { readonly type: "next"; readonly now: number }
  | { readonly type: "forfeit"; readonly now: number };

export interface LocalDuelInit {
  readonly definition: QuizDefinition;
  readonly settings: DuelSettings;
  readonly locale: string;
  readonly seed: number;
  readonly now: number;
}

/** Builds the questions and the bot's plan for a new local duel (same seed, same duel). */
export function initLocalDuel({
  definition,
  settings,
  locale,
  seed,
  now,
}: LocalDuelInit): LocalDuelState {
  const rng = createSeededRng(seed);
  const limitMs = DUEL_CONFIG.roundMs;
  const { mix, answerModes } = DUEL_PRESETS[settings.difficulty];
  const config = { count: DUEL_CONFIG.roundCount, mix, answerModes };
  const questions = definition.buildQuestions(config, rng);
  const itemIds = definition.items.map((item) => item.id);
  const botPlans = questions.map((question) =>
    planBot(rng, question, itemIds, limitMs, settings.difficulty),
  );
  return {
    definition,
    locale,
    limitMs,
    questions,
    botPlans,
    phase: "question",
    round: 0,
    roundStartedAt: now,
    revealStartedAt: 0,
    now,
    me: null,
    opponent: null,
    results: [],
    forfeited: false,
  };
}

function botAnswer(plan: BotPlan, limitMs: number): PlayerAnswer {
  return {
    answer: { kind: "choice", itemId: plan.itemId },
    correct: plan.correct,
    elapsedMs: plan.elapsedMs,
    points: scoreAnswer({ correct: plan.correct, elapsedMs: plan.elapsedMs, limitMs }),
  };
}

/** Lets the bot answer when its time has come, and closes the round when both answered or time is up. */
function advance(state: LocalDuelState, now: number): LocalDuelState {
  if (state.phase !== "question") return { ...state, now };
  const elapsed = now - state.roundStartedAt;
  const plan = state.botPlans[state.round];
  const opponent =
    state.opponent ?? (plan && elapsed >= plan.elapsedMs ? botAnswer(plan, state.limitMs) : null);
  const next = { ...state, now, opponent };
  if (next.me !== null && opponent !== null) {
    // Closed by the later of the two answers, not by the tick that noticed it.
    return closeRound(next, state.roundStartedAt + Math.max(next.me.elapsedMs, opponent.elapsedMs));
  }
  return elapsed >= state.limitMs ? closeRound(next, state.roundStartedAt + state.limitMs) : next;
}

function closeRound(state: LocalDuelState, closedAt: number): LocalDuelState {
  const question = state.questions[state.round];
  if (!question) return { ...state, phase: "finished" };
  const result: RoundResult = {
    index: question.index,
    itemId: question.itemId,
    level: question.level,
    me: state.me,
    opponent: state.opponent,
  };
  return {
    ...state,
    phase: "reveal",
    revealStartedAt: closedAt,
    results: [...state.results, result],
  };
}

function answer(state: LocalDuelState, given: Answer, now: number): LocalDuelState {
  const question = state.questions[state.round];
  if (state.phase !== "question" || state.me !== null || !question) return state;
  const elapsedMs = Math.max(0, now - state.roundStartedAt);
  // Too late: the round closes on this tick without the answer.
  if (elapsedMs >= state.limitMs) return advance(state, now);
  const correct = state.definition.check(question, given, state.locale);
  const points = scoreAnswer({ correct, elapsedMs, limitMs: state.limitMs });
  return advance({ ...state, me: { answer: given, correct, elapsedMs, points } }, now);
}

function nextRound(state: LocalDuelState, now: number): LocalDuelState {
  if (state.phase !== "reveal") return state;
  const round = state.round + 1;
  if (round >= state.questions.length) return { ...state, phase: "finished", now };
  return { ...state, phase: "question", round, roundStartedAt: now, now, me: null, opponent: null };
}

function forfeit(state: LocalDuelState, now: number): LocalDuelState {
  if (state.phase === "finished") return state;
  return { ...state, phase: "finished", forfeited: true, now };
}

/**
 * Brings a (restored) state up to `now` the way the timers would have: the bot answers, rounds
 * close at their deadline, a finished reveal starts the next round at its absolute start time.
 */
export function catchUp(state: LocalDuelState, now: number): LocalDuelState {
  let current = state;
  for (;;) {
    if (current.phase === "question") {
      const advanced = advance(current, now);
      if (advanced.phase === "question") return advanced;
      current = advanced;
    } else if (current.phase === "reveal") {
      const endsAt = current.revealStartedAt + DUEL_CONFIG.revealMs;
      if (now < endsAt) return { ...current, now };
      current = nextRound(current, endsAt);
    } else {
      return { ...current, now };
    }
  }
}

/** Pure state machine of a local duel against the bot. Time always comes in with the action. */
export function localDuelReducer(state: LocalDuelState, action: LocalDuelAction): LocalDuelState {
  switch (action.type) {
    case "answer":
      return answer(state, action.answer, action.now);
    case "tick":
      return advance(state, action.now);
    case "next":
      return nextRound(state, action.now);
    case "forfeit":
      return forfeit(state, action.now);
  }
}

/** Total points of both players over all closed rounds. */
export function totalScores(results: readonly RoundResult[]): Scores {
  return results.reduce(
    (sum, result) => ({
      me: sum.me + (result.me?.points ?? 0),
      opponent: sum.opponent + (result.opponent?.points ?? 0),
    }),
    { me: 0, opponent: 0 },
  );
}
