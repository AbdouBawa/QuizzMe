// @vitest-environment jsdom
// Requirements: after a duel both players can go on against each other without a new link.
import { cleanup, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { MemberState } from "@/convex/duel-client";
import {
  CLOSED,
  CODE,
  LOBBY,
  PLAYING,
  TOKEN,
  actions,
  click,
  failure,
  pass,
  resetClient,
  setConnected,
  show,
} from "./fake-duel-client";
import { openLink } from "./open-duel-link";

const mocks = vi.hoisted(() => ({ router: { replace: vi.fn(), push: vi.fn() } }));

vi.mock("@/convex/duel-client", () => import("./fake-duel-client"));
vi.mock("@/convex/online-provider", () => ({
  OnlineProvider: (props: { children: ReactNode }) => props.children,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => mocks.router,
}));

const NEXT = "XYZ789";
const SAME = { quizId: "flags", difficulty: "easy" } as const;
const OTHER = { quizId: "capitals", difficulty: "hard" } as const;
const finished = ({
  settings = SAME,
  ...rematch
}: Partial<MemberState["rematch"]>): MemberState => ({
  ...PLAYING,
  phase: "finished",
  round: CLOSED,
  outcome: "draw",
  results: [],
  rematch: { askedBy: null, next: null, ...rematch, settings },
});
const LIVE = finished({ askedBy: null, next: null });
const ASKED = finished({ askedBy: "me", next: null });
const AGREED = finished({ askedBy: "me", next: { inviteCode: NEXT, phase: "lobby" } });

const setVisible = (visible: boolean) => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visible ? "visible" : "hidden");
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  mocks.router.replace.mockReset();
  resetClient();
  // jsdom has no layout, so it does not know scrolling.
  Element.prototype.scrollIntoView = vi.fn();
  actions.askRematch.mockResolvedValue({ inviteCode: null });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("whoever asks", () => {
  test("waits, then starts the new duel and goes there", async () => {
    show(LIVE);
    await openLink();
    click("Revanche");
    expect(actions.askRematch).toHaveBeenCalledWith({
      token: TOKEN,
      inviteCode: CODE,
      settings: SAME,
    });
    show(ASKED);
    expect(screen.getByRole("status").textContent).toMatch(/Warte auf .*Ben/);
    click("Revanche");
    expect(actions.askRematch).toHaveBeenCalledTimes(1);
    expect(mocks.router.replace).not.toHaveBeenCalled();
    show(AGREED);
    await pass(0);
    expect(actions.beginRematch).toHaveBeenCalledWith({ token: TOKEN, inviteCode: NEXT });
    expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${NEXT}`);
  });

  test("in a hidden tab the duel waits until they are back", async () => {
    show(ASKED);
    await openLink();
    setVisible(false);
    show(AGREED);
    await pass(0);
    expect(actions.beginRematch).not.toHaveBeenCalled();
    setVisible(true);
    await pass(0);
    expect(actions.beginRematch).toHaveBeenCalledTimes(1);
    expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${NEXT}`);
  });

  test("if it does not start by itself, they still get to the lobby", async () => {
    actions.beginRematch.mockRejectedValue(failure("already-started"));
    show(ASKED);
    await openLink();
    show(AGREED);
    await pass(0);
    expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${NEXT}`);
  });

  test("an old result opened later offers the rematch, but does not jump there", async () => {
    show(AGREED);
    await openLink();
    expect(actions.beginRematch).not.toHaveBeenCalled();
    expect(mocks.router.replace).not.toHaveBeenCalled();
    click("Zur Revanche");
    expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${NEXT}`);
  });

  test("a failure is explained and can be tried again", async () => {
    actions.askRematch.mockRejectedValue(failure("something"));
    show(LIVE);
    await openLink();
    click("Revanche");
    await pass(0);
    expect(screen.getByRole("alert").textContent).toMatch(/Etwas ist schiefgegangen/);
    click("Revanche");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("the opponent", () => {
  test("sees who wants a rematch and accepts with one click", async () => {
    actions.askRematch.mockResolvedValue({ inviteCode: NEXT });
    show(finished({ askedBy: "opponent", next: null }));
    await openLink();
    expect(screen.getByText(/Ben.* will eine Revanche!/)).toBeDefined();
    click("Revanche annehmen");
    await pass(0);
    expect(mocks.router.replace).toHaveBeenCalledWith(`/d/${NEXT}`);
    expect(actions.beginRematch).not.toHaveBeenCalled();
  });

  test("sees a lost connection, and an answer after leaving does not pull them back", async () => {
    let answer: (value: { inviteCode: string }) => void = vi.fn();
    actions.askRematch.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    show(finished({ askedBy: "opponent", next: null }));
    await openLink();
    setConnected(false);
    await pass(2_000);
    expect(screen.getByRole("alert").textContent).toMatch(/Verbindung/);
    click("Revanche annehmen");
    click("Revanche annehmen");
    expect(actions.askRematch).toHaveBeenCalledTimes(1);
    cleanup();
    answer({ inviteCode: NEXT });
    await pass(0);
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });

  test("waits in the lobby without being told that the other one is there", async () => {
    show({ ...LOBBY, isHost: false, isRematch: true, opponent: PLAYING.opponent });
    await openLink();
    expect(screen.getByText(/Revanche gegen .*Ben/)).toBeDefined();
    expect(screen.getByText(/Es geht los, sobald .*Ben.* das Duell startet\./)).toBeDefined();
    expect(screen.queryByText("Ben ist da!")).toBeNull();
  });
});

describe("another game against the same friend", () => {
  test("the player chooses quiz and difficulty and proposes them", async () => {
    show(LIVE);
    await openLink();
    click("Anderes Spiel wählen");
    click(/Hauptstädte/);
    click(/Schwer/);
    click("Vorschlagen");
    expect(actions.askRematch).toHaveBeenCalledWith({
      token: TOKEN,
      inviteCode: CODE,
      settings: OTHER,
    });
    await pass(0);
    show(finished({ askedBy: "me", settings: OTHER }));
    expect(screen.getByRole("status").textContent).toMatch(/Warte auf .*Hauptstädte · Schwer/);
    expect(screen.queryByRole("button", { name: "Vorschlagen" })).toBeNull();
  });

  test("the friend sees the game before accepting exactly that one", async () => {
    show(finished({ askedBy: "opponent", settings: OTHER }));
    await openLink();
    expect(screen.getByRole("status").textContent).toMatch(/Revanche!Hauptstädte · Schwer/);
    click("Revanche annehmen");
    expect(actions.askRematch).toHaveBeenCalledWith(expect.objectContaining({ settings: OTHER }));
  });

  test("the friend can propose something else, or change their mind", async () => {
    show(finished({ askedBy: "opponent", settings: OTHER }));
    await openLink();
    click("Anderes Spiel wählen");
    click("Abbrechen");
    expect(screen.getByRole("button", { name: "Revanche annehmen" })).toBeDefined();
    click("Anderes Spiel wählen");
    click(/Karte/);
    click("Vorschlagen");
    expect(actions.askRematch).toHaveBeenCalledWith(
      expect.objectContaining({ settings: { quizId: "map", difficulty: "hard" } }),
    );
  });

  test("while choosing they see a proposal of the friend, and nothing changes while sending", async () => {
    actions.askRematch.mockReturnValue(new Promise(vi.fn()));
    show(LIVE);
    await openLink();
    click("Anderes Spiel wählen");
    expect(screen.getByRole("status").textContent).toBe("");
    show(finished({ askedBy: "opponent", settings: OTHER }));
    expect(screen.getByRole("status").textContent).toMatch(/Revanche!Hauptstädte · Schwer/);
    expect(screen.getByRole("button", { name: /Flaggen/ }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    click("Vorschlagen");
    expect(screen.getByRole("button", { name: /Karte/ }).matches(":disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Abbrechen" }).matches(":disabled")).toBe(true);
  });

  test("whoever waits can still change the proposal; a failure keeps the choice", async () => {
    actions.askRematch.mockRejectedValue(failure("something"));
    show(ASKED);
    await openLink();
    click("Anderes Spiel wählen");
    click(/Karte/);
    click("Vorschlagen");
    await pass(0);
    expect(screen.getByRole("alert").textContent).toMatch(/Etwas ist schiefgegangen/);
    expect(screen.getByRole("button", { name: /Karte/ }).getAttribute("aria-pressed")).toBe("true");
    click("Abbrechen");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
