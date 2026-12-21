import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "quiz-capitals",
    environment: "node",
    include: ["tests/**/*.test.ts"],
    passWithNoTests: true,
  },
});
