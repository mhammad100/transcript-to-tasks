"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

import { IconButton } from "./button";

/** Opens as soon as it is rendered. Stop rendering it in onClose. */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={(event) => {
        // Ignores a close that was immediately followed by reopening.
        if (!event.currentTarget.open) onClose();
      }}
      className="visible m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md rounded-panel bg-surface p-4 text-body text-foreground shadow-overlay backdrop:bg-scrim"
    >
      <h2 id={titleId} className="pr-12 text-heading">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
      <IconButton
        label="Close"
        onClick={() => dialog.current?.close()}
        className="absolute top-3 right-3 text-muted hover:bg-subtle"
      >
        <X aria-hidden className="size-4" />
      </IconButton>
    </dialog>
  );
}
