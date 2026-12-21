import { spawnSync } from "node:child_process";
import { join } from "node:path";

const guard = join(import.meta.dirname, "..", "guard.mjs");
export const projectDir = join(import.meta.dirname, "..", "..", "..");

export interface GuardResult {
  status: number | null;
  stderr: string;
}

/** Runs scripts/hooks/guard.mjs the way Claude Code does: hook JSON on stdin. */
export function runGuard(mode: "pre" | "post" | "stop", input: unknown): GuardResult {
  const run = spawnSync("node", [guard, mode], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    encoding: "utf8",
  });
  return { status: run.status, stderr: run.stderr };
}

export const bash = (command: string) =>
  runGuard("pre", { tool_name: "Bash", tool_input: { command } });

export const write = (file: string, content: string) =>
  runGuard("pre", {
    tool_name: "Write",
    tool_input: { file_path: join(projectDir, file), content },
  });

export const edit = (file: string, newString: string) =>
  runGuard("pre", {
    tool_name: "Edit",
    tool_input: { file_path: join(projectDir, file), old_string: "x", new_string: newString },
  });
