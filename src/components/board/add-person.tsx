"use client";

import { useState, useTransition } from "react";

import { addPerson } from "@/app/actions/board";

import { Button } from "../button";
import { FormError, inputClass } from "../form";

/** Not a <form>, so it can sit inside the task form. */
export function AddPerson({
  projectId,
  onAdded,
}: {
  projectId: string;
  onAdded?: (personId: string) => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const add = () => {
    if (isPending || !name.trim()) return;
    startTransition(async () => {
      const result = await addPerson(projectId, name);
      setError(result.error);
      if (result.personId) {
        setName("");
        onAdded?.(result.personId);
      }
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          aria-label="New person's name"
          placeholder="Add someone new"
          value={name}
          maxLength={80}
          onChange={(event) => {
            setName(event.target.value);
            setError(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              add();
            }
          }}
          className={inputClass}
        />
        <Button
          variant="secondary"
          disabled={isPending || !name.trim()}
          onClick={add}
        >
          {isPending ? "Adding…" : "Add"}
        </Button>
      </div>
      <FormError>{error}</FormError>
    </div>
  );
}
