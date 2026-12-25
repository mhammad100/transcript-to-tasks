import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";

import { connectionConfig } from "./connection.mjs";
import * as schema from "./schema";

/** Driver-independent, so tests can use an in-process Postgres. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

// Kept on globalThis so hot reloads in development reuse the same connections.
const cache = globalThis as typeof globalThis & { __db?: Database };

export function getDb(): Database {
  if (!cache.__db) {
    const pool = new Pool({ ...connectionConfig("DATABASE_URL"), max: 5 });
    // Without a listener, a dropped idle connection would crash the server.
    pool.on("error", (error) => console.error(`[db] ${error.message}`));
    cache.__db = drizzle(pool, { schema, casing: "snake_case" });
  }
  return cache.__db;
}
