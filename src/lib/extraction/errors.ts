import type { ExtractErrorCode } from "./schema";

const ERRORS: Record<ExtractErrorCode, { status: number; message: string }> = {
  invalid_input: {
    status: 400,
    message: "Please enter a meeting transcript.",
  },
  not_configured: {
    status: 500,
    message:
      "The AI service is not set up correctly. Check the server's OpenAI API key.",
  },
  busy: {
    status: 503,
    message: "The AI service is busy right now. Please try again in a moment.",
  },
  quota: {
    status: 503,
    message: "The AI service has reached its usage limit. Check the OpenAI account's billing.",
  },
  timeout: {
    status: 504,
    message: "Processing took too long. Please try again.",
  },
  refused: {
    status: 422,
    message: "The AI service declined to process this text.",
  },
  too_complex: {
    status: 422,
    message:
      "This transcript has too much to process at once. Try splitting it into parts.",
  },
  storage: {
    status: 503,
    message: "We couldn't reach the database. Please try again in a moment.",
  },
  failed: {
    status: 502,
    message: "Something went wrong while processing the transcript. Please try again.",
  },
};

export class ExtractionError extends Error {
  readonly status: number;

  constructor(
    readonly code: ExtractErrorCode,
    options?: { message?: string; cause?: unknown },
  ) {
    super(options?.message ?? ERRORS[code].message, { cause: options?.cause });
    this.name = "ExtractionError";
    this.status = ERRORS[code].status;
  }
}
