import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "scripts",
    environment: "node",
    include: ["**/tests/*.test.ts"],
    // The guard tests start one node process per case.
    testTimeout: 30_000,
  },
});
