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
      className={`group/card relative list-none ${isDragging ? "opacity-50" : ""}`}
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
        className="cursor-pointer rounded-card select-none"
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
        className="absolute top-0 left-0 grid size-12 place-items-center rounded-card"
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
      className={`relative rounded-card bg-surface py-3 pr-4 pl-12 ring-1 transition-shadow ring-inset ${
        isLifted
          ? "cursor-grabbing shadow-overlay ring-accent"
          : "ring-border group-hover/card:ring-muted"
      }`}
    >
      {isLifted && (
        <span className="absolute top-0 left-0 grid size-12 place-items-center">
          <StatusRing status={task.status} />
        </span>
      )}
      <p
        className={`text-body font-semibold wrap-anywhere ${
          isDone ? "text-muted line-through" : ""
        }`}
      >
        {task.title}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-label text-muted">
        {assignees.length === 0 ? (
          <span className="flex items-center gap-2">
            <Avatar />
            Unassigned
          </span>
        ) : (
          assignees.map((person) => (
            <span key={person.id} className="flex min-w-0 items-center gap-2">
              <Avatar name={person.name} />
              <span className="truncate">{person.name}</span>
            </span>
          ))
        )}
        {task.deadline && (
          <span className={isDone ? "" : "marker"}>
            <span className="sr-only">Deadline: </span>
            {task.deadline}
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

export function StatusRing({ status }: { status: TaskStatus }) {
  return (
    <ProgressRing
      share={SHARES[status]}
      className={`size-5 ${RING_COLORS[status]}`}
    />
  );
}
