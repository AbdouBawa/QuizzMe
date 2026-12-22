// A stand-in for @/convex/party-client: the test sets the server state and sees every call.
// Use: vi.mock("@/convex/party-client", () => import("./fake-party-client"));
import { act } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";
import type { PartyBoard, PartyMe, PartyPlayer, PartyQuery } from "@/convex/party-client";
import { NOW } from "./fake-duel-client";

interface State {
  readonly query: PartyQuery;
  readonly board: PartyBoard | null;
}

const LOADING: State = { query: { status: "loading" }, board: null };
let state = LOADING;
const listeners = new Set<() => void>();

export const partyActions = {
  create: vi.fn(),
  join: vi.fn(),
  leave: vi.fn(),
  remove: vi.fn(),
  configure: vi.fn(),
  start: vi.fn(),
  again: vi.fn(),
  submitAnswer: vi.fn(),
  requestHint: vi.fn(),
  wake: vi.fn(),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const usePartyMe = () => useSyncExternalStore(subscribe, () => state.query);
export const usePartyBoard = () => useSyncExternalStore(subscribe, () => state.board);
export const usePartyActions = () => partyActions;

function update(next: State): void {
  act(() => {
    state = next;
    for (const listener of listeners) listener();
  });
}

/** What the live query of this player returns from now on. */
export function setPartyQuery(query: PartyQuery): void {
  update({ query, board: null });
}

export function showParty(board: PartyBoard, me: PartyMe = ME): void {
  update({ query: { status: "ready", party: me }, board });
}

/** Call after `resetClient`, which sets the clock. */
export function resetParty(): void {
  update(LOADING);
  for (const action of Object.values(partyActions)) action.mockReset().mockResolvedValue(null);
}

export function player(seat: number, name: string, rest: Partial<PartyPlayer> = {}): PartyPlayer {
  return {
    seat,
    name,
    score: 0,
    hintBonus: 0,
    place: 1,
    lastPoints: 0,
    status: "here",
    played: false,
    ...rest,
  };
}

/** The player of this browser has seat 0 and is the host. */
export const ME: PartyMe = {
  role: "member",
  seat: 0,
  key: "key",
  firstRound: 0,
  round: null,
  hintsLeft: 2,
  earnsBonus: true,
  results: null,
};

export const PARTY_LOBBY: PartyBoard = {
  phase: "lobby",
  game: 0,
  quizId: "flags",
  difficulty: "easy",
  roundCount: 10,
  hostSeat: 0,
  players: [player(0, "Ada"), player(1, "Ben"), player(2, "Cem")],
  round: null,
  nextStartsAt: null,
  takeOverAt: null,
};

type Round = NonNullable<PartyBoard["round"]>;
export const PARTY_OPEN: Round = {
  index: 0,
  status: "open",
  startsAt: NOW,
  deadline: NOW + 15_000,
  question: {
    index: 0,
    level: "easy",
    mode: { kind: "choice", optionCount: 4 },
    prompt: { kind: "flag-asset", asset: "LUzgGyabPCNZ" },
    options: ["DE", "FR", "IT", "ES"],
  },
  solutionItemId: null,
  answered: 0,
  expected: 3,
};

export const PARTY_PLAYING: PartyBoard = {
  ...PARTY_LOBBY,
  phase: "round-open",
  round: PARTY_OPEN,
};

export const PARTY_FINISHED: PartyBoard = {
  ...PARTY_LOBBY,
  phase: "finished",
  players: [
    player(2, "Cem", { score: 900, place: 1, played: true }),
    player(0, "Ada", { score: 700, hintBonus: 200, place: 1, played: true }),
    player(1, "Ben", { score: 100, place: 3, played: true, status: "left" }),
  ],
  round: { ...PARTY_OPEN, index: 9, status: "closed", solutionItemId: "FR", answered: 3 },
  takeOverAt: NOW + 30_000,
};
