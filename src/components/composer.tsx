"use client";

import { ArrowUp, LoaderCircle, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import {
  meetingRequestSchema,
  type ExtractErrorBody,
  type ExtractErrorCode,
} from "@/lib/extraction/schema";

import { Button } from "./button";
import { useSettings } from "./settings";

type Status =
  | { type: "idle" }
  | { type: "loading" }
  | { type: "error"; message: string; fix?: "retry" | "settings" };

const IDLE: Status = { type: "idle" };

const EXAMPLE = `Maya: Thanks for joining. First, the release. Are we still good for the 14th?
Daniel: Yes, version one goes out on the 14th.
Maya: Great. I'll write the announcement by Wednesday.
Daniel: I'll fix the sign-up form. Priya, can you test it once it's done?
Priya: Sure, I'll test it.
Maya: Someone also needs to update the help page. We can decide who later.
Daniel: The new colours look good, by the way.
Maya: Agreed. That's everything, thanks!`;

export function Composer() {
  const router = useRouter();
  const settings = useSettings();
  const id = useId();
  const [projectName, setProjectName] = useState("");
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState<Status>(IDLE);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController>(null);

  // Next.js keeps this page alive in the background after navigating away, so a
  // request can finish while the user is reading another project.
  const isOnScreen = useRef(false);
  useEffect(() => {
    isOnScreen.current = true;
    return () => {
      isOnScreen.current = false;
    };
  }, []);

  const isLoading = status.type === "loading";

  async function submit() {
    if (isLoading) return;

    const input = meetingRequestSchema.safeParse({
      projectName: projectName.trim() || defaultName(),
      transcript,
    });
    if (!input.success) {
      const { message } = input.error.issues[0];
      setStatus({ type: "error", message });
      textarea.current?.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setStatus({ type: "loading" });

    const result = await send(input.data, controller.signal);
    if (controller.signal.aborted) return setStatus(IDLE);
    if ("error" in result) {
      router.refresh(); // Unusable replies cost money too.
      const { code, message } = result.error;
      const needsKey = code === "missing_key" || code === "invalid_key";
      return setStatus({
        type: "error",
        message,
        fix: needsKey ? "settings" : "retry",
      });
    }

    setProjectName("");
    setTranscript("");
    setStatus(IDLE);
    if (isOnScreen.current) router.push(`/projects/${result.projectId}`);
    router.refresh(); // Shows the new project and cost in the sidebar.
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="overflow-hidden rounded-panel border border-border bg-surface transition-colors focus-within:border-accent">
        <input
          aria-label="Project name (optional)"
          placeholder="Project name (optional)"
          value={projectName}
          maxLength={80}
          readOnly={isLoading}
          onChange={(event) => setProjectName(event.target.value)}
          className="w-full border-b border-border bg-transparent px-4 py-3 text-body font-semibold outline-none placeholder:font-normal placeholder:text-muted"
        />
        <div className="relative overflow-hidden">
          <textarea
            ref={textarea}
            aria-label="Meeting transcript"
            aria-invalid={status.type === "error" && !status.fix}
            aria-describedby={`${id}-status`}
            placeholder="Paste the meeting transcript here"
            value={transcript}
            readOnly={isLoading}
            onChange={(event) => {
              setTranscript(event.target.value);
              if (status.type === "error") setStatus(IDLE);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void submit();
              }
            }}
            className={`block h-48 w-full resize-none bg-transparent px-4 py-3 text-body outline-none placeholder:text-muted ${
              isLoading ? "text-muted" : ""
            }`}
          />
          {isLoading && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-1/4 animate-sweep bg-marker opacity-50 mix-blend-multiply dark:opacity-20 dark:mix-blend-normal"
            />
          )}
        </div>
        <div className="flex items-center justify-between gap-4 p-3 pl-4">
          <p className="text-label text-muted">
            {isLoading ? (
              <span className="flex items-center gap-2">
                <LoaderCircle
                  aria-hidden
                  className="size-4 animate-spin text-accent"
                />
                Finding decisions and tasks…
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTranscript(EXAMPLE);
                  setStatus(IDLE);
                  textarea.current?.focus();
                }}
                className={`font-semibold text-accent hover:underline ${
                  transcript ? "hidden" : ""
                }`}
              >
                Try an example
              </button>
            )}
          </p>
          {isLoading ? (
            <Button
              key="stop"
              variant="secondary"
              onClick={() => request.current?.abort()}
            >
              <Square aria-hidden className="size-4 fill-current" />
              Stop
            </Button>
          ) : (
            <Button key="send" type="submit">
              Find tasks
              <ArrowUp aria-hidden className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div id={`${id}-status`} aria-live="polite" className="mt-3">
        {isLoading && (
          <span className="sr-only">Processing the transcript.</span>
        )}
        {status.type === "error" && (
          <div className="flex items-center justify-between gap-4 rounded-card bg-danger-subtle py-2 pr-2 pl-4 text-label text-danger">
            <p className="py-2">{status.message}</p>
            {status.fix === "retry" && (
              <Button variant="secondary" onClick={() => void submit()}>
                Try again
              </Button>
            )}
            {status.fix === "settings" && (
              <Button
                variant="secondary"
                onClick={() => settings.setIsOpen(true)}
              >
                Open settings
              </Button>
            )}
          </div>
        )}
      </div>
    </form>
  );
}

function defaultName() {
  const date = new Date().toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  return `Meeting, ${date}`;
}

async function send(
  body: { projectName: string; transcript: string },
  signal: AbortSignal,
): Promise<
  { projectId: string } | { error: { code: ExtractErrorCode; message: string } }
> {
  const failed = (message: string) => ({
    error: { code: "failed" as const, message },
  });

  let response: Response;
  try {
    response = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    return failed("We couldn't connect. Check your internet and try again.");
  }

  const data: { projectId: string } | ExtractErrorBody | null = await response
    .json()
    .catch(() => null);
  return data ?? failed("Something went wrong. Please try again.");
}
