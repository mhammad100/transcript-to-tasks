import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { ExtractionError } from "./errors";
import { groundExtraction } from "./ground";
import { EXTRACTION_INSTRUCTIONS } from "./prompt";
import {
  extractionSchema,
  type ExtractErrorCode,
  type Extraction,
} from "./schema";

export const MODEL = "gpt-5.4-mini";
/** A ceiling, not a target: only generated tokens are billed. Includes reasoning. */
const MAX_OUTPUT_TOKENS = 16_000;
const TIMEOUT_MS = 55_000;

export type Usage = {
  model: string;
  outcome: "completed" | ExtractErrorCode;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
};

const format = zodTextFormat(extractionSchema, "meeting_extraction");

export async function extractFromTranscript(
  transcript: string,
  apiKey: string,
  {
    signal,
    onUsage,
  }: {
    signal?: AbortSignal;
    /** Called for every reply, because unusable ones are billed too. */
    onUsage?: (usage: Usage) => Promise<void>;
  } = {},
): Promise<Extraction> {
  const openai = new OpenAI({ apiKey, timeout: TIMEOUT_MS, maxRetries: 1 });

  let response;
  try {
    response = await openai.responses.create(
      {
        model: MODEL,
        instructions: EXTRACTION_INSTRUCTIONS,
        input: transcript,
        reasoning: { effort: "low" },
        text: { format },
        max_output_tokens: MAX_OUTPUT_TOKENS,
        store: false,
      },
      { signal },
    );
  } catch (error) {
    throw toExtractionError(error);
  }

  let extraction: Extraction | undefined;
  let error: unknown;
  try {
    extraction = readReply(response);
  } catch (cause) {
    error = cause;
  }

  if (response.usage) {
    const { usage } = response;
    await onUsage?.({
      model: MODEL,
      outcome: error instanceof ExtractionError ? error.code : "completed",
      inputTokens: usage.input_tokens,
      cachedInputTokens: usage.input_tokens_details?.cached_tokens ?? 0,
      outputTokens: usage.output_tokens,
      reasoningTokens: usage.output_tokens_details?.reasoning_tokens ?? 0,
    });
  }

  if (!extraction) throw error;
  return groundExtraction(extraction, transcript);
}

function readReply(response: OpenAI.Responses.Response): Extraction {
  if (response.status === "incomplete") {
    throw new ExtractionError(
      response.incomplete_details?.reason === "content_filter"
        ? "refused"
        : "too_complex",
    );
  }

  const refused = response.output.some(
    (item) =>
      item.type === "message" &&
      item.content.some((part) => part.type === "refusal"),
  );
  if (refused) throw new ExtractionError("refused");
  if (response.status !== "completed") throw new ExtractionError("failed");

  return parseOutput(response.output_text);
}

function parseOutput(text: string): Extraction {
  try {
    return extractionSchema.parse(JSON.parse(text));
  } catch (cause) {
    throw new ExtractionError("failed", { cause });
  }
}

function toExtractionError(cause: unknown): ExtractionError {
  if (cause instanceof OpenAI.APIConnectionTimeoutError) {
    return new ExtractionError("timeout", { cause });
  }
  if (
    cause instanceof OpenAI.AuthenticationError ||
    cause instanceof OpenAI.PermissionDeniedError
  ) {
    return new ExtractionError("invalid_key", { cause });
  }
  if (cause instanceof OpenAI.RateLimitError) {
    return new ExtractionError(
      cause.code === "insufficient_quota" ? "quota" : "busy",
      { cause },
    );
  }
  return new ExtractionError("failed", { cause });
}
