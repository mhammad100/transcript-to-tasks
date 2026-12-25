import { defineConfig } from "drizzle-kit";

/** Only generates SQL files. scripts/migrate.mjs applies them. */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
});
