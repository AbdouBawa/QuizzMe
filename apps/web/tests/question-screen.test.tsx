import { toPublicQuestion } from "@quizzme/quiz-core";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { initLocalDuel, localDuelReducer } from "@/features/duel/local/local-duel-reducer";
import { QuestionScreen, type QuestionScreenProps } from "@/features/duel/question/question-screen";
import { NO_ANSWER } from "@/features/duel/question/own-answer";
import { getQuizEntry } from "@/features/duel/registry";
import { DEFAULT_SETTINGS, type DuelSettings } from "@/features/duel/types";
import de from "../messages/de.json";

const entry = getQuizEntry("flags");
const newDuel = (difficulty: DuelSettings["difficulty"]) =>
  initLocalDuel({
    definition: entry.definition,
    settings: { ...DEFAULT_SETTINGS, count: 15, difficulty },
    locale: "de",
    seed: 7,
    now: 0,
  });
const duel = newDuel("medium");

function render(
  props: Partial<QuestionScreenProps> & Pick<QuestionScreenProps, "question">,
): string {
  const all: QuestionScreenProps = {
    entry,
    round: 1,
    total: 15,
    timeLeftMs: 9000,
    limitMs: 15_000,
    scores: { me: 0, opponent: 0 },
    opponentName: "Bot",
    difficulty: "medium",
    own: NO_ANSWER,
    reveal: null,
    onAnswer: () => undefined,
    onNext: () => undefined,
    ...props,
  };
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="de" messages={de}>
      <QuestionScreen {...all} />
    </NextIntlClientProvider>,
  );
}

describe("QuestionScreen (server render smoke test)", () => {
  test("choice question shows the flag and the localized options", () => {
    const question = duel.questions.find((q) => q.options !== null);
    if (!question?.options) throw new Error("no choice question");
    const html = render({ question: toPublicQuestion(question) });
    expect(html).toContain(`/flags/${question.itemId.toLowerCase()}.svg`);
    expect(html).toContain('alt="Flagge"');
    for (const id of question.options) expect(html).toContain(entry.itemLabel(id, "de"));
  });

  test("type question shows the input", () => {
    const question = newDuel("hard").questions[0];
    if (!question) throw new Error("no type question");
    expect(render({ question: toPublicQuestion(question) })).toContain("Land eintippen");
  });

  test("reveal shows the solution and the next button", () => {
    const closed = localDuelReducer(duel, { type: "tick", now: 15_000 });
    const question = duel.questions[0];
    if (!question) throw new Error("no question");
    const html = render({
      question: toPublicQuestion(question),
      reveal: closed.results[0] ?? null,
    });
    expect(html).toContain(entry.itemLabel(question.itemId, "de"));
    expect(html).toContain("Weiter");
    expect(html).toContain('aria-live="polite"');
  });

  test("bot mode: own result shows right away while the bot is still answering", () => {
    const question = duel.questions[0];
    if (!question?.options) throw new Error("no choice question");
    const wrong = question.options.find((id) => id !== question.itemId) ?? "";
    const html = render({
      question: toPublicQuestion(question),
      own: {
        kind: "judged",
        result: {
          answer: { kind: "choice", itemId: wrong },
          correct: false,
          elapsedMs: 900,
          points: 0,
        },
        solutionId: question.itemId,
      },
    });
    expect(html).toContain("Leider falsch.");
    expect(html).toContain(`Lösung: ${entry.itemLabel(question.itemId, "de")}`);
    expect(html).toContain('data-look="wrong"');
    expect(html).toContain('data-look="solution"');
    expect(html).toContain("Bot antwortet");
    expect(html).not.toContain("Weiter");
  });

  test("online mode: a locked pick shows no correctness before the round closes", () => {
    const question = duel.questions[0];
    if (!question?.options) throw new Error("no choice question");
    const picked = question.options[0] ?? "";
    const html = render({
      question: toPublicQuestion(question),
      own: { kind: "locked", answer: { kind: "choice", itemId: picked } },
    });
    expect(html).toContain('data-look="locked"');
    expect(html).not.toMatch(/data-look="(right|wrong|solution)"/);
    expect(html).not.toContain("Richtig");
    expect(html).not.toContain("Leider");
    expect(html).not.toContain("Lösung");
    expect(html).toContain(`Deine Antwort: ${entry.itemLabel(picked, "de")}`);
  });
});
