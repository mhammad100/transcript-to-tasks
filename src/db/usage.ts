import "server-only";

import { count, eq, sum } from "drizzle-orm";

import type { Usage } from "@/lib/extraction/extract";
import { costOf } from "@/lib/extraction/prices.mjs";

import type { Database } from "./client";
import { aiUsage } from "./schema";

export async function saveUsage(
  db: Database,
  usage: Usage & { keySource: "own" | "server"; keyFingerprint?: string },
) {
  await db.insert(aiUsage).values(usage);
}

export type Spending = { requests: number; dollars: number };

/** Everything spent with one visitor's key. Undefined if a price is unknown. */
export async function getSpending(
  db: Database,
  keyFingerprint: string,
): Promise<Spending | undefined> {
  const rows = await db
    .select({
      model: aiUsage.model,
      requests: count(),
      inputTokens: sum(aiUsage.inputTokens).mapWith(Number),
      cachedInputTokens: sum(aiUsage.cachedInputTokens).mapWith(Number),
      outputTokens: sum(aiUsage.outputTokens).mapWith(Number),
    })
    .from(aiUsage)
    .where(eq(aiUsage.keyFingerprint, keyFingerprint))
    .groupBy(aiUsage.model);

  const total: Spending = { requests: 0, dollars: 0 };
  for (const row of rows) {
    const cost = costOf(row);
    if (cost === undefined) return undefined;
    total.requests += row.requests;
    total.dollars += cost;
  }
  return total;
}
