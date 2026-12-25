"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";

import type { BoardTask, Person, TaskStatus } from "@/lib/board/schema";

import { SortableTask } from "./task-card";

export const COLUMN_NAMES: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export function Column({
  status,
  tasks,
  people,
  onOpen,
  onToggleDone,
  onAdd,
}: {
  status: TaskStatus;
  tasks: BoardTask[];
  people: Person[];
  onOpen: (task: BoardTask) => void;
  onToggleDone: (task: BoardTask) => void;
  onAdd: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <section
      ref={setNodeRef}
      aria-label={COLUMN_NAMES[status]}
      className={`flex w-5/6 max-w-sm shrink-0 snap-center flex-col rounded-panel bg-subtle outline-2 -outline-offset-2 transition-[outline-color] md:w-auto md:max-w-none md:min-w-0 md:flex-1 ${
        isOver ? "outline-accent" : "outline-transparent"
      }`}
    >
      <header className="flex h-8 shrink-0 items-center gap-2 px-3 pt-1 text-caption text-muted">
        <h2 className="font-semibold">{COLUMN_NAMES[status]}</h2>
        <span>{tasks.length}</span>
      </header>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        <ul className="thin-scrollbar flex min-h-0 flex-col gap-1 overflow-y-auto px-1">
          {tasks.map((task) => (
            <SortableTask
              key={task.id}
              task={task}
              people={people}
              onOpen={onOpen}
              onToggleDone={onToggleDone}
            />
          ))}
        </ul>
      </SortableContext>
      <button
        type="button"
        aria-label={`Add task to ${COLUMN_NAMES[status]}`}
        onClick={onAdd}
        className="m-1 flex h-8 shrink-0 items-center gap-2 rounded-card px-2 text-label text-muted transition-colors hover:bg-border hover:text-foreground pointer-coarse:h-10"
      >
        <Plus aria-hidden className="size-4" />
        Add task
      </button>
    </section>
  );
}
