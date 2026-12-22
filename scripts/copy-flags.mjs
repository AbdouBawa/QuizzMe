// Copies the flag SVGs (flag-icons, MIT) into apps/web/public: /flags/<code>.svg for local games
// and /fa/<asset>.svg with opaque names and neutral content for online duels (ADR-0015).
// Only the countries of the quizzes (convex/assets.ts); both folders are emptied first.
// Runs before `dev` and `build` of the web app; both folders are generated and git-ignored.
import { copyFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeNeutralFlags } from "./neutral-svg.mjs";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
// flag-icons is a dependency of the flags quiz package, so resolve it from there.
const require = createRequire(join(rootDir, "packages/quizzes/flags/package.json"));
const source = join(dirname(require.resolve("flag-icons/package.json")), "flags/4x3");
const publicDir = join(rootDir, "apps/web/public");

const ENTRY = /^\s+([A-Z]{2}): "([A-Za-z0-9_-]{12})",$/gm;
const assets = readFileSync(join(rootDir, "packages/backend/convex/assets.ts"), "utf8");
/** @type {[string, string][]} */
const entries = [...assets.matchAll(ENTRY)].map(([, code = "", asset = ""]) => [code, asset]);
if (entries.length === 0) throw new Error("No flag assets found in convex/assets.ts");

const plainDir = join(publicDir, "flags");
const neutralDir = join(publicDir, "fa");
for (const dir of [plainDir, neutralDir]) rmSync(dir, { recursive: true, force: true });
mkdirSync(plainDir, { recursive: true });
for (const [code] of entries) {
  const file = `${code.toLowerCase()}.svg`;
  copyFileSync(join(source, file), join(plainDir, file));
}
writeNeutralFlags(entries, source, neutralDir);
