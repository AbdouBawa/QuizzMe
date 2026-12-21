// Keeps a running local duel across a page reload (sessionStorage, same tab only).
// Only what cannot be rebuilt is stored: the seed rebuilds questions and bot plans, the rest is
// progress with absolute timestamps, so the remaining time continues instead of restarting.
import {
  DUEL_CONFIG,
  DUEL_DIFFICULTIES,
  LEVELS,
  type Answer,
  type DuelDifficulty,
  type Level,
  type QuizDefinition,
} from "@quizzme/quiz-core";
import { isQuizId } from "@/features/duel/registry";
import type { DuelSettings, PlayerAnswer, RoundResult } from "@/features/duel/types";
import {
  catchUp,
  initLocalDuel,
  type LocalDuelPhase,
  type LocalDuelState,
} from "./local-duel-reducer";

/** The small part of the Storage API used here, so tests can pass a fake. */
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEY = "quizzme.local-duel.v1";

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

export function progressOf(state: LocalDuelState): Progress {
  const { phase, round, roundStartedAt, revealStartedAt, me, opponent, results } = state;
  return { phase, round, roundStartedAt, revealStartedAt, me, opponent, results };
}

export function saveGame(storage: StoragePort | null, game: GameId, state: LocalDuelState): void {
  if (!storage) return;
  const saved: SavedGame = { game, progress: progressOf(state) };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...saved }));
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
    isOptionalAnswer(value.opponent)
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

function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value)) return null;
  const { phase, round, roundStartedAt, revealStartedAt, me, opponent, results } = value;
  if (!isPhase(phase) || !isIndex(round, DUEL_CONFIG.roundCount)) return null;
  if (!isNumber(roundStartedAt) || !isNumber(revealStartedAt)) return null;
  if (!isOptionalAnswer(me) || !isOptionalAnswer(opponent) || !isRoundResults(results)) return null;
  // The number of closed rounds must fit the phase, or the data is from another format.
  const closed = phase === "question" ? round : round + 1;
  if (phase !== "finished" && results.length !== closed) return null;
  return { phase, round, roundStartedAt, revealStartedAt, me, opponent, results };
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
  if (!isRecord(data) || data.version !== 1) return null;
  const game = parseGame(data.game);
  const progress = parseProgress(data.progress);
  return game && progress ? { game, progress } : null;
}

export interface RestoreInput {
  readonly saved: SavedGame;
  readonly definition: QuizDefinition;
  readonly locale: string;
  /** The current time; the game is brought up to it. */
  readonly now: number;
}

/** Rebuilds the questions from the seed, applies the saved progress and catches up to `now`. */
export function restoreLocalDuel({ saved, definition, locale, now }: RestoreInput): LocalDuelState {
  const { game, progress } = saved;
  const fresh = initLocalDuel({
    definition,
    settings: game.settings,
    locale,
    seed: game.seed,
    now: game.startedAt,
  });
  return catchUp({ ...fresh, ...progress, forfeited: false }, now);
}
