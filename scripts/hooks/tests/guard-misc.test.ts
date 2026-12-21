import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { commandsFor, jsonError } from "../post-check.mjs";
import { evaluateStop } from "../stop-check.mjs";
import { projectDir, runGuard } from "./run-guard";

const deps = (changed: string[], testsOk = true) => ({
  changedFiles: () => changed,
  runTests: () => ({ ok: testsOk, output: "boom" }),
});

describe("fail-open", () => {
  test("garbage stdin does not block", () => {
    expect(runGuard("pre", "not json").status).toBe(0);
    expect(runGuard("pre", "{}").status).toBe(0);
    expect(runGuard("stop", { stop_hook_active: true }).status).toBe(0);
  });
});

describe("stop hook", () => {
  test("never loops: stop_hook_active lets Claude stop", () => {
    expect(evaluateStop({ stop_hook_active: true }, deps(["apps/web/a.ts"], false))).toBeNull();
  });
  test("clean tree: nothing to check", () => {
    expect(evaluateStop({}, deps([], false))).toBeNull();
  });
  test("failing tests keep Claude working and mention the helper note", () => {
    const reason = evaluateStop({}, deps(["docs/x.md"], false));
    expect(reason).toContain("Tests sind fehlgeschlagen");
    expect(reason).toContain("Helfer-Agent");
  });
  test("code changed without PROGRESS.md gives a reminder", () => {
    expect(evaluateStop({}, deps(["packages/ui/src/a.ts"]))).toContain("PROGRESS.md");
    expect(evaluateStop({}, deps(["packages/ui/src/a.ts", "docs/PROGRESS.md"]))).toBeNull();
    expect(evaluateStop({}, deps(["docs/x.md"]))).toBeNull();
  });
});

describe("post-edit checks", () => {
  test("code files get oxlint, ESLint and the type check", () => {
    expect(commandsFor("packages/ui/src/a.ts")).toHaveLength(3);
    expect(commandsFor("scripts/x.mjs")).toHaveLength(2);
  });
  test("JSON files must parse; tsconfig (JSONC) and generated files are skipped", () => {
    expect(jsonError("package.json", '{ "name": "x" }')).toBeNull();
    expect(jsonError("package.json", '{ "name": "x", }')).toContain("kein gültiges JSON");
    expect(jsonError(".claude/settings.json", "{")).toContain("JSON");
    expect(jsonError("packages/config/tsconfig.base.json", "{ // comment\n}")).toBeNull();
    expect(jsonError("packages/x/node_modules/y/package.json", "{")).toBeNull();
    expect(jsonError("README.md", "{")).toBeNull();
  });
  test("markdown, generated code and other files", () => {
    expect(commandsFor("docs/A.md")).toHaveLength(1);
    expect(commandsFor("packages/backend/convex/_generated/api.js")).toHaveLength(0);
    expect(commandsFor("package.json")).toHaveLength(0);
  });
});

describe("settings guard", () => {
  const settings = JSON.parse(readFileSync(join(projectDir, ".claude/settings.json"), "utf8")) as {
    hooks: Record<string, { matcher?: string; hooks: { command: string }[] }[]>;
    permissions: Record<string, string[]>;
    env: Record<string, string>;
    autoCompactWindow: number;
  } & Record<string, unknown>;
  const text = readFileSync(join(projectDir, ".claude/settings.json"), "utf8");

  test("hooks for pre, post and stop are wired to the guard script", () => {
    for (const event of ["PreToolUse", "PostToolUse", "Stop"]) {
      const commands = (settings.hooks[event] ?? []).flatMap((g) => g.hooks.map((h) => h.command));
      expect(commands.some((c) => c.includes("scripts/hooks/guard.mjs"))).toBe(true);
    }
    expect(settings.hooks.PreToolUse?.[0]?.matcher).toContain("Bash");
    expect(settings.hooks.PreToolUse?.[0]?.matcher).toContain("Edit");
  });
  test("deny rules exist, allow rules and permission modes do not", () => {
    expect(settings.permissions.deny?.length).toBeGreaterThan(0);
    expect(settings.permissions).not.toHaveProperty("allow");
    expect(settings.permissions).not.toHaveProperty("defaultMode");
    expect(settings).not.toHaveProperty("model");
  });
  test("subagent model and auto-compact window", () => {
    expect(settings.env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("sonnet");
    expect(settings.autoCompactWindow).toBe(233_000);
  });
  test("never the effort variable, the force flag or fable", () => {
    expect(text).not.toMatch(/EFFORT_LEVEL|SUBAGENT_MODEL_FORCE|fable/i);
  });
});
