// Rules of a party ("Lobby" in the app): one game for up to eight players. Pure functions; the
// rounds themselves follow the same timing and scoring as a duel.

/** Most players in a party at the same time. */
export const MAX_PARTY_PLAYERS = 8;

/** The host plus at least one more. */
export const MIN_PARTY_PLAYERS = 2;

/** After this many missed questions in a row nobody waits for a player any more. */
export const AWAY_AFTER = 2;

export interface PartyPlayer {
  /** False once the player has left. */
  readonly present: boolean;
  /** The first round this player takes part in; later than 0 for latecomers. */
  readonly firstRound: number;
  /** Missed questions in a row. */
  readonly missed: number;
}

export const isAway = ({ missed }: Pick<PartyPlayer, "missed">): boolean => missed >= AWAY_AFTER;

/** Whether the player may answer in the round. */
export const takesPart = ({ present, firstRound }: PartyPlayer, round: number): boolean =>
  present && firstRound <= round;

/**
 * The players a round waits for: everybody who takes part and is not away. If all of them are
 * away it waits for all, or the first one to come back would cut off the others.
 */
export function expectedPlayers<P extends PartyPlayer>(players: readonly P[], round: number): P[] {
  const taking = players.filter((player) => takesPart(player, round));
  const active = taking.filter((player) => !isAway(player));
  return active.length > 0 ? active : taking;
}

/** The place of every score, in the given order. Equal scores share a place: 1, 1, 3. */
export function placements(scores: readonly number[]): number[] {
  return scores.map((score) => 1 + scores.filter((other) => other > score).length);
}
