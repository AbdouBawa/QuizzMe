// A stand-in for @/convex/duel-client: the test sets the server state and sees every call.
// Use: vi.mock("@/convex/duel-client", () => import("./fake-duel-client"));
import { act, fireEvent, screen } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";
import type { DuelQuery, MemberState } from "@/convex/duel-client";
import { TOKEN_KEY } from "@/features/duel/online/guest-storage";

export const CODE = "ABC234";
export const TOKEN = "t".repeat(43);
export const NOW = 5_000_000;

let query: DuelQuery = { status: "loading" };
let connected = true;
const listeners = new Set<() => void>();

export const actions = {
  ensurePlayer: vi.fn(),
  serverNow: vi.fn(),
  create: vi.fn(),
  join: vi.fn(),
  start: vi.fn(),
  submitAnswer: vi.fn(),
  requestHint: vi.fn(),
  giveUp: vi.fn(),
  askRematch: vi.fn(),
  beginRematch: vi.fn(),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useDuelState = () => useSyncExternalStore(subscribe, () => query);
export const useDuelActions = () => actions;
export const useConnected = () => useSyncExternalStore(subscribe, () => connected);

export function setConnected(value: boolean): void {
  act(() => {
    connected = value;
    for (const listener of listeners) listener();
  });
}

/** What the live query returns from now on; mounted pages update at once. */
export function setQuery(next: DuelQuery): void {
  act(() => {
    query = next;
    for (const listener of listeners) listener();
  });
}

export function show(duel: MemberState): void {
  setQuery({ status: "ready", duel });
}

/** A browser with a known token at time NOW; every call to the server succeeds. */
export function resetClient(): void {
  vi.useFakeTimers({ now: NOW });
  localStorage.clear();
  localStorage.setItem(TOKEN_KEY, TOKEN);
  setConnected(true);
  setQuery({ status: "loading" });
  for (const action of Object.values(actions)) action.mockReset().mockResolvedValue(null);
  actions.serverNow.mockImplementation(() => Promise.resolve(Date.now()));
}

export const failure = (code: string) => Object.assign(new Error("server"), { data: code });

export function click(name: string | RegExp): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

export async function pass(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

type Round = NonNullable<MemberState["round"]>;
export const OPEN: Round = {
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
  myAnswered: false,
  opponentAnswered: false,
  myHint: null,
  myHintsLeft: 2,
  opponentHintUsed: false,
  result: null,
};
export const CLOSED: Round = {
  ...OPEN,
  status: "closed",
  result: {
    solutionItemId: "FR",
    mine: { answer: { kind: "choice", itemId: "DE" }, correct: false, points: 0 },
    theirs: { answer: { kind: "choice", itemId: "FR" }, correct: true, points: 900 },
  },
};
export const PLAYING: MemberState = {
  role: "member",
  phase: "round-open",
  quizId: "flags",
  roundCount: 10,
  difficulty: "easy",
  isHost: true,
  me: { name: "Ada", score: 0, hintBonus: 0 },
  opponent: { name: "Ben", score: 0, hintBonus: 0 },
  round: OPEN,
  outcome: null,
  myAnswer: null,
  nextStartsAt: null,
  results: null,
  forfeited: null,
  isRematch: false,
  rematch: { askedBy: null, next: null, settings: { quizId: "flags", difficulty: "easy" } },
};
export const LOBBY: MemberState = { ...PLAYING, phase: "lobby", opponent: null, round: null };
