"use client";

import { ExternalLink, Settings } from "lucide-react";
import {
  createContext,
  useContext,
  useState,
  useTransition,
  type ReactNode,
} from "react";

import { deleteApiKey, saveApiKey } from "@/app/actions/settings";
import type { ApiKeyStatus } from "@/lib/api-key";

import { Button } from "./button";
import { Field, fieldClass, FormError } from "./form";
import { Modal } from "./modal";

type SettingsState = { isOpen: boolean; setIsOpen: (isOpen: boolean) => void };

const SettingsContext = createContext<SettingsState>({
  isOpen: false,
  setIsOpen: () => {},
});

/** Lets any part of the app open the settings window. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <SettingsContext value={{ isOpen, setIsOpen }}>{children}</SettingsContext>
  );
}

export const useSettings = () => useContext(SettingsContext);

export function SettingsButton({ status }: { status: ApiKeyStatus }) {
  const { isOpen, setIsOpen } = useSettings();

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex h-10 w-full items-center gap-3 rounded-control px-3 text-left text-label transition-colors hover:bg-sidebar-active"
      >
        <Settings aria-hidden className="size-4 text-sidebar-muted" />
        Settings
        {status.source === "none" && (
          <span className="ml-auto rounded-control bg-highlight px-2 py-1 text-caption font-semibold text-on-highlight">
            Add key
          </span>
        )}
      </button>
      {isOpen && (
        <Modal title="Settings" onClose={() => setIsOpen(false)}>
          <ApiKeyForm status={status} onSaved={() => setIsOpen(false)} />
        </Modal>
      )}
    </>
  );
}

function ApiKeyForm({
  status,
  onSaved,
}: {
  status: ApiKeyStatus;
  onSaved: () => void;
}) {
  const [key, setKey] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const result = await saveApiKey(key);
      if (result.error) setError(result.error);
      else onSaved();
    });

  const remove = () =>
    startTransition(async () => {
      setError((await deleteApiKey()).error);
    });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {status.source === "own" ? (
        <div className="flex items-center justify-between gap-4 rounded-card bg-subtle py-2 pr-2 pl-3 text-label">
          <span>
            Using your key ending in{" "}
            <strong className="font-semibold">{status.lastFour}</strong>
          </span>
          <Button variant="secondary" disabled={isPending} onClick={remove}>
            Remove
          </Button>
        </div>
      ) : (
        <p className="text-label text-muted">
          {status.source === "server"
            ? "This app is ready to use. You can add your own OpenAI key if you prefer to use your account."
            : "Add your OpenAI key to start turning transcripts into tasks."}
        </p>
      )}

      <Field
        label={
          status.source === "own"
            ? "Replace with another key"
            : "OpenAI API key"
        }
      >
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-..."
          value={key}
          onChange={(event) => {
            setKey(event.target.value);
            setError(undefined);
          }}
          className={fieldClass}
        />
      </Field>
      <FormError>{error}</FormError>
      <p className="text-label text-muted">
        Your key is remembered in this browser for 30 days and used only for
        your transcripts. OpenAI bills your account for them.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <a
          href="https://platform.openai.com/api-keys"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-label font-semibold text-accent hover:underline"
        >
          Get a key from OpenAI
          <ExternalLink aria-hidden className="size-4" />
        </a>
        <Button type="submit" disabled={isPending || !key.trim()}>
          {isPending ? "Checking…" : "Save key"}
        </Button>
      </div>
    </form>
  );
}
