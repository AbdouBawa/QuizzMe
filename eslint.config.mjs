// Baseline ESLint 9 flat config (T1). The full rule set (strictTypeChecked, package boundaries,
// noInlineConfig, i18n literals, …) follows in T2.
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// eslint-config-next ships configs meant for a Next.js project root. basePath scopes all of them
// (rules, file globs and its .next ignores) to the web app.
const nextConfigs = [...nextCoreWebVitals, ...nextTypescript].map((config) => ({
  ...config,
  basePath: "apps/web",
}));

export default defineConfig(
  globalIgnores([
    "**/.next/**",
    "**/.convex/**",
    ".local/**",
    "**/_generated/**",
    "**/next-env.d.ts",
    "docs/prototype/**",
  ]),
  tseslint.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  nextConfigs,
  {
    basePath: "apps/web",
    settings: { next: { rootDir: "apps/web/" } },
  },
);
