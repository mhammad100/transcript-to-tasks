import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { ExtractionError } from "./errors";
import { groundExtraction } from "./ground";
import { EXTRACTION_INSTRUCTIONS } from "./prompt";
import { extractionSchema, type Extraction } from "./schema";

const MODEL = "gpt-5.4-mini";
/** A ceiling, not a target: only generated tokens are billed. Includes reasoning. */
const MAX_OUTPUT_TOKENS = 16_000;
const TIMEOUT_MS = 55_000;

const format = zodTextFormat(extractionSchema, "meeting_extraction");

let client: OpenAI | undefined;

function getClient() {
  if (!process.env.OPENAI_API_KEY) throw new ExtractionError("not_configured");
  return (client ??= new OpenAI({ timeout: TIMEOUT_MS, maxRetries: 1 }));
}

export async function extractFromTranscript(
  transcript: string,
  signal?: AbortSignal,
): Promise<Extraction> {
  const openai = getClient();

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

  return groundExtraction(parseOutput(response.output_text), transcript);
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
    return new ExtractionError("not_configured", { cause });
  }
  if (cause instanceof OpenAI.RateLimitError) {
    return new ExtractionError(
      cause.code === "insufficient_quota" ? "quota" : "busy",
      { cause },
    );
  }
  return new ExtractionError("failed", { cause });
}
