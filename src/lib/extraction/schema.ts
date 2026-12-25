import { z } from "zod";

/** Roughly a three-hour meeting. Bounds the cost of a single request. */
export const MAX_TRANSCRIPT_CHARS = 200_000;

export const projectNameSchema = z
  .string()
  .trim()
  .min(1, "Please enter a project name.")
  .max(80, "Project names can be at most 80 characters.");

/** Shared by the browser (before sending) and the server (before spending tokens). */
export const meetingRequestSchema = z.object({
  projectName: projectNameSchema,
  transcript: z
    .string({ error: "Please enter a meeting transcript." })
    .trim()
    .min(1, "Please enter a meeting transcript.")
    .max(
      MAX_TRANSCRIPT_CHARS,
      `This transcript is too long. The limit is ${MAX_TRANSCRIPT_CHARS.toLocaleString("en-US")} characters.`,
    ),
});

export const extractedTaskSchema = z.object({
  task: z.string(),
  assignee: z.string().nullable(),
  deadline: z.string().nullable(),
});

export const extractionSchema = z.object({
  summary: z.string(),
  tasks: z.array(extractedTaskSchema),
});

export type Extraction = z.infer<typeof extractionSchema>;

export type ExtractErrorCode =
  | "invalid_input"
  | "missing_key"
  | "invalid_key"
  | "invalid_server_key"
  | "busy"
  | "quota"
  | "timeout"
  | "refused"
  | "too_complex"
  | "storage"
  | "failed";

export type ExtractErrorBody = {
  error: { code: ExtractErrorCode; message: string };
};
