// Build command on Vercel (see apps/web/vercel.json and docs/DEPLOY.md).
// With CONVEX_DEPLOY_KEY: deploys the Convex functions first and builds the web app with the
// matching URL. Without it: builds only the web app, online duels then show "not set up yet".
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hasKey = Boolean(process.env.CONVEX_DEPLOY_KEY);

if (!hasKey) {
  console.warn("CONVEX_DEPLOY_KEY is not set: building without online duels.");
}

const [command, args, cwd] = hasKey
  ? [
      "npx",
      [
        "convex",
        "deploy",
        "--cmd-url-env-var-name",
        "NEXT_PUBLIC_CONVEX_URL",
        "--cmd",
        "npm --prefix ../.. run build",
      ],
      join(repoRoot, "packages", "backend"),
    ]
  : ["npm", ["run", "build"], repoRoot];

const result = spawnSync(command, args, { cwd, stdio: "inherit" });
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
