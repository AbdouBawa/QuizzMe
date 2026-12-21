import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "config",
    environment: "node",
    // Each test builds a type-aware ESLint instance; that takes a few seconds.
    testTimeout: 60_000,
  },
});
