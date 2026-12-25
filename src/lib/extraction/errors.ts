import type { ExtractErrorCode } from "./schema";

const ERRORS: Record<ExtractErrorCode, { status: number; message: string }> = {
  invalid_input: {
    status: 400,
    message: "Please enter a meeting transcript.",
  },
  missing_key: {
    status: 401,
    message: "Add your OpenAI API key in Settings to continue.",
  },
  invalid_key: {
    status: 401,
    message: "OpenAI didn't accept the API key. Check it in Settings.",
  },
  invalid_server_key: {
    status: 503,
    message: "This app can't reach the AI service right now. Please try again later.",
  },
  busy: {
    status: 503,
    message: "The AI service is busy right now. Please try again in a moment.",
  },
  quota: {
    status: 503,
    message: "This OpenAI account has no credit left. Check its billing page.",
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
    message: "We couldn't save your project. Please try again in a moment.",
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
