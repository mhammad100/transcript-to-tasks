"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import type { BoardTask, Person, TaskStatus } from "@/lib/board/schema";

import { ProgressRing } from "../progress-ring";
import { Avatar } from "./avatar";

type Props = { task: BoardTask; people: Person[] };

export function SortableTask({
  task,
  people,
  onOpen,
  onToggleDone,
}: Props & {
  onOpen: (task: BoardTask) => void;
  onToggleDone: (task: BoardTask) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });
  const isDone = task.status === "done";

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`group/card relative shrink-0 list-none ${isDragging ? "opacity-50" : ""}`}
    >
      <div
        {...attributes}
        {...listeners}
        aria-roledescription="task"
        onClick={() => onOpen(task)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !isDragging) onOpen(task);
          else listeners?.onKeyDown(event);
        }}
        className="cursor-pointer rounded-card select-none focus-visible:-outline-offset-2"
      >
        <TaskCard task={task} people={people} />
      </div>
      <button
        type="button"
        role="checkbox"
        aria-checked={isDone}
        aria-label={`Mark "${task.title}" as done`}
        title={isDone ? "Move back to To do" : "Mark as done"}
        onClick={() => onToggleDone(task)}
        className="absolute top-0 left-0 grid size-8 place-items-center pt-1 rounded-card focus-visible:-outline-offset-2"
      >
        <StatusRing status={task.status} />
      </button>
    </li>
  );
}

export function TaskCard({
  task,
  people,
  isLifted,
}: Props & { isLifted?: boolean }) {
  const assignees = people.filter((person) =>
    task.personIds.includes(person.id),
  );
  const isDone = task.status === "done";

  return (
    <div
      className={`relative rounded-card bg-surface py-2 pr-2 pl-8 ring-1 transition-shadow ring-inset ${
        isLifted
          ? "cursor-grabbing shadow-overlay ring-accent"
          : "ring-border group-hover/card:ring-muted"
      }`}
    >
      {isLifted && (
        <span className="absolute top-0 left-0 grid size-8 place-items-center pt-1">
          <StatusRing status={task.status} />
        </span>
      )}
      <p
        className={`text-label wrap-anywhere ${
          isDone ? "text-muted line-through" : ""
        }`}
      >
        {task.title}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          {assignees.length === 0 ? (
            <span className="flex items-center gap-1">
              <Avatar />
              Unassigned
            </span>
          ) : (
            assignees.map((person) => (
              <span key={person.id} className="flex min-w-0 items-center gap-1">
                <Avatar name={person.name} />
                <span className="truncate">{person.name}</span>
              </span>
            ))
          )}
        </div>
        {task.deadline && (
          <span className="ml-auto text-right wrap-anywhere">
            <span className="sr-only">Deadline: </span>
            <span className={isDone ? "" : "marker"}>{task.deadline}</span>
          </span>
        )}
      </div>
    </div>
  );
}

const SHARES: Record<TaskStatus, number> = {
  todo: 0,
  in_progress: 0.5,
  done: 1,
};

const RING_COLORS: Record<TaskStatus, string> = {
  todo: "text-muted",
  in_progress: "text-accent",
  done: "text-done",
};

function StatusRing({ status }: { status: TaskStatus }) {
  return (
    <ProgressRing
      share={SHARES[status]}
      className={`size-4 ${RING_COLORS[status]}`}
    />
  );
}
