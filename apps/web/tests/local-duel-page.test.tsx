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
    const stored = saved();
    if (stored === null) throw new Error("game not saved");
    cleanup();
    sessionStorage.setItem(STORAGE_KEY, stored);
    pass(1_000);
    renderGerman(<LocalDuelPage />);
    expect(screen.getByRole("img", { name: "Flagge" }).getAttribute("src")).toBe(flag);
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
    const option = document.querySelector("[data-look]");
    if (!option) throw new Error("no option");
    fireEvent.click(option);
    expect(write).toHaveBeenCalledTimes(1);
  });
});
