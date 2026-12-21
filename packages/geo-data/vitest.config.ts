import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "geo-data",
    environment: "node",
    include: ["tests/**/*.test.ts"],
    passWithNoTests: true,
  },
});
