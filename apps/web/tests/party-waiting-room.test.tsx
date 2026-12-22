// @vitest-environment jsdom
// Requirements: open a party, join it with its link, and wait together until the host starts.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { PartyVisitor } from "@/convex/party-client";
import { CreatePartyPage } from "@/features/duel/party/create-party-page";
import { PartyPage } from "@/features/duel/party/party-page";
import { renderGerman } from "./dom-helpers";
import { CODE, TOKEN, actions, click, failure, pass, resetClient } from "./fake-duel-client";
import {
  ME,
  PARTY_LOBBY,
  partyActions,
  player,
  resetParty,
  setPartyQuery,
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
const VISITOR: PartyVisitor = {
  role: "visitor",
  phase: "lobby",
  quizId: "cities",
  difficulty: "medium",
  hostName: "Ben",
  playerCount: 3,
  canJoin: "yes",
};
const GUEST = { ...ME, seat: 1 };
const startButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Spiel starten" });
const enterName = (name: string) => {
  fireEvent.change(screen.getByLabelText("Dein Name"), { target: { value: name } });
};
const inDialog = (name: string) => {
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name }));
};

describe("opening and joining", () => {
  test("quiz and name open a party and lead to its waiting room", async () => {
    partyActions.create.mockResolvedValue({ inviteCode: CODE });
    renderGerman(<CreatePartyPage />);
    click("Städte");
    enterName("Ada");
    click("Lobby erstellen");
    await pass(0);
    expect(actions.ensurePlayer).toHaveBeenCalledWith({ token: TOKEN, name: "Ada" });
    expect(partyActions.create).toHaveBeenCalledWith(
      expect.objectContaining({ token: TOKEN, quizId: "cities" }),
    );
    expect(router.replace).toHaveBeenCalledWith(`/p/${CODE}`);
  });

  test("a new guest sees who invites to what and joins with a name", async () => {
    setPartyQuery({ status: "ready", party: VISITOR });
    renderGerman(<PartyPage inviteCode={CODE} />);
    await pass(0);
    expect(screen.getByText(/Ben.* lädt dich in eine Lobby ein/)).toBeTruthy();
    expect(screen.getByText("3 Personen sind da.")).toBeTruthy();
    enterName("Dana");
    click("Mitspielen");
    await pass(0);
    expect(partyActions.join).toHaveBeenCalledWith(TARGET);
  });

  test("a running game says when the newcomer can play", async () => {
    setPartyQuery({ status: "ready", party: { ...VISITOR, phase: "round-open" } });
    await openParty();
    expect(screen.getByText(/Du spielst ab der nächsten Frage mit/)).toBeTruthy();
  });

  test.each([
    ["full", "Diese Lobby ist voll."],
    ["removed", "Der Host hat dich aus dieser Lobby entfernt."],
  ] as const)("%s: a clear message instead of the form", async (canJoin, message) => {
    setPartyQuery({ status: "ready", party: { ...VISITOR, canJoin } });
    await openParty();
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mitspielen" })).toBeNull();
  });

  test("an unknown code says so", async () => {
    setPartyQuery({ status: "ready", party: null });
    await openParty();
    expect(screen.getByText("Diese Lobby gibt es nicht. Prüfe den Code.")).toBeTruthy();
  });
});

describe("waiting room", () => {
  test("alone, the host cannot start and reads why", async () => {
    showParty({ ...PARTY_LOBBY, players: [player(0, "Ada")] });
    await openParty();
    expect(startButton().disabled).toBe(true);
    expect(screen.getByText("Warte auf mindestens eine Person.")).toBeTruthy();
    expect(screen.getByText(CODE)).toBeTruthy();
    // Somebody comes in: the live query unlocks the button.
    showParty({ ...PARTY_LOBBY, players: [player(0, "Ada"), player(1, "Ben")] });
    expect(startButton().disabled).toBe(false);
    click("Spiel starten");
    await pass(0);
    expect(partyActions.start).toHaveBeenCalledWith(TARGET);
  });

  test("a failed start says why", async () => {
    partyActions.start.mockRejectedValue(failure("not-enough-players"));
    showParty(PARTY_LOBBY);
    await openParty();
    click("Spiel starten");
    await pass(0);
    expect(screen.getByRole("alert").textContent).toContain("Es fehlt noch mindestens eine Person");
  });

  test("only the host can start, remove players and change the game", async () => {
    showParty(PARTY_LOBBY, GUEST);
    await openParty();
    expect(screen.getByText(/Ada.* startet das Spiel/)).toBeTruthy();
    for (const name of [/starten/, /entfernen/, "Anderes Spiel wählen"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  test("two players with the same name stay apart, and the own entry says so", async () => {
    showParty({ ...PARTY_LOBBY, players: [player(0, "Ali"), player(1, "Ali")] }, GUEST);
    await openParty();
    const entries = within(screen.getByRole("list", { name: "Spieler" })).getAllByRole("listitem");
    expect(entries.map(({ textContent }) => textContent)).toEqual(["AliHost", "Ali (2)Du"]);
  });

  test("the host removes a player after a question back", async () => {
    showParty(PARTY_LOBBY);
    await openParty();
    click(/Cem.* entfernen/);
    expect(partyActions.remove).not.toHaveBeenCalled();
    inDialog("Entfernen");
    await pass(0);
    expect(partyActions.remove).toHaveBeenCalledWith({ ...TARGET, seat: 2 });
  });

  test("the host changes quiz and difficulty", async () => {
    showParty(PARTY_LOBBY);
    await openParty();
    click("Anderes Spiel wählen");
    click("Karte");
    await pass(0);
    expect(partyActions.configure).toHaveBeenCalledWith({
      ...TARGET,
      quizId: "map",
      difficulty: "easy",
    });
  });

  test("leaving tells the server and goes to the start page", async () => {
    showParty(PARTY_LOBBY, GUEST);
    await openParty();
    click("Lobby verlassen");
    await pass(0);
    expect(partyActions.leave).toHaveBeenCalledWith(TARGET);
    expect(router.push).toHaveBeenCalledWith("/");
  });
});
