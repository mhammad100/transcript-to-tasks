import pg from "pg";

import { connectionConfig } from "../src/db/connection.mjs";
import { costOf } from "../src/lib/extraction/prices.mjs";

const KEYS = { server: "App's key", own: "Visitors' keys" };

try {
  const pool = new pg.Pool({ ...connectionConfig("DATABASE_URL"), max: 1 });
  try {
    const { rows } = await pool.query(`
      select
        to_char(created_at at time zone 'UTC', 'YYYY-MM') as month,
        key_source as "keySource",
        model,
        count(*)::int as requests,
        sum(input_tokens)::float8 as "inputTokens",
        sum(cached_input_tokens)::float8 as "cachedInputTokens",
        sum(output_tokens)::float8 as "outputTokens",
        sum(reasoning_tokens)::float8 as "reasoningTokens"
      from ai_usage
      group by 1, 2, 3
      order by 1 desc, 2 desc, 3
    `);
    if (rows.length === 0)
      console.log("No AI requests have been recorded yet.");
    else {
      console.table(
        rows.map((row) => ({
          Month: row.month,
          "Paid by": KEYS[row.keySource] ?? row.keySource,
          Model: row.model,
          Requests: row.requests,
          Input: row.inputTokens,
          "of which cached": row.cachedInputTokens,
          Output: row.outputTokens,
          "of which reasoning": row.reasoningTokens,
          "Cost (USD)": costOf(row)?.toFixed(4) ?? "no price set",
        })),
      );
      console.log("An estimate. Your OpenAI dashboard has the final amount.");
    }
  } finally {
    await pool.end();
  }
} catch (error) {
  console.error(
    error.code === "42P01"
      ? "The usage table does not exist yet. Run: npm run db:migrate"
      : `Could not read usage: ${error.message}`,
  );
  process.exitCode = 1;
}
