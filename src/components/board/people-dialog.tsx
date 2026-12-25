"use client";

import { useState, useTransition } from "react";

import { removePerson } from "@/app/actions/board";
import type { Person } from "@/lib/board/schema";

import { Button } from "../button";
import { FormError } from "../form";
import { Modal } from "../modal";
import { AddPerson } from "./add-person";
import { Avatar } from "./avatar";

export function PeopleDialog({
  projectId,
  people,
  onClose,
}: {
  projectId: string;
  people: Person[];
  onClose: () => void;
}) {
  const [confirmingId, setConfirmingId] = useState<string>();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const remove = (id: string) =>
    startTransition(async () => {
      setError((await removePerson(id)).error);
      setConfirmingId(undefined);
    });

  return (
    <Modal title="People" onClose={onClose}>
      <AddPerson projectId={projectId} />
      <ul className="mt-3 divide-y divide-border">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-3 py-3">
            <Avatar name={person.name} />
            <span className="min-w-0 flex-1 text-label wrap-anywhere">
              {person.name}
              {confirmingId === person.id && (
                <span className="block text-muted">
                  Their tasks will stay on the board.
                </span>
              )}
            </span>
            {confirmingId === person.id ? (
              <Button
                variant="danger"
                disabled={isPending}
                onClick={() => remove(person.id)}
              >
                {isPending ? "Removing…" : "Confirm"}
              </Button>
            ) : (
              <Button
                variant="secondary"
                aria-label={`Remove ${person.name}`}
                onClick={() => setConfirmingId(person.id)}
              >
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
      <FormError>{error}</FormError>
    </Modal>
  );
}
