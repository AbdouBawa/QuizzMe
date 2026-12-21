// Package boundaries from docs/ARCHITECTURE.md: deliberate violations must fail, allowed code must pass.
import { readFileSync } from "node:fs";
import { ESLint } from "eslint";
import { describe, expect, test } from "vitest";
import { at, lintAs, repoRoot, ruleIds } from "./lint-helpers";

const RESTRICTED = "@typescript-eslint/no-restricted-imports";
const CORE = "packages/quiz-core/src/index.ts";
const FLAGS_LOGIC = "packages/quizzes/flags/src/logic/index.ts";
const GEO = "packages/geo-data/src/index.ts";
const BACKEND = "packages/backend/convex/examples.ts";
const FEATURE = "apps/web/src/features/home/home-screen.tsx";
const LAYOUT = "apps/web/src/app/[locale]/layout.tsx";
const I18N = "apps/web/src/i18n/routing.ts";

const VIOLATIONS: [name: string, path: string, code: string, rule: string][] = [
  [
    "react in quiz-core",
    CORE,
    'import { useState } from "react";\nexport const s = useState;',
    RESTRICTED,
  ],
  [
    "convex in quiz-core",
    CORE,
    'import { query } from "convex/server";\nexport const q = query;',
    RESTRICTED,
  ],
  [
    "next in quiz logic",
    FLAGS_LOGIC,
    'import { notFound } from "next/navigation";\nexport const n = notFound;',
    RESTRICTED,
  ],
  [
    "relative ../view import in quiz logic",
    FLAGS_LOGIC,
    'import { FLAGS_VIEW_QUIZ_ID } from "../view/index";\nexport const v = FLAGS_VIEW_QUIZ_ID;',
    RESTRICTED,
  ],
  [
    "relative ../../src/view import in quiz logic",
    FLAGS_LOGIC,
    'import { FLAGS_VIEW_QUIZ_ID } from "../../src/view";\nexport const v = FLAGS_VIEW_QUIZ_ID;',
    RESTRICTED,
  ],
  [
    "DOM global in quiz logic",
    FLAGS_LOGIC,
    "export const title = String(document.title);",
    "no-restricted-globals",
  ],
  [
    "value import geo-data -> quiz-core",
    GEO,
    'import { QUIZ_CORE_PLACEHOLDER } from "@quizzme/quiz-core";\nexport const id = QUIZ_CORE_PLACEHOLDER;',
    RESTRICTED,
  ],
  [
    "edge quiz-core -> geo-data",
    CORE,
    'import type { GEO_DATA_PLACEHOLDER } from "@quizzme/geo-data";\nexport type G = typeof GEO_DATA_PLACEHOLDER;',
    RESTRICTED,
  ],
  [
    "relative import across packages",
    CORE,
    'import { GEO_DATA_PLACEHOLDER } from "../../geo-data/src/index";\nexport const g = GEO_DATA_PLACEHOLDER;',
    "import-x/no-relative-packages",
  ],
  [
    "/view from backend",
    BACKEND,
    'import { FLAGS_VIEW_QUIZ_ID } from "@quizzme/quiz-flags/view";\nexport const v = FLAGS_VIEW_QUIZ_ID;',
    RESTRICTED,
  ],
  [
    "react in backend",
    BACKEND,
    'import { useState } from "react";\nexport const s = useState;',
    RESTRICTED,
  ],
  [
    "@mui in a feature",
    FEATURE,
    'import Button from "@mui/material/Button";\nexport const B = Button;',
    RESTRICTED,
  ],
  [
    "convex/react in a feature",
    FEATURE,
    'import { useQuery } from "convex/react";\nexport const q = useQuery;',
    RESTRICTED,
  ],
  [
    "backend api outside apps/web/src/convex",
    I18N,
    'import { api } from "@quizzme/backend/convex/_generated/api";\nexport const a = api;',
    RESTRICTED,
  ],
  [
    "cross-feature import (alias)",
    FEATURE,
    'import { Other } from "@/features/other/other-screen";\nexport const O = Other;',
    RESTRICTED,
  ],
  [
    "cross-feature import (relative)",
    FEATURE,
    'import { Other } from "../other/other-screen";\nexport const O = Other;',
    RESTRICTED,
  ],
  [
    "@mui/material in the root layout",
    LAYOUT,
    'import Button from "@mui/material/Button";\nexport const B = Button;',
    RESTRICTED,
  ],
  ["hex color in a feature", FEATURE, 'export const accent = "#0E3B43";', "no-restricted-syntax"],
  [
    "hex color inside a CSS value",
    FEATURE,
    "export const border = `2px solid #fff`;",
    "no-restricted-syntax",
  ],
  [
    "text directly in JSX",
    FEATURE,
    "export const Hello = () => <p>Hallo Welt</p>;",
    "i18next/no-literal-string",
  ],
];

describe("package boundaries", () => {
  test.each(VIOLATIONS)("%s fails", async (_name, path, code, rule) => {
    expect(ruleIds(await lintAs(path, code))).toContain(rule);
  });

  test("type-only import geo-data -> quiz-core passes", async () => {
    const code =
      'import type { QUIZ_CORE_PLACEHOLDER } from "@quizzme/quiz-core";\nexport type CoreId = typeof QUIZ_CORE_PLACEHOLDER;\n';
    expect(await lintAs(GEO, code)).toEqual([]);
  });

  test("quiz tests may import view helpers relatively", async () => {
    const code =
      'import { FLAGS_VIEW_QUIZ_ID } from "../src/view";\nexport const v = FLAGS_VIEW_QUIZ_ID;\n';
    const messages = await lintAs("packages/quizzes/flags/tests/flags-quiz.test.ts", code);
    expect(ruleIds(messages)).not.toContain(RESTRICTED);
  });

  test.each(["packages/ui/src/theme/colors.ts", LAYOUT, BACKEND, FEATURE])(
    "current %s passes (hex in theme, MUI integration in root layout)",
    async (path) => {
      expect(await lintAs(path, readFileSync(at(path), "utf8"))).toEqual([]);
    },
  );

  // Committed fixtures (ignored by the normal lint run) for violations that need real files.
  test.each([
    ["cycle-a.ts", "import-x/no-cycle"],
    ["BadName.ts", "check-file/filename-naming-convention"],
  ])("fixture %s fails with %s", async (file, rule) => {
    const eslint = new ESLint({ cwd: repoRoot, ignore: false });
    const [result] = await eslint.lintFiles([at(`packages/config/tests/fixtures/${file}`)]);
    expect(ruleIds(result?.messages ?? [])).toContain(rule);
  });
});
