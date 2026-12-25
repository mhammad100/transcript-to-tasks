import { refresh } from "next/cache";

export type ActionResult = { error?: string };

export const FAILED = "Something went wrong. Please try again.";

/** Runs a change, then updates the page with the saved data. */
export async function save(
  change: () => Promise<ActionResult | void>,
): Promise<ActionResult> {
  try {
    const result = await change();
    if (result?.error) return result;
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    console.error("[action]", cause instanceof Error ? cause.name : "unknown");
    return { error: FAILED };
  }
  refresh();
  return {};
}
