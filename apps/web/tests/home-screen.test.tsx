// @vitest-environment jsdom
// Requirements: the start page leads to every way to play, and a quiz tile opens the setup with
// that quiz already chosen.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { LocalDuelPage } from "@/features/duel/local/local-duel-page";
import { QUIZ_IDS } from "@/quiz/registry";
import { HomeScreen } from "@/features/home/home-screen";
import { renderGerman } from "./dom-helpers";

const push = vi.hoisted(() => vi.fn());

// The locale-aware Link needs the Next runtime; a plain anchor is enough for this test.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  usePathname: () => "/",
  useRouter: () => ({ push }),
}));

afterEach(cleanup);

const target = (name: string | RegExp) => screen.getByRole("link", { name }).getAttribute("href");

const chosen = (name: string) =>
  screen.getByRole("button", { name }).getAttribute("aria-pressed") === "true";

const typeCode = (value: string) => {
  fireEvent.change(screen.getByLabelText("Code der Lobby"), { target: { value } });
};

describe("home screen", () => {
  test("offers the invite link and the bot", () => {
    renderGerman(<HomeScreen />);
    expect(target("Freund einladen")).toBe("/invite");
    expect(target("Gegen Bot spielen")).toBe("/play");
  });

  test("offers a party, or joining one with its code", () => {
    renderGerman(<HomeScreen />);
    expect(target("Lobby erstellen")).toBe("/party");
    const enter = screen.getByRole<HTMLButtonElement>("button", { name: "Beitreten" });
    typeCode("abc 2");
    expect(enter.disabled).toBe(true);
    typeCode("abc 234");
    fireEvent.click(enter);
    expect(push).toHaveBeenCalledWith("/p/ABC234");
    typeCode("https://quizz-me.vercel.app/de/p/XYZ789");
    expect(screen.getByLabelText<HTMLInputElement>("Code der Lobby").value).toBe("XYZ789");
  });

  test("has one tile for every quiz of the app", () => {
    renderGerman(<HomeScreen />);
    const quizLinks = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("/play?quiz="));
    expect(quizLinks.toSorted()).toEqual(QUIZ_IDS.map((id) => `/play?quiz=${id}`).toSorted());
  });
});

describe("quiz chosen in the address", () => {
  test("is preselected in the setup", () => {
    renderGerman(<LocalDuelPage quiz="map" />);
    expect(chosen("Karte")).toBe(true);
    expect(chosen("Flaggen")).toBe(false);
  });

  test.each(["nonsense", "toString", undefined])("falls back to flags for %s", (quiz) => {
    renderGerman(<LocalDuelPage quiz={quiz} />);
    expect(chosen("Flaggen")).toBe(true);
  });
});
