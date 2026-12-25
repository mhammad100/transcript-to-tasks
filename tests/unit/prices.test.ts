import { expect, test } from "vitest";

import { costOf } from "@/lib/extraction/prices.mjs";

const usage = {
  inputTokens: 1_000_000,
  cachedInputTokens: 400_000,
  outputTokens: 100_000,
};

test("charges cached input at its own rate", () => {
  // 0.6M at $0.75, 0.4M at $0.075 and 0.1M at $4.50.
  expect(costOf({ model: "gpt-5.4-mini", ...usage })).toBeCloseTo(0.93);
});

test("does not guess the price of an unknown model", () => {
  expect(costOf({ model: "other", ...usage })).toBeUndefined();
});
