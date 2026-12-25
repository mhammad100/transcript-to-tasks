"use client";

import { ArrowUp, LoaderCircle, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { meetingRequestSchema, type ExtractErrorBody } from "@/lib/extraction/schema";

import { Button } from "./button";

type Status =
  | { type: "idle" }
  | { type: "loading" }
  /** Retry is only offered when sending the same text again could work. */
  | { type: "error"; message: string; canRetry: boolean };

const IDLE: Status = { type: "idle" };

export function Composer() {
  const router = useRouter();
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
      setStatus({ type: "error", message, canRetry: false });
      textarea.current?.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setStatus({ type: "loading" });

    const result = await send(input.data, controller.signal);
    if (controller.signal.aborted) return setStatus(IDLE);
    if ("error" in result) {
      return setStatus({ type: "error", message: result.error, canRetry: true });
    }

    setProjectName("");
    setTranscript("");
    setStatus(IDLE);
    if (isOnScreen.current) router.push(`/projects/${result.projectId}`);
    router.refresh(); // Shows the new project in the sidebar.
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="rounded-2xl border border-border bg-surface shadow-sm transition-colors focus-within:border-accent">
        <input
          aria-label="Project name (optional)"
          placeholder="Project name (optional)"
          value={projectName}
          maxLength={80}
          readOnly={isLoading}
          onChange={(event) => setProjectName(event.target.value)}
          className="w-full border-b border-border bg-transparent px-4 py-3 text-sm font-medium outline-none placeholder:font-normal placeholder:text-muted"
        />
        <textarea
          ref={textarea}
          aria-label="Meeting transcript"
          aria-invalid={status.type === "error" && !status.canRetry}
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
          className={`block h-56 max-h-[50dvh] w-full resize-none bg-transparent px-4 py-3 leading-7 outline-none placeholder:text-muted ${
            isLoading ? "text-muted" : ""
          }`}
        />
        <div className="flex items-center justify-between gap-3 p-3 pl-4">
          <p className="text-sm text-muted">
            {isLoading ? (
              <span className="flex items-center gap-2">
                <LoaderCircle aria-hidden className="size-4 animate-spin text-accent" />
                Finding decisions and tasks…
              </span>
            ) : (
              <span className="pointer-coarse:hidden">⌘ or Ctrl + Enter to send</span>
            )}
          </p>
          {isLoading ? (
            <Button key="stop" variant="secondary" onClick={() => request.current?.abort()}>
              <Square aria-hidden className="size-3.5 fill-current" />
              Stop
            </Button>
          ) : (
            <Button key="send" type="submit">
              Extract tasks
              <ArrowUp aria-hidden className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div id={`${id}-status`} aria-live="polite" className="mt-3 min-h-14">
        {isLoading && <span className="sr-only">Processing the transcript.</span>}
        {status.type === "error" && (
          <div className="flex items-center justify-between gap-4 rounded-xl bg-danger-surface py-2.5 pr-2.5 pl-4 text-sm text-danger">
            <p className="py-1.5">{status.message}</p>
            {status.canRetry && (
              <Button variant="secondary" className="text-foreground" onClick={() => void submit()}>
                Try again
              </Button>
            )}
          </div>
        )}
      </div>
    </form>
  );
}

function defaultName() {
  const date = new Date().toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `Meeting, ${date}`;
}

async function send(
  body: { projectName: string; transcript: string },
  signal: AbortSignal,
): Promise<{ projectId: string } | { error: string }> {
  let response: Response;
  try {
    response = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    return { error: "We couldn't reach the server. Check your connection and try again." };
  }

  const data: { projectId: string } | ExtractErrorBody | null = await response
    .json()
    .catch(() => null);
  if (data && "projectId" in data) return data;
  return {
    error: data?.error.message ?? "Something went wrong. Please try again.",
  };
}
