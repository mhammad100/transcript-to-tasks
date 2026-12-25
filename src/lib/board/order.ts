import { TASK_STATUSES, type BoardTask, type TaskStatus } from "./schema";

const isStatus = (id: string): id is TaskStatus =>
  (TASK_STATUSES as readonly string[]).includes(id);

/**
 * Moves a task to where it is being held: over another task, or over a column,
 * which places it last. Returns the same list if nothing changes.
 */
export function placeTask(
  tasks: BoardTask[],
  activeId: string,
  overId: string,
): BoardTask[] {
  const active = tasks.find((task) => task.id === activeId);
  const over = tasks.find((task) => task.id === overId);
  const status = isStatus(overId) ? overId : over?.status;
  if (!active || !status || activeId === overId) return tasks;

  const column = tasks.filter((task) => task.status === status);
  const rest = column.filter((task) => task.id !== activeId);
  const index = over ? column.indexOf(over) : rest.length;
  if (column.indexOf(active) === index) return tasks;

  rest.splice(index, 0, { ...active, status });
  return [
    ...tasks.filter((task) => task.status !== status && task.id !== activeId),
    ...rest,
  ];
}

/** A position between the task's neighbours, so no other task has to change. */
export function positionOf(tasks: BoardTask[], id: string): number {
  const status = tasks.find((task) => task.id === id)?.status;
  const column = tasks.filter((task) => task.status === status);
  const index = column.findIndex((task) => task.id === id);
  const previous = column[index - 1]?.position;
  const next = column[index + 1]?.position;

  if (previous !== undefined && next !== undefined) return (previous + next) / 2;
  if (previous !== undefined) return previous + 1;
  if (next !== undefined) return next - 1;
  return 1;
}
