import { defineConfig } from "vitest/config";

// One test run for the whole monorepo; every package with tests keeps its own vitest.config.ts.
export default defineConfig({
  test: {
    projects: [
      "apps/*/vitest.config.ts",
      "packages/*/vitest.config.ts",
      "packages/quizzes/*/vitest.config.ts",
      "scripts/vitest.config.ts",
    ],
  },
});
