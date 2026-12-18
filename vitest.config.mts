import { defineConfig } from "vitest/config";
import { config } from "dotenv";
import path from "node:path";

// Integration tests talk to the Neon "test" branch, never to main.
config({ path: ".env.test.local", override: true });

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      "server-only": path.resolve(import.meta.dirname, "tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
