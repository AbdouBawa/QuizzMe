// @vitest-environment jsdom
// Requirements (T6c): the joker takes half of the answers away (or shows the first letter), works
// once per question and twice per duel, and the player sees that it was played and what
// it costs (200 points on a correct answer; a saved one brings 100).
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { LocalDuelPage } from "@/features/duel/local/local-duel-page";
import { AnswerPanel } from "@/features/duel/question/answer-panel";
import { ScoreHeader } from "@/features/duel/question/score-header";
import { getQuizEntry } from "@/quiz/registry";
import { renderGerman } from "./dom-helpers";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const PICKED = { kind: "choice", itemId: "NO" } as const;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const disabled = () => document.querySelectorAll('button[data-look="removed"]:disabled');

describe("hint button", () => {
  test("medium: three of six answers are blocked and the button is used up", () => {
    renderGerman(<LocalDuelPage />);
    fireEvent.click(button("Gegen Bot spielen"));
    expect(disabled()).toHaveLength(0);
    fireEvent.click(button(/^Joker 50:50.*noch 2$/));
    expect(disabled()).toHaveLength(3);
    expect(button(/^Joker gespielt.*noch 1$/).getAttribute("aria-disabled")).toBe("true");
    const gone = [...disabled()].map((option) => option.textContent);
    expect(screen.getByText(/^Fällt weg: /).textContent).toBe(`Fällt weg: ${gone.join(", ")}`);
    expect(document.querySelector("[data-hint-badge]")?.textContent).toBe("Joker");
  });

  test("hard: shows the first letter", () => {
    renderGerman(<LocalDuelPage />);
    fireEvent.click(button(/Schwer/));
    fireEvent.click(button("Gegen Bot spielen"));
    fireEvent.click(button(/^Joker Buchstabe/));
    // Once visible at the text field, once in the live region for screen readers.
    expect(screen.getAllByText(/^Beginnt mit \p{Lu}$/u)).toHaveLength(2);
  });

  test("says what it costs and what saving it brings, before and after using it", () => {
    renderGerman(<LocalDuelPage />);
    fireEvent.click(button("Gegen Bot spielen"));
    expect(screen.getByText("Kostet 200 Punkte. Aufgehoben bringt er 100.")).toBeTruthy();
    fireEvent.click(button(/^Joker 50:50/));
    expect(screen.getByText("Joker −200")).toBeTruthy();
  });

  test.each([
    { points: 680, hintUsed: true, parts: "500 + 380 Tempo · Joker −200" },
    { points: 880, hintUsed: false, parts: "500 + 380 Tempo" },
    { points: 0, hintUsed: true, parts: "" },
  ])("the result shows how $points points came about", ({ points, hintUsed, parts }) => {
    const correct = points > 0;
    const result = { answer: PICKED, correct, elapsedMs: 3_600, points };
    renderGerman(
      <AnswerPanel
        entry={getQuizEntry("flags")}
        own={{ kind: "judged", result, solutionId: "NO" }}
        reveal={null}
        opponentName="Mia"
        hintUsed={hintUsed}
        isLast={false}
        revealMs={3_000}
        onNext={vi.fn()}
      />,
    );
    const verdict = screen.getByText(correct ? "Richtig!" : "Leider falsch.");
    expect(verdict.nextElementSibling?.textContent).toBe(parts);
    expect(screen.getByText(`+${String(points)}`)).toBeTruthy();
  });

  test("the opponent's hint is shown on their card only", () => {
    renderGerman(
      <ScoreHeader
        round={1}
        total={10}
        difficulty="easy"
        scores={{ me: 0, opponent: 0 }}
        opponentName="Mia"
        hints={{ me: false, opponent: true }}
        timeLeftMs={5_000}
        limitMs={15_000}
      />,
    );
    const badges = document.querySelectorAll("[data-hint-badge]");
    expect(badges).toHaveLength(1);
    expect(screen.getByText("Mia").parentElement?.contains(badges[0] ?? null)).toBe(true);
  });
});
