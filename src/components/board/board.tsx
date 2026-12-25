"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardCode,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { FileText, Plus, Users } from "lucide-react";
import { startTransition, useOptimistic, useState } from "react";

import { deleteTask, moveTask } from "@/app/actions/board";
import { placeTask, positionOf } from "@/lib/board/order";
import {
  TASK_STATUSES,
  type BoardTask,
  type Person,
  type TaskStatus,
} from "@/lib/board/schema";

import { Button } from "../button";
import { FormError } from "../form";
import { Modal } from "../modal";
import { Avatar } from "./avatar";
import { Column, COLUMN_NAMES } from "./column";
import { PeopleDialog } from "./people-dialog";
import { TaskCard } from "./task-card";
import { TaskDialog } from "./task-dialog";

type Change =
  | { type: "move"; id: string; status: TaskStatus; position: number }
  | { type: "delete"; id: string };

type Open =
  | { type: "task"; task?: BoardTask; status: TaskStatus }
  | { type: "people" }
  | { type: "summary" };

const UNASSIGNED = "unassigned";

export function Board({
  projectId,
  name,
  summaries,
  tasks: savedTasks,
  people,
}: {
  projectId: string;
  name: string;
  summaries: { id: string; summary: string }[];
  tasks: BoardTask[];
  people: Person[];
}) {
  // Shows a change at once, and undoes it by itself if saving fails.
  const [tasks, applyChange] = useOptimistic(savedTasks, reduce);
  /** The board as it looks mid-drag. */
  const [drag, setDrag] = useState<{ id: string; tasks: BoardTask[] }>();
  const [open, setOpen] = useState<Open>();
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState<string>();

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // A short hold, so that swiping still scrolls the page.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter opens a task, so only Space picks it up.
      keyboardCodes: {
        start: [KeyboardCode.Space],
        cancel: [KeyboardCode.Esc],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
      },
    }),
  );

  const hasUnassigned = tasks.some((task) => task.personIds.length === 0);
  const isValidFilter =
    selected === UNASSIGNED
      ? hasUnassigned
      : people.some((p) => p.id === selected);
  const filter = isValidFilter ? selected : undefined;
  const matches = (task: BoardTask, id: string) =>
    id === UNASSIGNED
      ? task.personIds.length === 0
      : task.personIds.includes(id);

  const visible = filter
    ? tasks.filter((task) => matches(task, filter))
    : tasks;
  const shown = drag?.tasks ?? visible;
  const dragged = drag?.tasks.find((task) => task.id === drag.id);

  const change = (next: Change, action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      applyChange(next);
      const result = await action();
      startTransition(() => setError(result.error));
    });

  /** Moves to the end of Done, or back to the end of To do. */
  function toggleDone({ id, status: current }: BoardTask) {
    const status = current === "done" ? "todo" : "done";
    const position = positionOf(placeTask(tasks, id, status), id);
    change({ type: "move", id, status, position }, () =>
      moveTask(id, status, position),
    );
  }

  function drop({ active, over }: DragEndEvent) {
    const id = String(active.id);
    const before = visible;
    const after =
      drag && over ? placeTask(drag.tasks, id, String(over.id)) : before;
    setDrag(undefined);

    const task = after.find((item) => item.id === id);
    if (!over || !task || isSameOrder(before, after)) return;
    const { status } = task;
    const position = positionOf(after, id);
    change({ type: "move", id, status, position }, () =>
      moveTask(id, status, position),
    );
  }

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
        <h1 title={name} className="min-w-0 flex-1 truncate text-title">
          {name}
        </h1>
        <Button
          variant="secondary"
          onClick={() => setOpen({ type: "summary" })}
        >
          <FileText aria-hidden className="size-4" />
          Summary
        </Button>
        <Button onClick={() => setOpen({ type: "task", status: "todo" })}>
          <Plus aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Add task</span>
        </Button>
      </header>

      <div className="flex min-h-12 shrink-0 items-center gap-2 pr-4 pl-3">
        {tasks.length === 0 ? (
          <p className="pl-1 text-label text-muted">
            There are no tasks for this meeting. You can add one if something
            was missed.
          </p>
        ) : (
          <div
            role="group"
            aria-label="Filter by person"
            className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto"
          >
            {[
              ...people,
              ...(hasUnassigned
                ? [{ id: UNASSIGNED, name: "Unassigned" }]
                : []),
            ].map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                title={`Show only ${name}`}
                onClick={() => setSelected(filter === id ? undefined : id)}
                className="flex h-8 max-w-56 shrink-0 items-center gap-2 rounded-full pr-3 pl-1 text-label ring-inset transition-colors hover:bg-subtle focus-visible:-outline-offset-2 aria-pressed:bg-subtle aria-pressed:font-semibold aria-pressed:ring-2 aria-pressed:ring-accent pointer-coarse:h-10"
              >
                <Avatar name={id === UNASSIGNED ? undefined : name} />
                <span className="truncate">{name}</span>
                <span className="font-normal text-muted">
                  {tasks.filter((task) => matches(task, id)).length}
                </span>
              </button>
            ))}
          </div>
        )}
        <Button variant="quiet" onClick={() => setOpen({ type: "people" })}>
          <Users aria-hidden className="size-4" />
          <span className="max-sm:sr-only">Manage people</span>
        </Button>
        {tasks.length > 0 && (
          <Progress
            done={tasks.filter((task) => task.status === "done").length}
            total={tasks.length}
          />
        )}
      </div>

      {error && (
        <div className="px-4 pb-2">
          <FormError>{error}</FormError>
        </div>
      )}

      <DndContext
        id={projectId}
        sensors={sensors}
        collisionDetection={detectTarget}
        accessibility={{
          announcements: announce(shown),
          screenReaderInstructions: {
            draggable:
              "Press Enter to edit this task. Press Space to pick it up, the arrow keys to move it, Space to drop it, or Escape to cancel.",
          },
        }}
        onDragStart={({ active }) =>
          setDrag({ id: String(active.id), tasks: visible })
        }
        onDragOver={({ active, over }) => {
          if (!over) return;
          const id = String(active.id);
          const overId = String(over.id);
          setDrag((current) => {
            if (!current) return current;
            // Within a column, sorting is animated and only applied on drop.
            const next = placeTask(current.tasks, id, overId);
            const from = current.tasks.find((task) => task.id === id)?.status;
            const to = next.find((task) => task.id === id)?.status;
            return from === to ? current : { ...current, tasks: next };
          });
        }}
        onDragCancel={() => setDrag(undefined)}
        onDragEnd={drop}
      >
        <div
          className={`relative flex min-h-0 flex-1 gap-2 overflow-x-auto px-4 pb-4 md:overflow-visible ${
            drag ? "" : "snap-x snap-mandatory md:snap-none"
          }`}
        >
          {TASK_STATUSES.map((status) => (
            <Column
              key={status}
              status={status}
              tasks={shown.filter((task) => task.status === status)}
              people={people}
              onOpen={(task) =>
                setOpen({ type: "task", task, status: task.status })
              }
              onToggleDone={toggleDone}
              onAdd={() => setOpen({ type: "task", status })}
            />
          ))}
        </div>
        <DragOverlay>
          {dragged && <TaskCard task={dragged} people={people} isLifted />}
        </DragOverlay>
      </DndContext>

      {open?.type === "task" && (
        <TaskDialog
          projectId={projectId}
          people={people}
          task={open.task}
          initialStatus={open.status}
          onClose={() => setOpen(undefined)}
          onDelete={({ id }) => {
            setOpen(undefined);
            change({ type: "delete", id }, () => deleteTask(id));
          }}
        />
      )}
      {open?.type === "summary" && (
        <Modal title="Meeting summary" onClose={() => setOpen(undefined)}>
          <div className="space-y-4">
            {summaries.map(({ id, summary }) => (
              <p
                key={id}
                className="text-body text-pretty whitespace-pre-line wrap-anywhere"
              >
                {summary}
              </p>
            ))}
          </div>
        </Modal>
      )}
      {open?.type === "people" && (
        <PeopleDialog
          projectId={projectId}
          people={people}
          onClose={() => setOpen(undefined)}
        />
      )}
    </>
  );
}

function Progress({ done, total }: { done: number; total: number }) {
  return (
    <section
      aria-label="Progress"
      className="ml-auto flex shrink-0 items-center gap-2 text-label"
    >
      <p className="text-muted">
        <span className="font-semibold text-foreground">{done}</span> of {total}{" "}
        done
      </p>
      <div
        aria-hidden
        className="h-2 w-24 overflow-hidden rounded-full bg-border max-md:hidden"
      >
        <div
          className="h-full rounded-full bg-done transition-[width]"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
    </section>
  );
}

function reduce(tasks: BoardTask[], change: Change): BoardTask[] {
  if (change.type === "delete")
    return tasks.filter((task) => task.id !== change.id);
  const { id, status, position } = change;
  return tasks
    .map((task) => (task.id === id ? { ...task, status, position } : task))
    .sort((a, b) => a.position - b.position);
}

function isSameOrder(before: BoardTask[], after: BoardTask[]) {
  const describe = (tasks: BoardTask[]) =>
    TASK_STATUSES.map((status) =>
      tasks.filter((task) => task.status === status).map((task) => task.id),
    );
  return JSON.stringify(describe(before)) === JSON.stringify(describe(after));
}

/** Prefers the task under the pointer over the column behind it. */
const detectTarget: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  if (hits.length === 0) return closestCorners(args);
  const task = hits.find((hit) => !(String(hit.id) in COLUMN_NAMES));
  return task ? [task] : hits;
};

function announce(tasks: BoardTask[]): Announcements {
  const nameOf = (id: UniqueIdentifier) =>
    COLUMN_NAMES[id as TaskStatus] ??
    tasks.find((task) => task.id === id)?.title ??
    "the board";
  return {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ over }) => (over ? `Over ${nameOf(over.id)}.` : undefined),
    onDragEnd: ({ active }) => `Dropped ${nameOf(active.id)}.`,
    onDragCancel: ({ active }) =>
      `Cancelled. ${nameOf(active.id)} was not moved.`,
  };
}
