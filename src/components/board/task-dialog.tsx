"use client";

import { useState, useTransition } from "react";

import { createTask, updateTask } from "@/app/actions/board";
import {
  TASK_STATUSES,
  type BoardTask,
  type Person,
  type TaskStatus,
} from "@/lib/board/schema";

import { Button } from "../button";
import { Field, fieldClass, FormError, inputClass, legendClass } from "../form";
import { Modal } from "../modal";
import { AddPerson } from "./add-person";
import { Avatar } from "./avatar";
import { COLUMN_NAMES } from "./column";

export function TaskDialog({
  projectId,
  people,
  task,
  initialStatus,
  onDelete,
  onClose,
}: {
  projectId: string;
  people: Person[];
  /** Leave out to create a new task. */
  task?: BoardTask;
  initialStatus: TaskStatus;
  onDelete: (task: BoardTask) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [deadline, setDeadline] = useState(task?.deadline ?? "");
  const [status, setStatus] = useState(initialStatus);
  const [personIds, setPersonIds] = useState(task?.personIds ?? []);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  const save = () => {
    if (isPending) return;
    startTransition(async () => {
      const fields = { title, deadline, status, personIds };
      const result = task
        ? await updateTask(task.id, fields)
        : await createTask(projectId, fields);
      if (result.error) setError(result.error);
      else onClose();
    });
  };

  return (
    <Modal title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Field label="Task">
          <textarea
            rows={2}
            value={title}
            maxLength={500}
            placeholder="What needs to be done?"
            onChange={(event) => {
              setTitle(event.target.value);
              setError(undefined);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                save();
              }
            }}
            className={`${fieldClass} resize-none py-2`}
          />
        </Field>

        <fieldset>
          <legend className={legendClass}>Status</legend>
          <div className="grid grid-cols-3 gap-1 rounded-card bg-subtle p-1">
            {TASK_STATUSES.map((value) => (
              <label
                key={value}
                className="flex h-8 cursor-pointer items-center justify-center rounded-control text-label text-muted transition-colors hover:text-foreground has-checked:bg-surface has-checked:font-semibold has-checked:text-foreground has-checked:ring-1 has-checked:ring-border has-focus-visible:outline-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name="status"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  className="sr-only"
                />
                {COLUMN_NAMES[value]}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Deadline (optional)">
          <input
            value={deadline}
            maxLength={100}
            placeholder="For example, Friday"
            onChange={(event) => setDeadline(event.target.value)}
            className={inputClass}
          />
        </Field>

        <fieldset>
          <legend className={legendClass}>People responsible</legend>
          {people.length > 0 && (
            <div className="-mx-1 mb-1 flex max-h-40 flex-wrap gap-2 overflow-y-auto p-1">
              {people.map((person) => (
                <label
                  key={person.id}
                  className="flex h-8 cursor-pointer items-center gap-2 rounded-full border border-border pr-3 pl-1 pointer-coarse:h-10 text-label transition-colors hover:bg-subtle has-checked:border-accent has-checked:bg-subtle has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent"
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={personIds.includes(person.id)}
                    onChange={(event) =>
                      setPersonIds(
                        event.target.checked
                          ? [...personIds, person.id]
                          : personIds.filter((id) => id !== person.id),
                      )
                    }
                  />
                  <Avatar name={person.name} />
                  {person.name}
                </label>
              ))}
            </div>
          )}
          <AddPerson
            projectId={projectId}
            onAdded={(id) => setPersonIds((ids) => [...ids, id])}
          />
        </fieldset>

        <FormError>{error}</FormError>

        <div className="flex items-center justify-between gap-2 pt-2">
          {task ? (
            <span className="-ml-3">
              <Button variant="quietDanger" onClick={() => onDelete(task)}>
                Delete task
              </Button>
            </span>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : task ? "Save changes" : "Add task"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
