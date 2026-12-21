import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { getQuizEntry } from "@/features/duel/registry";
import de from "../messages/de.json";

// The locale-aware Link needs the Next runtime; a plain anchor is enough for this test.
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const render = (forfeited: boolean, scores: { me: number; opponent: number }) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="de" messages={de}>
      <ResultScreen
        entry={getQuizEntry("flags")}
        results={[]}
        scores={scores}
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
