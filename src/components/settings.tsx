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
import type { Spending } from "@/db/usage";

import { Button } from "./button";
import { Field, FormError, inputClass } from "./form";
import { Modal } from "./modal";

/** Never contains the key itself. */
type OwnKey = { lastFour: string; spending?: Spending };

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

export function SettingsButton({ ownKey }: { ownKey?: OwnKey }) {
  const { isOpen, setIsOpen } = useSettings();

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex h-8 w-full items-center gap-2 rounded-control px-2 text-left text-label transition-colors hover:bg-sidebar-active pointer-coarse:h-10"
      >
        <Settings aria-hidden className="size-4 text-sidebar-muted" />
        Settings
        {!ownKey && (
          <span className="ml-auto rounded-mark bg-highlight px-1 text-caption font-semibold text-on-highlight">
            Add key
          </span>
        )}
        {ownKey?.spending && (
          <span className="ml-auto text-sidebar-muted">
            <span className="sr-only">Estimated cost: </span>
            {formatDollars(ownKey.spending.dollars)}
          </span>
        )}
      </button>
      {isOpen && (
        <Modal title="Settings" onClose={() => setIsOpen(false)}>
          <ApiKeyForm ownKey={ownKey} onSaved={() => setIsOpen(false)} />
        </Modal>
      )}
    </>
  );
}

function ApiKeyForm({
  ownKey,
  onSaved,
}: {
  ownKey?: OwnKey;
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
      {ownKey ? (
        <div className="flex items-center justify-between gap-4 rounded-card bg-subtle py-2 pr-2 pl-3 text-label">
          <span>
            Using your key ending in{" "}
            <strong className="font-semibold">{ownKey.lastFour}</strong>
          </span>
          <Button variant="secondary" disabled={isPending} onClick={remove}>
            Remove
          </Button>
        </div>
      ) : (
        <p className="text-label text-muted">
          Add your OpenAI key to start turning transcripts into tasks.
        </p>
      )}
      {ownKey?.spending && <EstimatedCost {...ownKey.spending} />}

      <Field label={ownKey ? "Replace with another key" : "OpenAI API key"}>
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
          className={inputClass}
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

function EstimatedCost({ requests, dollars }: Spending) {
  return (
    <section aria-label="Estimated cost" className="text-label">
      <p className="flex items-baseline justify-between gap-4">
        <span className="font-semibold">Estimated cost so far</span>
        <span className="text-heading">{formatDollars(dollars)}</span>
      </p>
      <p className="mt-1 text-muted">
        {requests === 0
          ? "Updates after each transcript you process."
          : `For ${requests} ${requests === 1 ? "transcript" : "transcripts"} processed with this key. Your OpenAI account shows the final amount.`}
      </p>
    </section>
  );
}

/** One transcript costs a fraction of a cent, so small amounts keep more digits. */
function formatDollars(dollars: number) {
  const isTiny = dollars > 0 && dollars < 0.01;
  return dollars.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    ...(isTiny && { maximumSignificantDigits: 2 }),
  });
}
