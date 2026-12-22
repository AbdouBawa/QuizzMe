// @vitest-environment jsdom
// Requirements: everybody answers the same question, sees the standings, and nobody learns the
// solution before the round is over. At the end there is a ranking and one more game.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { PartyBoard } from "@/convex/party-client";
import { CODE, NOW, TOKEN, click, failure, pass, resetClient } from "./fake-duel-client";
import {
  ME,
  PARTY_FINISHED,
  PARTY_LOBBY,
  PARTY_OPEN,
  PARTY_PLAYING,
  partyActions,
  player,
  resetParty,
  showParty,
} from "./fake-party-client";
import { openParty } from "./open-party-link";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));

vi.mock("@/convex/duel-client", () => import("./fake-duel-client"));
vi.mock("@/convex/party-client", () => import("./fake-party-client"));
vi.mock("@/convex/online-provider", () => ({
  OnlineProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => router,
}));

beforeEach(() => {
  router.replace.mockReset();
  router.push.mockReset();
  resetClient();
  resetParty();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const TARGET = { token: TOKEN, inviteCode: CODE };
const FR = { kind: "choice", itemId: "FR" } as const;
const GUEST = { ...ME, seat: 1 };
const closed = (index: number): PartyBoard => ({
  ...PARTY_PLAYING,
  phase: "round-closed",
  round: { ...PARTY_OPEN, index, status: "closed", solutionItemId: "FR", answered: 3 },
});
const standings = () =>
  within(screen.getByRole("list", { name: "Rangliste" })).getAllByRole("listitem");
const looks = () =>
  [...document.querySelectorAll("[data-look]")].map((option) => option.getAttribute("data-look"));

describe("a question", () => {
  test("the answer goes to this game and round, and nothing says whether it is right", async () => {
    showParty(PARTY_PLAYING);
    await openParty();
    click(/Frankreich/);
    await pass(0);
    expect(partyActions.submitAnswer).toHaveBeenCalledWith({
      ...TARGET,
      game: 0,
      roundIndex: 0,
      answer: FR,
    });
    expect(screen.getByText("0 von 3 haben geantwortet")).toBeTruthy();
    expect(looks()).not.toContain("correct");
    expect(looks()).not.toContain("wrong");
    click(/Italien/);
    expect(partyActions.submitAnswer).toHaveBeenCalledTimes(1);
  });

  test("a refused answer opens the question again and says why", async () => {
    partyActions.submitAnswer.mockRejectedValue(failure("late"));
    showParty(PARTY_PLAYING);
    await openParty();
    click(/Frankreich/);
    await pass(0);
    expect(screen.getByRole("alert").textContent).toContain("Zu spät");
    expect(looks()).toContain("idle");
  });

  test("the solution comes with the own place and the points of the round", async () => {
    showParty(PARTY_PLAYING);
    await openParty();
    const result = { correct: true, points: 850 };
    showParty(
      {
        ...closed(0),
        players: [
          player(2, "Cem", { score: 900, place: 1, lastPoints: 900 }),
          player(0, "Ada", { score: 850, place: 2, lastPoints: 850 }),
          player(1, "Ben", { place: 3 }),
        ],
      },
      { ...ME, round: { index: 0, answer: FR, hint: null, result } },
    );
    expect(screen.getByText("Platz 2 von 3")).toBeTruthy();
    expect(standings().map(({ textContent }) => textContent)).toEqual([
      expect.stringContaining("1. Cem900"),
      expect.stringContaining("2. Du850"),
      expect.stringContaining("3. Ben0"),
    ]);
  });

  test("the joker is asked for this game; no bonus is promised to latecomers", async () => {
    showParty(PARTY_PLAYING);
    await openParty();
    expect(screen.getByText(/Aufgehoben bringt er/)).toBeTruthy();
    showParty(PARTY_PLAYING, { ...ME, earnsBonus: false });
    expect(screen.getByText("Kostet 200 Punkte.")).toBeTruthy();
    expect(screen.queryByText(/Aufgehoben bringt er/)).toBeNull();
    click(/Joker/);
    await pass(0);
    expect(partyActions.requestHint).toHaveBeenCalledWith({
      ...TARGET,
      game: 0,
      roundIndex: 0,
      locale: "de",
    });
  });

  test("a latecomer watches and reads when it goes on", async () => {
    showParty(PARTY_PLAYING, { ...GUEST, firstRound: 1 });
    await openParty();
    expect(screen.getByText("Du spielst ab der nächsten Frage mit.")).toBeTruthy();
    click(/Frankreich/);
    expect(partyActions.submitAnswer).not.toHaveBeenCalled();
  });
});

describe("being away", () => {
  test("the first touch after being away tells the server once", async () => {
    showParty({
      ...PARTY_PLAYING,
      players: [player(0, "Ada", { status: "away" }), player(1, "Ben")],
    });
    await openParty();
    expect(partyActions.wake).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body);
    fireEvent.pointerDown(document.body);
    expect(partyActions.wake).toHaveBeenCalledTimes(1);
    expect(partyActions.wake).toHaveBeenCalledWith(TARGET);
  });
});

describe("the end", () => {
  test("the last solution stays before the ranking comes", async () => {
    showParty(PARTY_PLAYING);
    await openParty();
    showParty(PARTY_FINISHED);
    expect(screen.queryByRole("button", { name: "Nochmal" })).toBeNull();
    await pass(10_000);
    expect(screen.getByRole("button", { name: "Nochmal" })).toBeTruthy();
  });

  test("everybody is in the ranking, with a shared first place", async () => {
    showParty(PARTY_FINISHED);
    await openParty();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Geteilter erster Platz!");
    expect(standings().map(({ textContent }) => textContent)).toEqual([
      "1.Cem900",
      "1.Du+200 für gesparte Joker900",
      "3.Benhat verlassen100",
    ]);
  });

  test("the host opens the waiting room again, and everybody lands there", async () => {
    showParty(PARTY_FINISHED);
    await openParty();
    click("Nochmal");
    await pass(0);
    expect(partyActions.again).toHaveBeenCalledWith(TARGET);
    showParty({ ...PARTY_LOBBY, game: 1 });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Lobby");
  });

  test("the others wait for the host, but not forever", async () => {
    showParty({ ...PARTY_FINISHED, takeOverAt: NOW + 30_000 }, GUEST);
    await openParty();
    expect(screen.getByText(/Ada.* kann ein neues Spiel öffnen/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nochmal" })).toBeNull();
    await pass(31_000);
    click("Nochmal");
    expect(partyActions.again).toHaveBeenCalledWith(TARGET);
  });
});
