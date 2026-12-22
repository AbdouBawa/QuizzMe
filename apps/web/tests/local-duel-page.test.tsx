// @vitest-environment jsdom
// Requirements: a reload brings the running game back, leaving the page ends it, and the game is
// only written when something changed.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { LocalDuelPage } from "@/features/duel/local/local-duel-page";
import { STORAGE_KEY } from "@/features/duel/local/local-duel-storage";
import { renderGerman } from "./dom-helpers";

// The locale-aware Link needs the Next runtime; a plain anchor is enough for this test.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const saved = () => sessionStorage.getItem(STORAGE_KEY);
const click = (name: string | RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
};
const pass = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

function openedBy(type: "reload" | "navigate") {
  const entry = { type, name: location.href, entryType: "navigation", startTime: 0, duration: 0 };
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ ...entry, toJSON: () => entry }]);
}

/** Ends the document without leaving the page inside the app, then loads it again. */
function openAgain(type: "reload" | "navigate") {
  const stored = saved();
  if (stored === null) throw new Error("game not saved");
  cleanup();
  sessionStorage.setItem(STORAGE_KEY, stored);
  openedBy(type);
  renderGerman(<LocalDuelPage />);
}

const answerFirstOption = () => {
  const option = document.querySelector("[data-look]");
  if (!option) throw new Error("no option");
  fireEvent.click(option);
};

function startGame() {
  const page = renderGerman(<LocalDuelPage />);
  click("Gegen Bot spielen");
  return page;
}

beforeEach(() => {
  vi.useFakeTimers({ now: 5_000_000 });
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("local duel page", () => {
  test("a reload (the page starts again with what is stored) shows the same question", () => {
    startGame();
    const flag = screen.getByRole("img", { name: "Flagge" }).getAttribute("src");
    pass(1_000);
    openAgain("reload");
    expect(screen.getByRole("img", { name: "Flagge" }).getAttribute("src")).toBe(flag);
  });

  test("coming back by address or link shows the setup, not the old game", () => {
    startGame();
    openAgain("navigate");
    expect(screen.getByRole("button", { name: "Gegen Bot spielen" })).toBeDefined();
    expect(saved()).toBeNull();
  });

  test("a frozen page shown again by the browser ends the game", () => {
    startGame();
    fireEvent(window, new PageTransitionEvent("pageshow", { persisted: true }));
    expect(screen.getByRole("button", { name: "Gegen Bot spielen" })).toBeDefined();
    expect(saved()).toBeNull();
  });

  test("a reload during the reveal goes on after the remaining time, not the full 3 seconds", () => {
    startGame();
    answerFirstOption();
    // The bot answers after 80 % of the 15 s at the latest; stop as soon as the reveal starts.
    for (let i = 0; i < 150 && !screen.queryByRole("button", { name: /Weiter/ }); i += 1) pass(100);
    pass(2_000);
    openAgain("reload");
    expect(screen.getByRole("button", { name: /Weiter/ })).toBeDefined();
    pass(1_300);
    expect(screen.queryByRole("button", { name: /Weiter/ })).toBeNull();
  });

  test("leaving the page during the game ends it: coming back shows the setup", () => {
    const page = startGame();
    expect(saved()).not.toBeNull();
    page.unmount();
    expect(saved()).toBeNull();
    renderGerman(<LocalDuelPage />);
    expect(screen.getByRole("button", { name: "Gegen Bot spielen" })).toBeDefined();
  });

  test("giving up removes the saved game", () => {
    startGame();
    click("Aufgeben");
    click("Aufgeben");
    expect(saved()).toBeNull();
    expect(screen.getByText("Du hast aufgegeben.")).toBeDefined();
  });

  test("while only time passes nothing is written; an answer is", () => {
    startGame();
    const write = vi.spyOn(Storage.prototype, "setItem");
    // Medium bot answers after 40 % of the round at the earliest.
    pass(4_000);
    expect(write).not.toHaveBeenCalled();
    answerFirstOption();
    expect(write).toHaveBeenCalledTimes(1);
  });
});
