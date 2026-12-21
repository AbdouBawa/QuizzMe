// Rendering in a simulated browser (jsdom) for tests that click and type.
// Test files using this start with the comment `@vitest-environment jsdom`.
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import de from "../messages/de.json";

/** Renders with the German messages. */
export function renderGerman(children: ReactNode) {
  return render(
    <NextIntlClientProvider locale="de" messages={de}>
      {children}
    </NextIntlClientProvider>,
  );
}
