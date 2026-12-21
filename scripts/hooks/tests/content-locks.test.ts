import { describe, expect, test } from "vitest";
import { edit, write } from "./run-guard";

const COMMENT_WORDS = [
  "/* eslint-disable */",
  "// eslint-disable-next-line no-console",
  "// oxlint-disable-next-line",
  "// @ts-ignore",
  "// @ts-nocheck",
  "// @ts-expect-error",
  "// @ts-expect-error: too short",
];
const LOOSENING = [
  "noInlineConfig: false",
  '"noInlineConfig": false',
  "typescript: { ignoreBuildErrors: true }",
  "eslint: { ignoreDuringBuilds: true }",
  '"strict": false',
  "strict: false",
];

describe("content locks", () => {
  test.each([...COMMENT_WORDS, ...LOOSENING])("blocks Write of: %s", (text) => {
    const result = write("packages/ui/src/x.ts", `const a = 1;\n${text}\n`);
    expect(result.status).toBe(2);
  });

  test("blocks Edit (new_string) and MultiEdit edits", () => {
    expect(edit("apps/web/src/a.ts", "// @ts-ignore").status).toBe(2);
  });

  test("allows a long description after the expect-error directive", () => {
    expect(
      write("packages/ui/src/x.ts", "// @ts-expect-error: the third-party type is wrong here\n")
        .status,
    ).toBe(0);
  });

  test("allows normal code", () => {
    expect(write("packages/ui/src/x.ts", '"strict": true, noInlineConfig: true').status).toBe(0);
  });

  test("docs, generated code and the hook sources are exempt from everything", () => {
    expect(write("docs/x.md", "eslint-disable and strict: false").status).toBe(0);
    expect(write("packages/backend/convex/_generated/x.js", "/* eslint-disable */").status).toBe(0);
    expect(write("scripts/hooks/tests/y.ts", "// @ts-ignore\nstrict: false").status).toBe(0);
  });

  test("config tests and base.mjs are exempt only from the comment words", () => {
    for (const file of ["packages/config/tests/t.test.ts", "packages/config/eslint/base.mjs"]) {
      expect(write(file, "const word = 'eslint-disable';").status).toBe(0);
      expect(write(file, "const word = '@ts-ignore';").status).toBe(0);
      expect(write(file, "noInlineConfig: false").status).toBe(2);
      expect(write(file, "ignoreBuildErrors: true").status).toBe(2);
      expect(write(file, "ignoreDuringBuilds: true").status).toBe(2);
      expect(write(file, '"strict": false').status).toBe(2);
    }
  });
});
