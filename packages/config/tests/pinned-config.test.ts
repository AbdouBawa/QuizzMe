// Pins the safety net: git hooks, lint-staged, npm scripts, strict TypeScript and the Claude
// guard hooks. The pre-push hook runs these tests, so loosening any of them cannot reach GitHub.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { at } from "./lint-helpers";

const read = (path: string): string => readFileSync(at(path), "utf8");
const parse = (path: string): unknown => JSON.parse(read(path));

/** Non-empty lines without comments. */
const commands = (path: string): string[] =>
  read(path)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));

describe("git hooks (husky)", () => {
  test("pre-commit runs the type check and lint-staged, nothing else", () => {
    expect(commands(".husky/pre-commit")).toEqual(["npm run typecheck", "npx lint-staged"]);
  });

  test("pre-push runs all tests, nothing else", () => {
    expect(commands(".husky/pre-push")).toEqual(["npm test"]);
  });
});

describe("root package.json", () => {
  const pkg = parse("package.json") as {
    scripts: Record<string, string>;
    "lint-staged": Record<string, unknown>;
  };

  test("lint, typecheck and test scripts are unchanged", () => {
    expect(pkg.scripts).toMatchObject({
      lint: "npm run typegen && npm run lint:fast && eslint . --max-warnings 0 && npm run lint:docs",
      "lint:fast": "oxlint --deny-warnings",
      "lint:docs": "markdownlint-cli2 && node scripts/check-doc-links.mjs",
      typecheck: "node scripts/typecheck.mjs",
      test: "vitest run",
      prepare: "husky",
    });
  });

  test("lint-staged lints every staged code file with zero warnings", () => {
    expect(pkg["lint-staged"]).toEqual({
      "*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}": [
        "prettier --write",
        "oxlint --deny-warnings",
        "eslint --max-warnings 0 --no-warn-ignored",
      ],
      "*.{json,md,yml,yaml,css}": "prettier --write --ignore-unknown",
    });
  });
});

describe("TypeScript strictness", () => {
  const STRICT_FLAGS = [
    "strict",
    "noUncheckedIndexedAccess",
    "noImplicitOverride",
    "noFallthroughCasesInSwitch",
    "isolatedModules",
    "verbatimModuleSyntax",
    "forceConsistentCasingInFileNames",
  ];

  test("the shared base keeps every strict flag on", () => {
    const base = parse("packages/config/tsconfig.base.json") as {
      compilerOptions: Record<string, unknown>;
    };
    for (const flag of STRICT_FLAGS) {
      expect({ flag, value: base.compilerOptions[flag] }).toEqual({ flag, value: true });
    }
  });

  test("every tsconfig extends the shared base and switches no strict flag off", () => {
    const files = execFileSync("git", ["ls-files", "*tsconfig*.json"], {
      cwd: at("."),
      encoding: "utf8",
    })
      .split("\n")
      .filter((file) => file !== "" && file !== "packages/config/tsconfig.base.json");
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const config = parse(file) as {
        extends?: string;
        compilerOptions?: Record<string, unknown>;
      };
      expect(config.extends, file).toMatch(/tsconfig\.(base|next)\.json$/);
      for (const flag of STRICT_FLAGS) {
        expect({ file, flag, value: config.compilerOptions?.[flag] }).not.toEqual({
          file,
          flag,
          value: false,
        });
      }
    }
  });
});

describe("Claude guard", () => {
  const settings = parse(".claude/settings.json") as {
    hooks: Record<string, { matcher?: string; hooks: { command: string }[] }[]>;
    permissions: { deny: string[] };
    disableAllHooks?: unknown;
    env?: Record<string, string>;
  };

  test("pre, post and stop hooks run the guard script", () => {
    const guard = (event: string) =>
      (settings.hooks[event] ?? []).flatMap((group) =>
        group.hooks.map((hook) => `${group.matcher ?? "*"} ${hook.command}`),
      );
    expect(guard("PreToolUse")).toEqual([
      'Bash|Edit|Write|MultiEdit|NotebookEdit node "${CLAUDE_PROJECT_DIR}/scripts/hooks/guard.mjs" pre',
    ]);
    expect(guard("PostToolUse")).toEqual([
      'Edit|Write|MultiEdit|NotebookEdit node "${CLAUDE_PROJECT_DIR}/scripts/hooks/guard.mjs" post',
    ]);
    expect(guard("Stop")).toEqual(['* node "${CLAUDE_PROJECT_DIR}/scripts/hooks/guard.mjs" stop']);
    expect(settings.disableAllHooks).toBeUndefined();
  });

  test("no environment variables beyond the subagent model", () => {
    expect(settings.env).toEqual({ CLAUDE_CODE_SUBAGENT_MODEL: "sonnet" });
  });

  test("the deny list keeps its rules", () => {
    expect(settings.permissions.deny).toEqual(
      expect.arrayContaining([
        "Bash(git push --force*)",
        "Bash(git push -f*)",
        "Bash(git commit --no-verify*)",
        "Bash(git commit -n *)",
        "Read(./.env)",
        "Read(./.env.*)",
      ]),
    );
  });
});
