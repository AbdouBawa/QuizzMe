import {
  createSeededRng,
  scoreAnswer,
  type Answer,
  type Question,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import {
  DIFFICULTY_PRESETS,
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
  /** Last known time (from ticks and actions). */
  readonly now: number;
  readonly me: PlayerAnswer | null;
  readonly opponent: PlayerAnswer | null;
  readonly results: readonly RoundResult[];
}

export type LocalDuelAction =
  | { readonly type: "answer"; readonly answer: Answer; readonly now: number }
  | { readonly type: "tick"; readonly now: number }
  | { readonly type: "next"; readonly now: number };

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
  const limitMs = settings.roundSeconds * 1000;
  const { mix, answerModes } = DIFFICULTY_PRESETS[settings.difficulty];
  const config = { count: settings.count, mix, answerModes };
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
    now,
    me: null,
    opponent: null,
    results: [],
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
  const done = (next.me !== null && opponent !== null) || elapsed >= state.limitMs;
  return done ? closeRound(next) : next;
}

function closeRound(state: LocalDuelState): LocalDuelState {
  const question = state.questions[state.round];
  if (!question) return { ...state, phase: "finished" };
  const result: RoundResult = {
    index: question.index,
    itemId: question.itemId,
    level: question.level,
    me: state.me,
    opponent: state.opponent,
  };
  return { ...state, phase: "reveal", results: [...state.results, result] };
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

/** Pure state machine of a local duel against the bot. Time always comes in with the action. */
export function localDuelReducer(state: LocalDuelState, action: LocalDuelAction): LocalDuelState {
  switch (action.type) {
    case "answer":
      return answer(state, action.answer, action.now);
    case "tick":
      return advance(state, action.now);
    case "next":
      return nextRound(state, action.now);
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
