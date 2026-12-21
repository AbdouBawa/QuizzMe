// Every way to switch linting or type checking off inside a file must fail the lint run.
import { describe, expect, test } from "vitest";
import { lintAs, ruleIds } from "./lint-helpers";

const FILE = "packages/quiz-core/src/index.ts";
const BODY = 'export const QUIZ_CORE_PLACEHOLDER = "quiz-core" as const;\n';

const FORBIDDEN: [comment: string, rule: string][] = [
  ["/* eslint-disable */", "no-warning-comments"],
  ["// eslint-disable-next-line no-console", "no-warning-comments"],
  ["/* eslint-enable */", "no-warning-comments"],
  ["/* oxlint-disable */", "no-warning-comments"],
  ["// oxlint-disable-next-line no-console", "no-warning-comments"],
  ["// @ts-ignore", "@typescript-eslint/ban-ts-comment"],
  ["// @ts-nocheck", "@typescript-eslint/ban-ts-comment"],
  ["// @ts-expect-error", "@typescript-eslint/ban-ts-comment"],
];

describe("disable comments", () => {
  test.each(FORBIDDEN)("%s fails with %s", async (comment, rule) => {
    const messages = await lintAs(FILE, `${comment}\n${BODY}`);
    expect(ruleIds(messages)).toContain(rule);
    expect(messages.some((message) => message.severity === 2)).toBe(true);
  });

  test("ESLint directives are ignored (noInlineConfig) and reported", async () => {
    const code = `/* eslint-disable no-restricted-globals */\nexport const t = String(document.title);\n`;
    const messages = await lintAs("packages/quizzes/flags/src/logic/index.ts", code);
    expect(ruleIds(messages)).toContain("no-restricted-globals");
  });

  test("@ts-expect-error with a reason passes", async () => {
    const code = `// @ts-expect-error: deliberate type mismatch for this test\n${BODY}`;
    expect(await lintAs(FILE, code)).toEqual([]);
  });

  test("the unchanged file passes", async () => {
    expect(await lintAs(FILE, BODY)).toEqual([]);
  });
});
