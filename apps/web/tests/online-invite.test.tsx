// @vitest-environment jsdom
// Requirements: create a duel and share its link, join by link, and get clear messages.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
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

const startButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Duell starten" });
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
  test("the name creates the duel and leads to its link", async () => {
    actions.create.mockResolvedValue({ inviteCode: CODE });
    renderGerman(<InvitePage difficulty="hard" />);
    enterName("  Ada ");
    click("Duell erstellen");
    await pass(0);
    expect(actions.ensurePlayer).toHaveBeenCalledWith({ token: TOKEN, name: "Ada" });
    expect(actions.create).toHaveBeenCalledWith({
      token: TOKEN,
      quizId: "flags",
      difficulty: "hard",
    });
    expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${CODE}`);
  });

  test("the setup offers it for flags only", () => {
    renderGerman(
      <SetupScreen initial={{ quizId: "flags", difficulty: "easy" }} onStart={vi.fn()} />,
    );
    const link = screen.getByRole("link", { name: "Freund einladen" });
    expect(link.getAttribute("href")).toBe("/invite?difficulty=easy");
    click("Karte");
    expect(screen.queryByRole("link", { name: "Freund einladen" })).toBeNull();
    expect(screen.getByText("Online gibt es bisher nur Flaggen.")).toBeDefined();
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
  test("a new guest gives a name, joins and is remembered", async () => {
    renderGerman(<OnlineDuelPage inviteCode={CODE} />);
    enterName("Ben");
    click("Mitspielen");
    await pass(0);
    expect(actions.join).toHaveBeenCalledWith({ token: TOKEN, inviteCode: CODE });
    expect(localStorage.getItem(NAME_KEY)).toBe("Ben");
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
    setQuery({
      status: "ready",
      duel: { role: "visitor", phase: "lobby", hostName: "Ben", joinable: true },
    });
    await openLink();
    expect(screen.getByText("Ben fordert dich zum Flaggen-Duell heraus.")).toBeDefined();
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
