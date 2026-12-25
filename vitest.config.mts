import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Next.js resolves this marker itself; outside Next.js it always throws.
      "server-only": path("./node_modules/server-only/empty.js"),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/unit/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "eval",
          include: ["tests/eval/**/*.eval.ts"],
          env: loadEnv("development", path("."), "OPENAI_"),
          testTimeout: 60_000,
        },
      },
    ],
  },
});
