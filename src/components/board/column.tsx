"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";

import type { BoardTask, Person, TaskStatus } from "@/lib/board/schema";

import { IconButton } from "../button";
import { SortableTask, StatusRing } from "./task-card";

export const COLUMN_NAMES: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export function Column({
  status,
  tasks,
  people,
  canDrop,
  onOpen,
  onToggleDone,
  onAdd,
}: {
  status: TaskStatus;
  tasks: BoardTask[];
  people: Person[];
  /** False when the board has no tasks to drag. */
  canDrop: boolean;
  onOpen: (task: BoardTask) => void;
  onToggleDone: (task: BoardTask) => void;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      aria-label={COLUMN_NAMES[status]}
      className={`flex w-5/6 max-w-sm shrink-0 snap-center flex-col rounded-panel bg-subtle p-2 outline-2 -outline-offset-2 transition-[outline-color] md:w-auto md:max-w-none ${
        isOver ? "outline-accent" : "outline-transparent"
      }`}
    >
      {/* The ring and name line up with the ones on the cards below. */}
      <header className="flex h-12 items-center pr-2 text-label">
        <span className="grid w-12 place-items-center">
          <StatusRing status={status} />
        </span>
        <h2 className="font-semibold">{COLUMN_NAMES[status]}</h2>
        <span className="ml-2 text-muted">{tasks.length}</span>
        <IconButton
          isCompact
          label={`Add task to ${COLUMN_NAMES[status]}`}
          onClick={onAdd}
          className="ml-auto text-muted hover:bg-border hover:text-foreground"
        >
          <Plus aria-hidden className="size-4" />
        </IconButton>
      </header>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-1 flex-col gap-2">
          {tasks.map((task) => (
            <SortableTask
              key={task.id}
              task={task}
              people={people}
              onOpen={onOpen}
              onToggleDone={onToggleDone}
            />
          ))}
          {tasks.length === 0 && (
            <li className="grid h-20 list-none place-items-center rounded-card border border-dashed border-border text-label text-muted">
              {canDrop ? "Drag a task here" : "No tasks yet"}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}
