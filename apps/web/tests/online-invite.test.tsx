// @vitest-environment jsdom
// Requirements: create a duel and share its link, join by link, and get clear messages.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { VisitorState } from "@/convex/duel-client";
import { NAME_KEY } from "@/features/duel/online/guest-storage";
import { InvitePage } from "@/features/duel/online/invite-page";
import { OnlineDuelPage } from "@/features/duel/online/online-duel-page";
import { SetupScreen } from "@/features/duel/setup/setup-screen";
import { renderGerman } from "./dom-helpers";
import {
  CODE,
  LOBBY,
  TOKEN,
  actions,
  click,
  failure,
  pass,
  resetClient,
  setConnected,
  setQuery,
  show,
} from "./fake-duel-client";
import { openLink } from "./open-duel-link";

const mocks = vi.hoisted(() => ({
  online: true,
  router: { replace: vi.fn(), push: vi.fn() },
}));

vi.mock("@/convex/duel-client", () => import("./fake-duel-client"));
vi.mock("@/convex/online-provider", () => ({
  OnlineProvider: (props: { children: ReactNode; unavailable: ReactNode }) =>
    mocks.online ? props.children : props.unavailable,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => mocks.router,
}));

const INVITED: VisitorState = {
  role: "visitor",
  phase: "lobby",
  quizId: "map",
  difficulty: "medium",
  hostName: "Ben",
  joinable: true,
};

const startButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Duell starten" });
const inviteTarget = () =>
  screen.getByRole("link", { name: "Freund einladen" }).getAttribute("href");
const enterName = (name: string) => {
  fireEvent.change(screen.getByLabelText("Dein Name"), { target: { value: name } });
};

beforeEach(() => {
  mocks.online = true;
  mocks.router.replace.mockReset();
  mocks.router.push.mockReset();
  resetClient();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("inviting", () => {
  test.each(["flags", "map", "capitals", "cities"])(
    "%s: the name creates the duel and leads to its link",
    async (quiz) => {
      actions.create.mockResolvedValue({ inviteCode: CODE });
      renderGerman(<InvitePage quiz={quiz} difficulty="hard" />);
      // Already chosen in the setup, so nothing to choose again.
      expect(screen.queryByText("Quiz wählen")).toBeNull();
      enterName("  Ada ");
      click("Duell erstellen");
      await pass(0);
      expect(actions.ensurePlayer).toHaveBeenCalledWith({ token: TOKEN, name: "Ada" });
      expect(actions.create).toHaveBeenCalledWith({
        token: TOKEN,
        quizId: quiz,
        difficulty: "hard",
      });
      expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${CODE}`);
    },
  );

  test.each([undefined, "nonsense"])("without a quiz (%s) it is chosen here", async (quiz) => {
    actions.create.mockResolvedValue({ inviteCode: CODE });
    renderGerman(<InvitePage quiz={quiz} difficulty="medium" />);
    click("Hauptstädte");
    click(/^Leicht/);
    enterName("Ada");
    click("Duell erstellen");
    await pass(0);
    expect(actions.create).toHaveBeenCalledWith({
      token: TOKEN,
      quizId: "capitals",
      difficulty: "easy",
    });
  });

  test("the setup offers it for every quiz", () => {
    renderGerman(
      <SetupScreen initial={{ quizId: "flags", difficulty: "easy" }} onStart={vi.fn()} />,
    );
    expect(inviteTarget()).toBe("/invite?quiz=flags&difficulty=easy");
    click("Karte");
    expect(inviteTarget()).toBe("/invite?quiz=map&difficulty=easy");
    click("Hauptstädte");
    expect(inviteTarget()).toBe("/invite?quiz=capitals&difficulty=easy");
  });

  test("without a Convex URL there is a message instead of a crash", () => {
    mocks.online = false;
    renderGerman(<InvitePage difficulty="easy" />);
    expect(screen.getByText("Online-Duelle gibt es hier noch nicht")).toBeDefined();
  });
});

describe("lobby", () => {
  test("the host shares a link without language and starts once the opponent is there", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    show(LOBBY);
    await openLink();
    click("Link kopieren");
    await pass(0);
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/d/${CODE}`);
    expect(screen.getByRole("button", { name: "Kopiert!" })).toBeDefined();
    expect(startButton().disabled).toBe(true);

    show({ ...LOBBY, opponent: { name: "Ben", score: 0, hintBonus: 0 } });
    expect(screen.getByText("Ben ist da!")).toBeDefined();
    fireEvent.click(startButton());
    expect(actions.start).toHaveBeenCalledWith({ token: TOKEN, inviteCode: CODE });
  });
});

describe("waiting as a guest", () => {
  test("there is a way out of the lobby", async () => {
    show({ ...LOBBY, isHost: false, opponent: { name: "Ben", score: 0, hintBonus: 0 } });
    await openLink();
    expect(screen.getByRole("link", { name: "Zum Start" }).getAttribute("href")).toBe("/");
  });
});

describe("joining", () => {
  test("a new guest sees the duel, gives a name, joins and is remembered", async () => {
    setQuery({ status: "ready", duel: INVITED });
    renderGerman(<OnlineDuelPage inviteCode={CODE} />);
    expect(screen.getByText("Ben fordert dich zum Duell heraus.")).toBeDefined();
    expect(screen.getByText("Karte · Mittel")).toBeDefined();
    enterName("Ben");
    click("Mitspielen");
    await pass(0);
    expect(actions.join).toHaveBeenCalledWith({ token: TOKEN, inviteCode: CODE });
    expect(localStorage.getItem(NAME_KEY)).toBe("Ben");
  });

  test("a new guest learns that a duel is full before typing a name", () => {
    setQuery({ status: "ready", duel: { ...INVITED, joinable: false } });
    renderGerman(<OnlineDuelPage inviteCode={CODE} />);
    expect(screen.getByText("Dieses Duell hat schon zwei Spieler.")).toBeDefined();
    expect(screen.queryByText("Karte · Mittel")).toBeNull();
  });

  test("a full duel is explained", async () => {
    actions.join.mockRejectedValue(failure("duel-full"));
    renderGerman(<OnlineDuelPage inviteCode={CODE} />);
    enterName("Eve");
    click("Mitspielen");
    await pass(0);
    expect(screen.getByRole("alert").textContent).toBe("Dieses Duell hat schon zwei Spieler.");
  });

  test("a known guest sees who invited and joins with a click, not automatically", async () => {
    setQuery({ status: "ready", duel: INVITED });
    await openLink();
    expect(screen.getByText("Ben fordert dich zum Duell heraus.")).toBeDefined();
    expect(screen.getByText("Karte · Mittel")).toBeDefined();
    expect(actions.join).not.toHaveBeenCalled();
    click("Mitspielen");
    await pass(0);
    expect(actions.join).toHaveBeenCalledTimes(1);
  });

  test("an unknown duel and a malformed code have their own messages", async () => {
    setQuery({ status: "ready", duel: null });
    const page = await openLink();
    expect(screen.getByText(/Dieses Duell gibt es nicht/)).toBeDefined();
    page.unmount();
    setQuery({ status: "error", error: failure("invalid-code") });
    await openLink();
    expect(screen.getByText(/Dieser Einladungslink ist nicht richtig/)).toBeDefined();
  });

  test("a server that does not answer is reported after a few seconds", async () => {
    setConnected(false);
    await openLink();
    expect(screen.getByText("Verbinde …")).toBeDefined();
    await pass(5_000);
    expect(screen.getByText("Keine Verbindung")).toBeDefined();
  });
});
