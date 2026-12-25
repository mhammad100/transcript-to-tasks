import "server-only";

import { and, eq, inArray, max } from "drizzle-orm";

import type { TaskInput, TaskStatus } from "@/lib/board/schema";

import type { Database } from "./client";
import { people, taskAssignees, tasks } from "./schema";

/** Adds the task to the end of its column. */
export async function createTask(
  db: Database,
  projectId: string,
  { personIds, ...values }: TaskInput,
) {
  await db.transaction(async (tx) => {
    const position = await endOfColumn(tx, projectId, values.status);
    const [task] = await tx
      .insert(tasks)
      .values({ ...values, projectId, position })
      .returning({ id: tasks.id });
    await assign(tx, projectId, task.id, personIds);
  });
}

/** Returns false if the task no longer exists. */
export function updateTask(
  db: Database,
  taskId: string,
  { personIds, ...values }: TaskInput,
) {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({ projectId: tasks.projectId, status: tasks.status })
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .for("update");
    if (!current) return false;

    const moved = current.status !== values.status && {
      position: await endOfColumn(tx, current.projectId, values.status),
    };
    await tx
      .update(tasks)
      .set({ ...values, ...moved })
      .where(eq(tasks.id, taskId));
    await tx.delete(taskAssignees).where(eq(taskAssignees.taskId, taskId));
    await assign(tx, current.projectId, taskId, personIds);
    return true;
  });
}

export async function moveTask(
  db: Database,
  taskId: string,
  status: TaskStatus,
  position: number,
) {
  await db.update(tasks).set({ status, position }).where(eq(tasks.id, taskId));
}

export async function deleteTask(db: Database, taskId: string) {
  await db.delete(tasks).where(eq(tasks.id, taskId));
}

/** Returns the person's id, or null if the name is already taken. */
export async function addPerson(db: Database, projectId: string, name: string) {
  const [person] = await db
    .insert(people)
    .values({ projectId, name })
    .onConflictDoNothing()
    .returning({ id: people.id });
  return person?.id ?? null;
}

/** Their tasks stay on the board without them. */
export async function removePerson(db: Database, personId: string) {
  await db.delete(people).where(eq(people.id, personId));
}

async function endOfColumn(db: Database, projectId: string, status: TaskStatus) {
  const [{ last }] = await db
    .select({ last: max(tasks.position) })
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.status, status)));
  return (last ?? 0) + 1;
}

/** Ignores anyone who is not part of the task's own project. */
async function assign(
  db: Database,
  projectId: string,
  taskId: string,
  personIds: string[],
) {
  if (personIds.length === 0) return;
  const members = await db
    .select({ id: people.id })
    .from(people)
    .where(and(eq(people.projectId, projectId), inArray(people.id, personIds)));
  if (members.length === 0) return;
  await db
    .insert(taskAssignees)
    .values(members.map(({ id }) => ({ taskId, personId: id })));
}
