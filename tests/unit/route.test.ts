import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { POST } from "@/app/api/meetings/route";
import { assertDatabaseReady, createProjectFromMeeting } from "@/db/projects";
import { MAX_TRANSCRIPT_CHARS } from "@/lib/extraction/schema";

vi.mock("@/db/client", () => ({ getDb: () => ({}) }));
vi.mock("@/db/projects");

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (cookie.value ? { value: cookie.value } : undefined),
  }),
}));

// Only the network and storage are faked, so the real OpenAI SDK and its errors are exercised.
const openai = vi.fn<typeof fetch>();

const TRANSCRIPT = "Anna will prepare the design mockup.";

const valid = { projectName: "Launch", transcript: TRANSCRIPT };

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/meetings", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

const reply = (part: object, extra: object = {}) =>
  Response.json({
    id: "resp_1",
    object: "response",
    status: "completed",
    output: [{ type: "message", role: "assistant", content: [part] }],
    ...extra,
  });

const text = (value: unknown) => ({
  type: "output_text",
  annotations: [],
  text: typeof value === "string" ? value : JSON.stringify(value),
});

const apiError = (status: number, code: string) =>
  Response.json(
    { error: { message: "secret upstream detail", code } },
    { status, headers: { "x-should-retry": "false" } },
  );

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "test-key");
  vi.mocked(createProjectFromMeeting).mockResolvedValue("project-1");
  vi.stubGlobal("fetch", (...args: Parameters<typeof fetch>) => openai(...args));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cookie.value = undefined;
  openai.mockReset();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test.each([
  ["empty", { ...valid, transcript: "" }],
  ["whitespace", { ...valid, transcript: " \n\t " }],
  ["missing", { projectName: "Launch" }],
  ["wrong type", { ...valid, transcript: 5 }],
  ["invalid JSON", "{nope"],
  ["too long", { ...valid, transcript: "a".repeat(MAX_TRANSCRIPT_CHARS + 1) }],
])("rejects %s input without calling OpenAI", async (_name, body) => {
  const response = await post(body);
  expect(response.status).toBe(400);
  expect((await response.json()).error.message).toMatch(/transcript/);
  expect(openai).not.toHaveBeenCalled();
});

test("rejects a blank project name", async () => {
  const response = await post({ ...valid, projectName: " " });
  expect((await response.json()).error.message).toMatch(/project name/);
  expect(openai).not.toHaveBeenCalled();
});

test("saves the extraction without an invented deadline", async () => {
  const task = { task: "Prepare the design mockup", assignee: "Anna" };
  openai.mockResolvedValueOnce(
    reply(text({ summary: "Design.", tasks: [{ ...task, deadline: "Friday" }] })),
  );

  const response = await post({ ...valid, transcript: `  ${TRANSCRIPT}\n` });
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ projectId: "project-1" });
  expect(createProjectFromMeeting).toHaveBeenCalledExactlyOnceWith(
    {},
    "Launch",
    TRANSCRIPT,
    { summary: "Design.", tasks: [{ ...task, deadline: null }] },
  );

  const sent = JSON.parse(String(openai.mock.calls[0][1]?.body));
  expect(sent).toMatchObject({
    model: "gpt-5.4-mini",
    input: TRANSCRIPT,
    store: false,
    text: { format: { type: "json_schema", strict: true } },
  });
});

test("does not spend tokens when the database is down", async () => {
  vi.mocked(assertDatabaseReady).mockRejectedValueOnce(new Error("down"));
  const response = await post(valid);
  expect(response.status).toBe(503);
  expect((await response.json()).error.code).toBe("storage");
  expect(openai).not.toHaveBeenCalled();
});

test("never logs the transcript when saving fails", async () => {
  openai.mockResolvedValueOnce(reply(text({ summary: "s", tasks: [] })));
  vi.mocked(createProjectFromMeeting).mockRejectedValueOnce(
    new Error(`insert failed: ${TRANSCRIPT}`),
  );
  const response = await post(valid);
  expect((await response.json()).error.code).toBe("storage");
  expect(console.error).toHaveBeenCalledOnce();
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("Anna");
});

test.each([
  ["bad key", () => apiError(401, "invalid_api_key"), 401, "invalid_key"],
  ["rate limit", () => apiError(429, "rate_limit_exceeded"), 503, "busy"],
  ["no credit", () => apiError(429, "insufficient_quota"), 503, "quota"],
  ["outage", () => apiError(500, "server_error"), 502, "failed"],
  ["malformed output", () => reply(text("{")), 502, "failed"],
  ["wrong shape", () => reply(text({ summary: 1 })), 502, "failed"],
  ["refusal", () => reply({ type: "refusal", refusal: "no" }), 422, "refused"],
  [
    "cut-off output",
    () =>
      reply(text("{"), {
        status: "incomplete",
        incomplete_details: { reason: "max_output_tokens" },
      }),
    422,
    "too_complex",
  ],
])("reports %s clearly", async (_name, upstream, status, code) => {
  openai.mockResolvedValueOnce(upstream());
  const response = await post(valid);
  const body = await response.json();
  expect(response.status).toBe(status);
  expect(body.error.code).toBe(code);
  expect(body.error.message).not.toContain("secret");
  expect(createProjectFromMeeting).not.toHaveBeenCalled();
});

test("reports a missing API key without calling OpenAI", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");
  const response = await post(valid);
  expect((await response.json()).error.code).toBe("missing_key");
  expect(openai).not.toHaveBeenCalled();
});

test.each([
  ["the visitor's own key first", "own-key", "own-key"],
  ["the server's key otherwise", undefined, "test-key"],
])("uses %s", async (_name, own, expected) => {
  cookie.value = own;
  openai.mockResolvedValueOnce(reply(text({ summary: "s", tasks: [] })));
  await post(valid);
  const headers = new Headers(openai.mock.calls[0][1]?.headers);
  expect(headers.get("authorization")).toBe(`Bearer ${expected}`);
});
