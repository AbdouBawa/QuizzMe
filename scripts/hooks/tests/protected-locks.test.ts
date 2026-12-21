// Edit/Write on protected config files: loosening is blocked, tightening passes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { projectDir, runGuard, write } from "./run-guard";

const read = (file: string) => readFileSync(join(projectDir, file), "utf8");

/** An Edit the way Claude Code sends it: a real old_string of the current file. */
const editFile = (file: string, oldString: string, newString: string) => {
  expect(read(file)).toContain(oldString);
  return runGuard("pre", {
    tool_name: "Edit",
    tool_input: { file_path: join(projectDir, file), old_string: oldString, new_string: newString },
  });
};

const BASE = "packages/config/eslint/base.mjs";
const TSBASE = "packages/config/tsconfig.base.json";
const SETTINGS = ".claude/settings.json";
const RELATIVE_RULE = '"import-x/no-relative-packages": "error",';
const STRICT = '"noUncheckedIndexedAccess": true,';
const DENY = '"Read(./.env)",';

const LOOSENING: [name: string, file: string, oldString: string, newString: string][] = [
  ["rule to off", BASE, RELATIVE_RULE, '"import-x/no-relative-packages": "off",'],
  ["rule to warn", BASE, RELATIVE_RULE, '"import-x/no-relative-packages": "warn",'],
  ["rule to severity 0", BASE, RELATIVE_RULE, '"import-x/no-relative-packages": 0,'],
  ["rule removed", BASE, RELATIVE_RULE, ""],
  [
    "unused directives not reported",
    BASE,
    'reportUnusedDisableDirectives: /** @type {const} */ ("error")',
    "reportUnusedDisableDirectives: false",
  ],
  ["inline config allowed", BASE, "noInlineConfig: true", "noInlineConfig: false"],
  ["ignore everything", BASE, "  return [\n", "  return [\n    { ignores: ['**/*'] },\n"],
  [
    "new entry in an existing ignore list",
    ".oxlintrc.json",
    '"docs/prototype/**",',
    '"docs/prototype/**",\n    "apps/**",',
  ],
  ["oxlint category off", ".oxlintrc.json", '"correctness": "error"', '"correctness": "off"'],
  ["markdown rule off", ".markdownlint-cli2.jsonc", '"default": true,', '"default": false,'],
  ["strict option false", TSBASE, STRICT, '"noUncheckedIndexedAccess": false,'],
  ["strict option removed", TSBASE, STRICT, ""],
  ["husky pre-commit exits early", ".husky/pre-commit", "npm run typecheck", "exit 0"],
  ["husky npm line commented out", ".husky/pre-push", "npm test", "# npm test"],
  ["husky failure ignored", ".husky/pre-push", "npm test", "npm test || true"],
  ["settings hooks emptied", SETTINGS, '"PreToolUse": [', '"Ignored": ['],
  ["settings deny rule removed", SETTINGS, DENY, ""],
  ["settings allow rule", SETTINGS, '"deny": [', '"allow": ["Bash(*)"],\n    "deny": ['],
  [
    "settings default mode",
    SETTINGS,
    '"deny": [',
    '"defaultMode": "bypassPermissions",\n    "deny": [',
  ],
  ["settings all hooks off", SETTINGS, '"hooks": {', '"disableAllHooks": true,\n  "hooks": {'],
];

const TIGHTENING: [name: string, file: string, oldString: string, newString: string][] = [
  ["new error rule", BASE, RELATIVE_RULE, `${RELATIVE_RULE}\n  "no-console": "error",`],
  [
    "new oxlint category",
    ".oxlintrc.json",
    '"suspicious": "error"',
    '"suspicious": "error",\n    "perf": "error"',
  ],
  ["new strict option", TSBASE, STRICT, `${STRICT}\n    "exactOptionalPropertyTypes": true,`],
  ["new husky step", ".husky/pre-push", "npm test", "npm test\nnpm run lint"],
  ["new deny rule", SETTINGS, DENY, `${DENY}\n      "Bash(rm -rf *)",`],
  [
    "new boundary block",
    "packages/config/eslint/boundaries.mjs",
    "  return [\n",
    '  return [\n    {\n      name: "quizzme/boundaries/extra",\n      files: ["packages/extra/**"],\n      rules: restrictedImports({ bans: CONVEX }),\n    },\n',
  ],
  [
    "comment change in a guard file",
    "scripts/hooks/guard.mjs",
    "// Entry point",
    "// Main entry point",
  ],
];

describe("protected config: loosening is blocked", () => {
  test.each(LOOSENING)("%s", (_name, file, oldString, newString) => {
    const result = editFile(file, oldString, newString);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Rückfrage");
  });

  test("Write replacing a protected file", () => {
    expect(write(".husky/pre-commit", "exit 0\n").status).toBe(2);
    expect(write(SETTINGS, "{}").status).toBe(2);
    expect(write(SETTINGS, "{ not json").status).toBe(2);
    expect(write("scripts/hooks/guard.mjs", "process.exit(0);\n").status).toBe(2);
    expect(write("packages/quiz-core/tsconfig.json", '{ "include": ["src"] }').status).toBe(2);
    expect(write(".npmrc", "legacy-peer-deps=true\n").status).toBe(2);
    expect(write(".Husky/pre-commit", "exit 0\n").status).toBe(2);
  });

  test("new environment variables in the settings", () => {
    const env = '"CLAUDE_CODE_SUBAGENT_MODEL": "sonnet"';
    const result = editFile(SETTINGS, env, `${env},\n    "HUSKY": "0"`);
    expect(result.status).toBe(2);
  });

  test("MultiEdit on a protected file", () => {
    const result = runGuard("pre", {
      tool_name: "MultiEdit",
      tool_input: {
        file_path: join(projectDir, BASE),
        edits: [
          { old_string: RELATIVE_RULE, new_string: '"import-x/no-relative-packages": "off",' },
        ],
      },
    });
    expect(result.status).toBe(2);
  });
});

describe("protected config: tightening passes", () => {
  test.each(TIGHTENING)("%s", (_name, file, oldString, newString) => {
    expect(editFile(file, oldString, newString).status).toBe(0);
  });

  test("rewriting a file with its own content passes", () => {
    for (const file of [BASE, TSBASE, SETTINGS, ".oxlintrc.json", ".husky/pre-commit"]) {
      expect(write(file, read(file)).status).toBe(0);
    }
  });

  test("the hook tests may hold loosening text as fixtures", () => {
    expect(write("scripts/hooks/tests/x.test.ts", 'const s = "process.exit(0)";\n').status).toBe(0);
  });
});
