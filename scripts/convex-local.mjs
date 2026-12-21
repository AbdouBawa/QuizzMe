// Runs the Convex CLI against a local, account-free backend.
// HOME points into the gitignored .local/ folder so that the Convex binary (~170 MB)
// and its config never land outside the repo. Usage: node scripts/convex-local.mjs <convex args>
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = join(repoRoot, "packages", "backend");
const convexHome = join(repoRoot, ".local", "convex-home");
mkdirSync(convexHome, { recursive: true });

const require = createRequire(join(backendDir, "package.json"));
const convexBin = join(dirname(require.resolve("convex/package.json")), "bin", "main.js");

const child = spawn(process.execPath, [convexBin, ...process.argv.slice(2)], {
  cwd: backendDir,
  stdio: "inherit",
  env: { ...process.env, HOME: convexHome, CONVEX_AGENT_MODE: "anonymous" },
});
child.on("exit", (code, signal) => {
  process.exit(signal ? 1 : (code ?? 1));
});
