/**
 * US dollars per million tokens, standard processing. Checked 25 December 2026:
 * https://developers.openai.com/api/docs/pricing
 */
const PRICES = {
  "gpt-5.4-mini": { input: 0.75, cachedInput: 0.075, output: 4.5 },
};

/**
 * Cached tokens are part of the input, and reasoning tokens are part of the output.
 *
 * @param {{ model: string, inputTokens: number, cachedInputTokens: number, outputTokens: number }} usage
 * @returns {number | undefined} Dollars, or undefined if the model has no price here.
 */
export function costOf({
  model,
  inputTokens,
  cachedInputTokens,
  outputTokens,
}) {
  if (!Object.hasOwn(PRICES, model)) return undefined;
  const price = PRICES[/** @type {keyof typeof PRICES} */ (model)];
  return (
    ((inputTokens - cachedInputTokens) * price.input +
      cachedInputTokens * price.cachedInput +
      outputTokens * price.output) /
    1_000_000
  );
}
