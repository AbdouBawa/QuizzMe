import {
  DUEL_CONFIG,
  DUEL_PRESETS,
  HINTS_PER_DUEL,
  createHint,
  createSeededRng,
  evaluateHintRequest,
  hintsLeft,
  scoreAnswer,
  type Answer,
  type Hint,
  type Question,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import {
  type DuelSettings,
  type PlayerAnswer,
  type RoundResult,
  type Scores,
} from "@/features/duel/types";
import { BOT_PROFILES, planBot, type BotPlan } from "./bot";

export type LocalDuelPhase = "question" | "reveal" | "finished";

export interface LocalDuelState {
  readonly definition: QuizDefinition;
  readonly locale: string;
  readonly limitMs: number;
  readonly questions: readonly Question[];
  readonly botPlans: readonly BotPlan[];
  /** Per round: whether the bot takes a hint. */
  readonly botHints: readonly boolean[];
  readonly seed: number;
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
  /** The own hint of the current round. */
  readonly hint: Hint | null;
  readonly results: readonly RoundResult[];
  /** The player gave up: the duel is over and counts as lost, whatever the score. */
  readonly forfeited: boolean;
}

export type LocalDuelAction =
  | { readonly type: "answer"; readonly answer: Answer; readonly now: number }
  | { readonly type: "hint"; readonly now: number }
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
  // Drawn after all answer plans, so hints never change the questions or answers of a seed.
  const { hintChance } = BOT_PROFILES[settings.difficulty];
  let botHintsLeft = HINTS_PER_DUEL;
  const botHints = questions.map(() => rng.next() < hintChance && botHintsLeft-- > 0);
  return {
    definition,
    locale,
    seed,
    botHints,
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
    hint: null,
    results: [],
    forfeited: false,
  };
}

export function botAnswer(plan: BotPlan, limitMs: number): PlayerAnswer {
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
    hints: { me: state.hint !== null, opponent: state.botHints[state.round] ?? false },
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
  return advance({ ...state, me: judge(state, question, given, elapsedMs) }, now);
}

/** Checks and scores an answer of the player. */
export function judge(
  { definition, locale, limitMs }: LocalDuelState,
  question: Question,
  given: Answer,
  elapsedMs: number,
): PlayerAnswer {
  const correct = definition.check(question, given, locale);
  return {
    answer: given,
    correct,
    elapsedMs,
    points: scoreAnswer({ correct, elapsedMs, limitMs }),
  };
}

/** Hints the player may still take in this duel. */
export function myHintsLeft({ phase, hint, results }: LocalDuelState): number {
  const closed = results.filter((result) => result.hints.me).length;
  return hintsLeft(closed + (phase === "question" && hint !== null ? 1 : 0));
}

function takeHint(state: LocalDuelState, now: number): LocalDuelState {
  const question = state.questions[state.round];
  if (state.phase !== "question" || state.hint !== null || !question) return state;
  if (myHintsLeft(state) === 0) return state;
  const { roundStartedAt: startsAt, limitMs } = state;
  if (now - startsAt >= limitMs) return advance(state, now);
  const round = { status: "open", startsAt, deadline: startsAt + limitMs } as const;
  if (!evaluateHintRequest({ round, alreadyAnswered: state.me !== null, now }).ok) return state;
  const name = state.definition.itemName(question.itemId, state.locale);
  return { ...state, now, hint: createHint(question, name, state.seed) };
}

/** Whether the bot's hint is visible: halfway to its answer, and once the round is over. */
export function botHintShown(state: LocalDuelState): boolean {
  const plan = state.botPlans[state.round];
  if (!plan || !state.botHints[state.round]) return false;
  return state.phase !== "question" || state.now - state.roundStartedAt >= plan.elapsedMs / 2;
}

function nextRound(state: LocalDuelState, now: number): LocalDuelState {
  if (state.phase !== "reveal") return state;
  const round = state.round + 1;
  if (round >= state.questions.length) return { ...state, phase: "finished", now };
  const cleared = { me: null, opponent: null, hint: null };
  return { ...state, ...cleared, phase: "question", round, roundStartedAt: now, now };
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
    case "hint":
      return takeHint(state, action.now);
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
