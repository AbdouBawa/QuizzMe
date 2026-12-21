// Type-checks every workspace with TypeScript 7 (package alias "typescript-7").
// The plain "typescript" package is TS 6 and only serves tools that load TS as a library.
// Workspaces with a "typegen" script (Next.js) generate their route types first.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(repoRoot, "package.json"));
const tsc7 = join(dirname(require.resolve("typescript-7/package.json")), "bin", "tsc");

/**
 * Runs npm, preferring the npm that started this script (set by `npm run`), else npm on PATH.
 * @param {string[]} args
 * @param {string} cwd
 */
const npm = (args, cwd) => {
  const execPath = process.env.npm_execpath;
  const [cmd, cmdArgs] = execPath ? [process.execPath, [execPath, ...args]] : ["npm", args];
  return spawnSync(cmd, cmdArgs, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
};

/**
 * @param {string} text
 * @returns {unknown}
 */
const parseJson = (text) => JSON.parse(text);

const query = npm(["query", ".workspace"], repoRoot);
if (query.status !== 0) process.exit(1);
// The root tsconfig covers root-level config files and scripts.
const found = /** @type {{ location: string }[]} */ (parseJson(query.stdout));
const workspaces = [repoRoot, ...found.map((ws) => join(repoRoot, ws.location))];

let failed = false;
for (const dir of workspaces) {
  if (!existsSync(join(dir, "tsconfig.json"))) continue;
  const pkg = /** @type {{ name: string, scripts?: Record<string, string> }} */ (
    parseJson(readFileSync(join(dir, "package.json"), "utf8"))
  );
  if (pkg.scripts?.typegen) {
    const typegen = npm(["run", "typegen", "--silent"], dir);
    if (typegen.status !== 0) {
      process.stdout.write(typegen.stdout);
      failed = true;
      continue;
    }
  }
  console.log(`typecheck ${pkg.name}`);
  const result = spawnSync(process.execPath, [tsc7, "-p", join(dir, "tsconfig.json")], {
    cwd: repoRoot,
    stdio: "inherit",
  });
  if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
