import { getDb } from "@/db/client";
import { assertDatabaseReady, createProjectFromMeeting } from "@/db/projects";
import { ExtractionError } from "@/lib/extraction/errors";
import { extractFromTranscript } from "@/lib/extraction/extract";
import { getApiKey } from "@/lib/api-key";
import {
  meetingRequestSchema,
  type ExtractErrorBody,
} from "@/lib/extraction/schema";

/** Covers one 55-second attempt plus one retry. */
export const maxDuration = 120;

/** Processes a transcript and saves the result as a new project. */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const input = meetingRequestSchema.safeParse(body);
    if (!input.success) {
      const isObject = typeof body === "object" && body !== null;
      throw new ExtractionError("invalid_input", {
        message: isObject ? input.error.issues[0]?.message : undefined,
      });
    }
    const { transcript, projectName } = input.data;

    const apiKey = await getApiKey();
    if (!apiKey) throw new ExtractionError("missing_key");

    // Checked first so that a database outage does not cost any tokens.
    await storage(() => assertDatabaseReady(getDb()));
    const extraction = await extractFromTranscript(
      transcript,
      apiKey,
      request.signal,
    );
    request.signal.throwIfAborted();

    const projectId = await storage(() =>
      createProjectFromMeeting(getDb(), projectName, transcript, extraction),
    );
    return Response.json({ projectId }, { status: 201 });
  } catch (cause) {
    const error =
      cause instanceof ExtractionError
        ? cause
        : new ExtractionError("failed", { cause });

    if (error.status >= 500 && !request.signal.aborted) {
      console.error(`[meetings] ${error.code} (cause: ${describe(error.cause)})`);
    }

    return Response.json(
      {
        error: { code: error.code, message: error.message },
      } satisfies ExtractErrorBody,
      { status: error.status },
    );
  }
}

async function storage<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (cause) {
    throw new ExtractionError("storage", { cause });
  }
}

/** Error messages can quote the transcript, which may be confidential: log only the type. */
function describe(cause: unknown): string {
  if (!(cause instanceof Error)) return "none";
  const source = cause.cause instanceof Error ? cause.cause : cause;
  const code = "code" in source && source.code ? ` ${source.code}` : "";
  return `${source.name}${code}`;
}
