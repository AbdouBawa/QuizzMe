import { defineConfig } from "vitest/config";

// convex-test needs the edge-runtime environment and must be inlined (see docs.convex.dev/testing/convex-test).
export default defineConfig({
  test: {
    name: "backend",
    environment: "edge-runtime",
    server: { deps: { inline: ["convex-test"] } },
  },
});
