// @vitest-environment jsdom
// Requirement: practise exactly what was missed, without opponent and timer.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { LearnCard } from "@/features/home/learn-card";
import { LearnPage } from "@/features/learn/learn-page";
import { PROGRESS_KEY } from "@/progress/progress-storage";
import { readProgress, recordAnswers } from "@/progress/progress-store";
import { getQuizEntry } from "@/quiz/registry";
import { renderGerman } from "./dom-helpers";

// The locale-aware Link needs the Next runtime; a plain anchor is enough for this test.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const miss = (itemId: string, pickedId: string | null = null, quizId = "flags") => {
  recordAnswers([{ quizId, itemId, correct: false, helped: false, pickedId, at: Date.now() - 1 }]);
};
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const boxOf = (itemId: string) => readProgress().items.find((i) => i.itemId === itemId)?.box;

beforeEach(() => {
  localStorage.clear();
  readProgress();
});
afterEach(cleanup);

test("without mistakes it explains where they come from and offers new items", () => {
  renderGerman(<LearnPage />);
  expect(screen.getByText("Keine offenen Fehler")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Fehler üben" })).toBeNull();
  click("Neues lernen");
  expect(screen.getByText("0 von 10")).toBeTruthy();
});

test("the home card counts the waiting mistakes", () => {
  miss("NO");
  miss("NO", null, "capitals");
  renderGerman(<LearnCard />);
  expect(screen.getByText("2 Fehler warten auf dich.")).toBeTruthy();
});

test("opens with the quiz that has mistakes", () => {
  miss("NO", null, "capitals");
  renderGerman(<LearnPage />);
  const button = screen.getByRole("button", { name: "Hauptstädte" });
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("Oslo")).toBeTruthy();
});

test("shows mixed-up pairs and the weakest continent", () => {
  miss("NO", "IS");
  miss("IS", "NO");
  miss("FI");
  renderGerman(<LearnPage />);
  expect(screen.getByText("Das verwechselst du")).toBeTruthy();
  expect(screen.getByText("2-mal")).toBeTruthy();
  expect(screen.getByText("Die meisten offenen Fehler: Europa (3)")).toBeTruthy();
});

test("the keyboard goes on at the heading after practising, but not on the first visit", () => {
  renderGerman(<LearnPage />);
  expect(document.activeElement).toBe(document.body);
  click("Neues lernen");
  click("Beenden");
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
});

test("a right answer moves the mistake on and ends the session", () => {
  miss("NO");
  renderGerman(<LearnPage />);
  click("Fehler üben");
  click("Norwegen");
  expect(screen.getByText("Richtig!")).toBeTruthy();
  expect(boxOf("NO")).toBe(2);
  click("Weiter");
  expect(screen.getByText("1 von 1 auf Anhieb gewusst")).toBeTruthy();
  click("Zur Übersicht");
  expect(screen.getByText("Für heute alles geübt!")).toBeTruthy();
});

test("a miss comes back in the same session, and only the first try counts", () => {
  miss("NO");
  renderGerman(<LearnPage />);
  click("Fehler üben");
  click("Weiß ich nicht");
  expect(screen.getByText("Lösung: Norwegen")).toBeTruthy();
  click("Weiter");
  click("Norwegen");
  click("Weiter");
  expect(screen.getByText("0 von 1 auf Anhieb gewusst")).toBeTruthy();
  expect(boxOf("NO")).toBe(1);
});

test("a wrong pick is compared with the solution and remembered", () => {
  miss("NO", "IS");
  renderGerman(<LearnPage />);
  click("Fehler üben");
  const asked = screen.queryByRole("img", { name: "Flagge" })?.getAttribute("src");
  const [solution, rival] = asked?.includes("no") ? ["NO", "Island"] : ["IS", "Norwegen"];
  click(rival);
  expect(screen.getByText("Deine Antwort")).toBeTruthy();
  expect(screen.getAllByRole("img", { name: "Flagge" })).toHaveLength(2);
  expect(boxOf(solution)).toBe(1);
});

test("a well-known mistake must be typed", () => {
  const item = { quizId: "flags", itemId: "NO", box: 3, dueAt: 0, misses: 1, confusedWith: {} };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ items: [item], counted: [] }));
  renderGerman(<LearnPage />);
  click("Fehler üben");
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "Norwegen" } });
  click("Antworten");
  expect(boxOf("NO")).toBe(4);
});

test("the keyboard goes on: from the answer to the next button to the next question", () => {
  miss("NO");
  renderGerman(<LearnPage />);
  click("Fehler üben");
  expect(document.activeElement?.textContent).toBe("Welches Land ist das?");
  click("Weiß ich nicht");
  expect(document.activeElement?.textContent).toBe("Weiter");
  click("Weiter");
  expect(document.activeElement?.textContent).toBe("Welches Land ist das?");
  click("Norwegen");
  click("Weiter");
  expect(document.activeElement?.textContent).toBe("Geschafft!");
});

test("with everything known it can still be refreshed", () => {
  const items = getQuizEntry("flags").definition.items.map(({ id }) => ({
    quizId: "flags",
    itemId: id,
    box: 5,
    dueAt: 0,
    misses: 0,
    confusedWith: {},
  }));
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ items, counted: [] }));
  renderGerman(<LearnPage quiz="flags" />);
  expect(screen.queryByRole("button", { name: "Neues lernen" })).toBeNull();
  click("Auffrischen");
  expect(screen.getByText("0 von 10")).toBeTruthy();
});
