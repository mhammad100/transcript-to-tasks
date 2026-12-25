import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

import { connectionConfig } from "../src/db/connection.mjs";

try {
  // Migrations need the session-mode connection, not the transaction pooler.
  const pool = new pg.Pool({ ...connectionConfig("DIRECT_URL"), max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
    console.log("Database is up to date.");
  } finally {
    await pool.end();
  }
} catch (error) {
  const cause = error.cause ?? error;
  console.error(`Migration failed: ${cause.message}`);
  process.exitCode = 1;
}
