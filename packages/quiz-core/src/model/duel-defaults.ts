/**
 * Fixed duel format: every duel has the same length and round time, so players with the same
 * quiz and difficulty can always be matched. Used by the web app and the backend.
 */
export const DUEL_DEFAULTS = {
  questionCount: 10,
  roundSeconds: 15,
  /** Pause after a round closed before the next question starts. */
  revealSeconds: 3,
} as const;
