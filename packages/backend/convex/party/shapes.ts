// What clients get to see of a party (types only, built in view.ts).
import type {
  Answer,
  DuelDifficulty,
  DuelPhase,
  Hint,
  Level,
  PublicQuestion,
  RoundStatus,
} from "@quizzme/quiz-core";
import type { WirePrompt } from "../registry";
import type { QuizId } from "../validators";

export interface PartyBoardPlayer {
  readonly seat: number;
  readonly name: string;
  /** Points of the closed rounds, without `hintBonus`. */
  readonly score: number;
  /** Extra points for saved hints; 0 until the end. */
  readonly hintBonus: number;
  /** Equal points share a place. */
  readonly place: number;
  /** Points of the last closed round. */
  readonly lastPoints: number;
  readonly status: "here" | "away" | "left";
  /** Took part in at least one closed round of this game. */
  readonly played: boolean;
}

export interface PartyBoardRound {
  readonly index: number;
  readonly status: RoundStatus;
  readonly startsAt: number;
  readonly deadline: number;
  /** Null while the round is pending. */
  readonly question: PublicQuestion<WirePrompt> | null;
  /** Only for closed rounds. */
  readonly solutionItemId: string | null;
  /** How many have answered, and how many the round waits for. Never who or what. */
  readonly answered: number;
  readonly expected: number;
}

export interface PartyBoard {
  readonly phase: DuelPhase;
  readonly game: number;
  readonly quizId: QuizId;
  readonly difficulty: DuelDifficulty;
  readonly roundCount: number;
  readonly hostSeat: number;
  /** Best first. */
  readonly players: readonly PartyBoardPlayer[];
  readonly round: PartyBoardRound | null;
  /** Start of the next round while the solution of the current one is shown. */
  readonly nextStartsAt: number | null;
  /** After the game: from then on everybody may play again, not only the host. */
  readonly takeOverAt: number | null;
}

/** A closed round as the learning mode needs it. */
export interface PartyResult {
  readonly index: number;
  readonly itemId: string;
  readonly level: Level;
  readonly me: { readonly answer: Answer; readonly correct: boolean } | null;
  readonly hints: { readonly me: boolean };
  readonly cutOff: boolean;
}

export interface PartyMe {
  readonly role: "member";
  readonly seat: number;
  /** Opens `board`. */
  readonly key: string;
  /** First round this player takes part in. */
  readonly firstRound: number;
  readonly round: {
    readonly index: number;
    readonly answer: Answer | null;
    readonly hint: Hint | null;
    /** Only for closed rounds. */
    readonly result: { readonly correct: boolean; readonly points: number } | null;
  } | null;
  readonly hintsLeft: number;
  /** Saved hints bring points only to players who were there from the first round on. */
  readonly earnsBonus: boolean;
  /** The rounds this player took part in, only after the game. */
  readonly results: readonly PartyResult[] | null;
}

export interface PartyVisitor {
  readonly role: "visitor";
  readonly phase: DuelPhase;
  readonly quizId: QuizId;
  readonly difficulty: DuelDifficulty;
  readonly hostName: string;
  readonly playerCount: number;
  readonly canJoin: "yes" | "full" | "removed";
}
