// @vitest-environment jsdom
// Requirements: play with the server's state, never see right or wrong before the round closed,
// see the last solution before the result, and give up.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { MemberState } from "@/convex/duel-client";
import {
  CLOSED,
  CODE,
  NOW,
  OPEN,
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

describe("playing", () => {
  test("shows the flag by its opaque id and the own pick without right or wrong", async () => {
    show(PLAYING);
    await openLink();
    const flag = screen.getByRole("img", { name: "Flagge" });
    expect(flag.getAttribute("src")).toBe("/fa/LUzgGyabPCNZ.svg");
    click("Deutschland");
    expect(actions.submitAnswer).toHaveBeenCalledWith({
      token: TOKEN,
      inviteCode: CODE,
      roundIndex: 0,
      answer: { kind: "choice", itemId: "DE" },
    });
    expect(screen.getByText("Deine Antwort: Deutschland")).toBeDefined();
    expect(screen.queryByText("Leider falsch.")).toBeNull();
    expect(screen.queryByText(/Lösung/)).toBeNull();
  });

  test("a reload keeps the answer locked", async () => {
    show({ ...PLAYING, myAnswer: { kind: "choice", itemId: "IT" } });
    await openLink();
    expect(screen.getByText("Deine Antwort: Italien")).toBeDefined();
    click("Deutschland");
    expect(actions.submitAnswer).not.toHaveBeenCalled();
  });

  test("a rejected answer is unlocked and explained", async () => {
    actions.submitAnswer.mockRejectedValue(failure("late"));
    show(PLAYING);
    await openLink();
    click("Deutschland");
    await pass(0);
    expect(screen.getByRole("alert").textContent).toBe("Zu spät, die Zeit war schon um.");
    expect(screen.queryByText("Deine Antwort: Deutschland")).toBeNull();
  });

  test("a hint is requested for the current round in the current language", async () => {
    show(PLAYING);
    await openLink();
    click(/Joker|Hinweis/);
    expect(actions.requestHint).toHaveBeenCalledWith({
      token: TOKEN,
      inviteCode: CODE,
      roundIndex: 0,
      locale: "de",
    });
  });

  test.each([
    ["answered", "Du hast schon geantwortet, ein Joker geht nicht mehr."],
    ["no-hints-left", "Du hast keine Joker mehr."],
  ])("a joker rejected as %s is explained", async (code, message) => {
    actions.requestHint.mockRejectedValue(failure(code));
    show(PLAYING);
    await openLink();
    click(/Joker|Hinweis/);
    await pass(0);
    expect(screen.getByRole("alert").textContent).toBe(message);
  });

  test("after the round the solution appears; clicking next does not skip the wait", async () => {
    show(PLAYING);
    await openLink();
    show({
      ...PLAYING,
      phase: "round-closed",
      round: CLOSED,
      nextStartsAt: Date.now() + 3_000,
    });
    expect(screen.getByText("Lösung: Frankreich")).toBeDefined();
    click("Weiter");
    expect(screen.getByText("Lösung: Frankreich")).toBeDefined();
  });

  test("a wrong device clock does not change the time left", async () => {
    // The server is five minutes ahead of this device.
    actions.serverNow.mockImplementation(() => Promise.resolve(Date.now() + 300_000));
    show({
      ...PLAYING,
      round: { ...OPEN, startsAt: NOW + 295_000, deadline: NOW + 310_000 },
    });
    await openLink();
    await pass(200);
    // 9.8 of 15 seconds are left on the server's clock.
    const left = Number(screen.getByRole("progressbar").getAttribute("aria-valuenow"));
    expect(left).toBeCloseTo((9.8 / 15) * 100);
  });
});

describe("between rounds and without connection", () => {
  const NEXT: MemberState = { ...PLAYING, round: { ...OPEN, index: 1 } };

  test("the give up question stays open when the next round starts", async () => {
    show(PLAYING);
    await openLink();
    click("Aufgeben");
    show({ ...PLAYING, phase: "round-closed", round: CLOSED });
    show(NEXT);
    expect(screen.getByText("Wirklich aufgeben?")).toBeDefined();
  });

  test("answer and error of one round do not carry over to the next", async () => {
    show(PLAYING);
    await openLink();
    click("Deutschland");
    show(NEXT);
    expect(screen.queryByText("Deine Antwort: Deutschland")).toBeNull();
    actions.submitAnswer.mockRejectedValue(failure("late"));
    click("Deutschland");
    await pass(0);
    expect(screen.getByRole("alert")).toBeDefined();
    show({ ...NEXT, round: { ...OPEN, index: 2 } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("a lost connection is reported after a moment and goes away again", async () => {
    show(PLAYING);
    await openLink();
    setConnected(false);
    expect(screen.queryByText(/Verbindung weg/)).toBeNull();
    await pass(1_500);
    expect(screen.getByText(/Verbindung weg/)).toBeDefined();
    setConnected(true);
    expect(screen.queryByText(/Verbindung weg/)).toBeNull();
  });
});

describe("the end", () => {
  const FINISHED: MemberState = {
    ...PLAYING,
    phase: "finished",
    round: CLOSED,
    opponent: { name: "Ben", score: 900, hintBonus: 0 },
    outcome: "lost",
    results: [
      {
        index: 0,
        itemId: "FR",
        level: "easy",
        me: null,
        opponent: null,
        hints: { me: false, opponent: false },
        cutOff: false,
      },
    ],
  };

  test("the last solution is shown before the result", async () => {
    show(PLAYING);
    await openLink();
    show(FINISHED);
    expect(screen.getByText("Lösung: Frankreich")).toBeDefined();
    expect(screen.queryByText("Verloren")).toBeNull();
    await pass(3_000);
    expect(screen.getByText("Verloren")).toBeDefined();
  });

  test("a reload after the end goes straight to the result, a new duel to the setup", async () => {
    show(FINISHED);
    await openLink();
    expect(screen.getByText("Verloren")).toBeDefined();
    expect(screen.getByRole("link", { name: "Anderer Gegner" }).getAttribute("href")).toBe("/play");
  });

  test("giving up is sent to the server after the confirmation", async () => {
    show(PLAYING);
    await openLink();
    click("Aufgeben");
    expect(actions.giveUp).not.toHaveBeenCalled();
    const buttons = screen.getAllByRole("button", { name: "Aufgeben" });
    const confirm = buttons.at(-1);
    if (confirm === undefined) throw new Error("no confirm button");
    fireEvent.click(confirm);
    expect(actions.giveUp).toHaveBeenCalledWith({ token: TOKEN, inviteCode: CODE });
    show({ ...FINISHED, forfeited: "me" });
    expect(screen.getByText("Du hast aufgegeben.")).toBeDefined();
  });

  test("a leading opponent who gives up makes the player the winner", async () => {
    show({ ...FINISHED, forfeited: "opponent", outcome: "won" });
    await openLink();
    expect(screen.getByText("Gewonnen!")).toBeDefined();
    expect(screen.getByText("Ben hat aufgegeben.")).toBeDefined();
  });
});
