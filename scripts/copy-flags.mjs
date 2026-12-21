// Copies the flag SVGs (flag-icons, MIT) into apps/web/public/flags, served as /flags/<code>.svg.
// Runs before `dev` and `build` of the web app; the target folder is generated and git-ignored.
import { cpSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
// flag-icons is a dependency of the flags quiz package, so resolve it from there.
const require = createRequire(join(rootDir, "packages/quizzes/flags/package.json"));
const source = join(dirname(require.resolve("flag-icons/package.json")), "flags/4x3");
const target = join(rootDir, "apps/web/public/flags");

mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true });
