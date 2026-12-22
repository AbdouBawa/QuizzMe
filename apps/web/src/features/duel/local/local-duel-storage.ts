// Keeps a running local duel across a page reload (sessionStorage, same tab only).
// Only what cannot be rebuilt is stored: the seed rebuilds questions and bot plans, the rest is
// progress with absolute timestamps, so the remaining time continues instead of restarting.
import {
  DUEL_CONFIG,
  DUEL_DIFFICULTIES,
  LEVELS,
  type Answer,
  type DuelDifficulty,
  type Hint,
  type Level,
  type Question,
} from "@quizzme/quiz-core";
import { getQuizEntry, isQuizId } from "@/features/duel/registry";
import type { DuelSettings, PlayerAnswer, RoundResult } from "@/features/duel/types";
import {
  catchUp,
  initLocalDuel,
  type LocalDuelPhase,
  type LocalDuelState,
} from "./local-duel-reducer";
import { recheck } from "./recheck-progress";

/** The small part of the Storage API used here, so tests can pass a fake. */
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEY = "quizzme.local-duel.v2";

/** Identifies a game: same settings and seed rebuild the same questions and bot. */
export interface GameId {
  readonly settings: DuelSettings;
  readonly seed: number;
  readonly startedAt: number;
}

/** The parts of the state that change while playing. */
export interface Progress {
  readonly phase: LocalDuelPhase;
  readonly round: number;
  readonly roundStartedAt: number;
  readonly revealStartedAt: number;
  readonly me: PlayerAnswer | null;
  readonly opponent: PlayerAnswer | null;
  readonly hint: Hint | null;
  readonly results: readonly RoundResult[];
}

export interface SavedGame {
  readonly game: GameId;
  readonly progress: Progress;
}

/** The browser's sessionStorage, or null where it is missing or blocked. */
export function browserStorage(): StoragePort | null {
  try {
    return globalThis.sessionStorage;
  } catch {
    return null;
  }
}

export function saveGame(storage: StoragePort | null, game: GameId, from: Progress): void {
  if (!storage) return;
  const { phase, round, roundStartedAt, revealStartedAt, me, opponent, hint, results } = from;
  // Picked field by field: a whole duel state also fits `Progress` but must not be stored.
  const times = { phase, round, roundStartedAt, revealStartedAt };
  const progress = { ...times, me, opponent, hint, results };
  const saved: SavedGame = { game, progress };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, ...saved }));
  } catch {
    // Storage full or blocked: the game just cannot survive a reload.
  }
}

export function clearGame(storage: StoragePort | null): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isIndex = (value: unknown, below: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value < below;

function isAnswer(value: unknown): value is Answer {
  if (!isRecord(value)) return false;
  if (value.kind === "choice") return typeof value.itemId === "string";
  return value.kind === "text" && typeof value.text === "string";
}

function isPlayerAnswer(value: unknown): value is PlayerAnswer {
  return (
    isRecord(value) &&
    isAnswer(value.answer) &&
    typeof value.correct === "boolean" &&
    isNumber(value.elapsedMs) &&
    isNumber(value.points)
  );
}

const isOptionalAnswer = (value: unknown): value is PlayerAnswer | null =>
  value === null || isPlayerAnswer(value);

function isHint(value: unknown): value is Hint {
  if (!isRecord(value)) return false;
  if (value.kind === "letter") return typeof value.letter === "string";
  return (
    value.kind === "remove" &&
    Array.isArray(value.removed) &&
    value.removed.every((id) => typeof id === "string")
  );
}

const isHintFlags = (value: unknown): value is RoundResult["hints"] =>
  isRecord(value) && typeof value.me === "boolean" && typeof value.opponent === "boolean";

/** A stored hint must belong to the question of its round and never remove the solution. */
function hintFits(hint: Hint, question: Question): boolean {
  if (hint.kind === "letter") return question.mode.kind === "type";
  const options = question.options ?? [];
  return hint.removed.every((id) => id !== question.itemId && options.includes(id));
}

function isLevel(value: unknown): value is Level {
  return LEVELS.some((level) => level === value);
}

function isDifficulty(value: unknown): value is DuelDifficulty {
  return DUEL_DIFFICULTIES.some((difficulty) => difficulty === value);
}

function isResult(value: unknown): value is RoundResult {
  return (
    isRecord(value) &&
    isIndex(value.index, DUEL_CONFIG.roundCount) &&
    typeof value.itemId === "string" &&
    isLevel(value.level) &&
    isOptionalAnswer(value.me) &&
    isOptionalAnswer(value.opponent) &&
    isHintFlags(value.hints)
  );
}

function isRoundResults(value: unknown): value is RoundResult[] {
  return Array.isArray(value) && value.length <= DUEL_CONFIG.roundCount && value.every(isResult);
}

function parseGame(value: unknown): GameId | null {
  if (!isRecord(value) || !isRecord(value.settings)) return null;
  const { quizId, difficulty } = value.settings;
  if (typeof quizId !== "string" || !isQuizId(quizId) || !isDifficulty(difficulty)) return null;
  if (!isNumber(value.seed) || !isNumber(value.startedAt)) return null;
  const settings: DuelSettings = { quizId, difficulty };
  return { settings, seed: value.seed, startedAt: value.startedAt };
}

function isPhase(value: unknown): value is Progress["phase"] {
  return value === "question" || value === "reveal" || value === "finished";
}

type Turn = Pick<Progress, "me" | "opponent" | "hint">;

/** What both players did so far in the current round. */
function parseTurn({ me, opponent, hint }: Record<string, unknown>): Turn | null {
  if (!isOptionalAnswer(me) || !isOptionalAnswer(opponent)) return null;
  if (hint !== null && !isHint(hint)) return null;
  return { me, opponent, hint };
}

function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value)) return null;
  const { phase, round, roundStartedAt, revealStartedAt, results } = value;
  const turn = parseTurn(value);
  if (!isPhase(phase) || !isIndex(round, DUEL_CONFIG.roundCount)) return null;
  if (!isNumber(roundStartedAt) || !isNumber(revealStartedAt)) return null;
  if (!turn || !isRoundResults(results)) return null;
  // The number of closed rounds must fit the phase, or the data is from another format.
  // (A forfeited duel ends early, but it is never saved.)
  const closed = phase === "question" ? round : round + 1;
  if (results.length !== closed) return null;
  return { phase, round, roundStartedAt, revealStartedAt, ...turn, results };
}

/** The saved game, or null if there is none or the data is missing, old or invalid. */
export function loadGame(storage: StoragePort | null): SavedGame | null {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== 2) return null;
  const game = parseGame(data.game);
  const progress = parseProgress(data.progress);
  return game && progress ? { game, progress } : null;
}

/** A duel that is being played: its identity and the state it starts from. */
export interface RunningGame {
  readonly game: GameId;
  readonly initial: LocalDuelState;
}

export function newLocalDuel(game: GameId, locale: string): LocalDuelState {
  const { settings, seed, startedAt } = game;
  const { definition } = getQuizEntry(settings.quizId);
  return initLocalDuel({ definition, settings, locale, seed, now: startedAt });
}

/**
 * The saved game brought up to `now`: questions rebuilt from the seed plus the saved progress.
 * Null if nothing usable is saved, or if the saved rounds do not belong to the rebuilt questions
 * (the app was updated in between and the same seed now gives another duel).
 */
export function resumeGame(
  storage: StoragePort | null,
  locale: string,
  now: number,
): RunningGame | null {
  const saved = loadGame(storage);
  if (!saved) return null;
  const { game, progress } = saved;
  const fresh = newLocalDuel(game, locale);
  const sameQuestions = progress.results.every((result, index) => {
    const question = fresh.questions[index];
    return result.index === index && result.itemId === question?.itemId;
  });
  if (!sameQuestions) return null;
  const current = fresh.questions[progress.round];
  if (progress.hint && !(current && hintFits(progress.hint, current))) return null;
  const checked = recheck(fresh, progress, now);
  return checked && { game, initial: catchUp(checked, now) };
}
