import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { NO_BONUS, type Scores } from "@/features/duel/types";
import { getQuizEntry } from "@/quiz/registry";
import de from "../messages/de.json";

// The locale-aware Link needs the Next runtime; a plain anchor is enough for this test.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const render = (forfeited: boolean, scores: Scores, hintBonus = NO_BONUS) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="de" messages={de}>
      <ResultScreen
        entry={getQuizEntry("flags")}
        results={[]}
        scores={scores}
        hintBonus={hintBonus}
        opponentName="Bot"
        forfeited={forfeited}
        onRematch={() => undefined}
      />
    </NextIntlClientProvider>,
  );

test("giving up is a loss marked as given up, even with more points", () => {
  const html = render(true, { me: 900, opponent: 0 });
  expect(html).toContain("Verloren");
  expect(html).toContain("Du hast aufgegeben.");
  expect(html).not.toContain("Gewonnen");
});

test("a normal win is not marked as given up", () => {
  const html = render(false, { me: 900, opponent: 0 });
  expect(html).toContain("Gewonnen");
  expect(html).not.toContain("aufgegeben");
});

test("saved jokers count for the result, and the screen says so", () => {
  const html = render(false, { me: 900, opponent: 950 }, { me: 200, opponent: 100 });
  expect(html).toContain("Gewonnen");
  expect(html).toContain("1100 : 1050");
  // The name stands in Unicode isolates, so an Arabic name cannot reorder the numbers.
  expect(html).toContain("Für gesparte Joker: du +200, \u2068Bot\u2069 +100");
  expect(render(true, { me: 900, opponent: 0 })).not.toContain("gesparte Joker");
});
