// "No loosening" guard: the final, merged ESLint config keeps every guard rule at "error",
// including after eslint-plugin-oxlint (last block) has switched off what oxlint covers.
import oxlint from "eslint-plugin-oxlint";
import tseslint from "typescript-eslint";
import { describe, expect, test } from "vitest";
import { at, configFor, levelOf, severity } from "./lint-helpers";

const COMMON_GUARDS = [
  "no-warning-comments",
  "@typescript-eslint/ban-ts-comment",
  "@typescript-eslint/no-restricted-imports",
  "import-x/no-cycle",
  "import-x/no-relative-packages",
  "max-lines",
  "max-lines-per-function",
  "complexity",
  "check-file/filename-naming-convention",
  "check-file/folder-naming-convention",
];

/** Sample paths per area and the guards that must be "error" there on top of COMMON_GUARDS. */
const AREAS: [path: string, extra: string[]][] = [
  ["packages/quiz-core/src/index.ts", ["no-restricted-syntax", "no-restricted-globals"]],
  ["packages/geo-data/src/index.ts", ["no-restricted-syntax", "no-restricted-globals"]],
  ["packages/quizzes/flags/src/logic/index.ts", ["no-restricted-syntax", "no-restricted-globals"]],
  [
    "packages/quizzes/flags/src/view/index.ts",
    ["no-restricted-syntax", "i18next/no-literal-string"],
  ],
  ["packages/ui/src/theme-provider.tsx", ["no-restricted-syntax", "i18next/no-literal-string"]],
  ["packages/ui/src/theme/colors.ts", ["i18next/no-literal-string"]],
  ["packages/backend/convex/examples.ts", ["no-restricted-syntax", "no-restricted-globals"]],
  [
    "apps/web/src/features/home/home-screen.tsx",
    ["no-restricted-syntax", "i18next/no-literal-string"],
  ],
  ["apps/web/src/app/[locale]/layout.tsx", ["no-restricted-syntax", "i18next/no-literal-string"]],
  ["apps/web/src/convex/client.ts", ["no-restricted-syntax", "i18next/no-literal-string"]],
  ["packages/config/eslint/base.mjs", ["no-restricted-syntax"]],
];

/** Rules oxlint runs instead of ESLint (switched off in ESLint by eslint-plugin-oxlint). */
const oxlintRules = new Set(
  oxlint.buildFromOxlintConfigFile(at(".oxlintrc.json")).flatMap((c) => Object.keys(c.rules ?? {})),
);

const strictErrorRules = [
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
].flatMap((config) =>
  Object.entries(config.rules ?? {})
    .filter(([, entry]: [string, unknown]) => levelOf(entry) === 2)
    .map(([rule]) => rule),
);

describe("final ESLint config", () => {
  test("inline config is off and unused directives are errors", async () => {
    const config = await configFor("packages/quiz-core/src/index.ts");
    expect(config.linterOptions?.noInlineConfig).toBe(true);
    expect([2, "error"]).toContain(config.linterOptions?.reportUnusedDisableDirectives);
  });

  test.each(AREAS)("guard rules are errors for %s", async (path, extra) => {
    const config = await configFor(path);
    for (const rule of [...COMMON_GUARDS, ...extra]) {
      expect({ rule, level: severity(config, rule) }).toEqual({ rule, level: 2 });
    }
  });

  test("guard rules are not handed over to oxlint", () => {
    const guards = [...COMMON_GUARDS, "no-restricted-syntax", "no-restricted-globals"];
    expect(guards.filter((rule) => oxlintRules.has(rule))).toEqual([]);
  });

  test("every strict typescript-eslint error stays on in ESLint or runs in oxlint", async () => {
    const config = await configFor("apps/web/src/features/home/home-screen.tsx");
    const lost = strictErrorRules.filter(
      (rule) => severity(config, rule) !== 2 && !oxlintRules.has(rule),
    );
    expect(lost).toEqual([]);
  });

  test("ban-ts-comment requires a description for @ts-expect-error", async () => {
    const config = await configFor("packages/quiz-core/src/index.ts");
    expect(config.rules?.["@typescript-eslint/ban-ts-comment"]).toEqual([
      2,
      expect.objectContaining({
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-expect-error": "allow-with-description",
      }),
    ]);
  });
});
