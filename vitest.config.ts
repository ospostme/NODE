import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Run tests sequentially within each file — easier to follow in Overseer dock
    pool: "forks",
    coverage: {
      // @vitest/coverage-v8: uses Node.js built-in V8 instrumentation
      // No separate tool needed — lcov.info is written directly
      provider: "v8",
      reporter: ["lcov", "text", "html"],
      reportsDirectory: "./coverage", // → coverage/lcov.info for crazy-coverage.nvim
      include: ["src/**/*.ts"],
      exclude: ["src/__tests__/**", "src/index.ts"],
    },
  },
});
