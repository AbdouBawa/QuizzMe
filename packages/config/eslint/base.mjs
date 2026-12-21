// Language-wide rules: type-aware TypeScript, no inline lint config, size limits, file names, colors.
import checkFile from "eslint-plugin-check-file";
import { importX } from "eslint-plugin-import-x";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import tseslint from "typescript-eslint";

const HEX = "([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})";
/** Hex colors as a whole string ("#fff") or inside a CSS value ("2px solid #fff"). */
export const HEX_COLOR_PATTERN = `(^|[\\s(,:])#${HEX}($|[\\s),;])`;
const HEX_MESSAGE = "Colors come only from the theme (packages/ui/src/theme).";

/**
 * Comment markers that switch linting off. ESLint ignores its own directives (noInlineConfig),
 * oxlint does not, so every marker is an error.
 */
export const BANNED_COMMENT_TERMS = [
  "eslint-disable",
  "eslint-enable",
  "oxlint-disable",
  "oxlint-enable",
];

/** Guard rules that must stay "error" in the final config (checked by tests/eslint-config.test.ts). */
/** @type {import("eslint").Linter.RulesRecord} */
export const guardRules = {
  "@typescript-eslint/ban-ts-comment": [
    "error",
    {
      "ts-check": false,
      "ts-expect-error": "allow-with-description",
      "ts-ignore": true,
      "ts-nocheck": true,
      minimumDescriptionLength: 10,
    },
  ],
  "no-warning-comments": ["error", { terms: BANNED_COMMENT_TERMS, location: "anywhere" }],
  "max-lines": ["error", { max: 250, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": ["error", { max: 80, skipBlankLines: true, skipComments: true }],
  complexity: ["error", 12],
  "import-x/no-cycle": ["error", { ignoreExternal: false }],
  "import-x/no-relative-packages": "error",
};

/** @param {string} rootDir */
export function baseConfigs(rootDir) {
  return [
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    {
      name: "quizzme/base",
      linterOptions: {
        noInlineConfig: true,
        reportUnusedDisableDirectives: /** @type {const} */ ("error"),
      },
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir: rootDir },
      },
      plugins: { "import-x": importX, "check-file": checkFile },
      settings: {
        "import-x/extensions": importX.flatConfigs.typescript.settings?.["import-x/extensions"],
        "import-x/parsers": importX.flatConfigs.typescript.settings?.["import-x/parsers"],
        "import-x/resolver-next": [createTypeScriptImportResolver({ alwaysTryTypes: true })],
      },
      rules: /** @type {import("eslint").Linter.RulesRecord} */ ({
        ...guardRules,
        "no-restricted-syntax": [
          "error",
          { selector: `Literal[value=/${HEX_COLOR_PATTERN}/]`, message: HEX_MESSAGE },
          { selector: `TemplateElement[value.raw=/${HEX_COLOR_PATTERN}/]`, message: HEX_MESSAGE },
        ],
        "check-file/filename-naming-convention": [
          "error",
          { "**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}": "KEBAB_CASE" },
          { ignoreMiddleExtensions: true },
        ],
        "check-file/folder-naming-convention": ["error", { "**/": "KEBAB_CASE" }],
      }),
    },
    {
      // Next.js App Router folders use [param] and (group) names (Next convention).
      name: "quizzme/base/next-app-folders",
      files: ["apps/web/src/app/**"],
      rules: /** @type {import("eslint").Linter.RulesRecord} */ ({
        "check-file/folder-naming-convention": ["error", { "**/": "NEXT_JS_APP_ROUTER_CASE" }],
      }),
    },
    {
      // Colors are defined only in the theme.
      name: "quizzme/base/theme-colors",
      files: ["packages/ui/src/theme/**"],
      rules: { "no-restricted-syntax": /** @type {const} */ ("off") },
    },
  ];
}
