import "server-only";

import { and, asc, count, desc, eq, inArray, max, sql } from "drizzle-orm";

import type { Extraction } from "@/lib/extraction/schema";

import type { Database } from "./client";
import { meetings, people, projects, taskAssignees, tasks } from "./schema";

export async function createProject(db: Database, name: string) {
  const [project] = await db.insert(projects).values({ name }).returning();
  return project;
}

/** Throws unless the database is reachable and its tables exist. */
export async function assertDatabaseReady(db: Database) {
  await db.select({ id: projects.id }).from(projects).limit(1);
}

/** Creates a project from its first meeting, or nothing at all if it fails. */
export function createProjectFromMeeting(
  db: Database,
  name: string,
  transcript: string,
  extraction: Extraction,
) {
  return db.transaction(async (tx) => {
    const { id } = await createProject(tx, name);
    await saveMeeting(tx, id, transcript, extraction);
    return id;
  });
}

export async function renameProject(db: Database, id: string, name: string) {
  await db.update(projects).set({ name }).where(eq(projects.id, id));
}

/** Also deletes the project's meetings, people and tasks. */
export async function deleteProject(db: Database, id: string) {
  await db.delete(projects).where(eq(projects.id, id));
}

/** Most recently used first, for the sidebar. */
export function listProjects(db: Database) {
  return db
    .select({
      id: projects.id,
      name: projects.name,
      taskCount: count(tasks.id),
      doneCount: count(sql`case when ${tasks.status} = 'done' then 1 end`),
    })
    .from(projects)
    .leftJoin(tasks, eq(tasks.projectId, projects.id))
    .groupBy(projects.id)
    .orderBy(desc(projects.updatedAt));
}

/** Everything the board shows. Transcripts are left out because they are large. */
export function getBoard(db: Database, projectId: string) {
  return db.query.projects.findFirst({
    where: eq(projects.id, projectId),
    columns: { id: true, name: true },
    with: {
      meetings: {
        columns: { id: true, summary: true, createdAt: true },
        orderBy: desc(meetings.createdAt),
      },
      people: { columns: { id: true, name: true }, orderBy: asc(people.name) },
      tasks: {
        columns: {
          id: true,
          title: true,
          deadline: true,
          status: true,
          position: true,
        },
        orderBy: asc(tasks.position),
        with: { assignees: { columns: { personId: true } } },
      },
    },
  });
}

/**
 * Saves a processed transcript and appends its tasks to the end of "To do".
 * All or nothing. Returns the meeting id, or null if the project is gone.
 */
export function saveMeeting(
  db: Database,
  projectId: string,
  transcript: string,
  extraction: Extraction,
): Promise<string | null> {
  return db.transaction(async (tx) => {
    // Locks the project, so two saves at once cannot pick the same positions.
    const updated = await tx
      .update(projects)
      .set({ updatedAt: sql`now()` })
      .where(eq(projects.id, projectId))
      .returning({ id: projects.id });
    if (updated.length === 0) return null;

    const [meeting] = await tx
      .insert(meetings)
      .values({ projectId, transcript, summary: extraction.summary })
      .returning({ id: meetings.id });
    if (extraction.tasks.length === 0) return meeting.id;

    const [{ last }] = await tx
      .select({ last: max(tasks.position) })
      .from(tasks)
      .where(and(eq(tasks.projectId, projectId), eq(tasks.status, "todo")));

    const newTasks = extraction.tasks.map((item, index) => ({
      id: crypto.randomUUID(),
      names: splitNames(item.assignee),
      title: item.task,
      deadline: item.deadline,
      position: (last ?? 0) + index + 1,
    }));
    await tx.insert(tasks).values(
      newTasks.map(({ id, title, deadline, position }) => ({
        id,
        title,
        deadline,
        position,
        projectId,
        meetingId: meeting.id,
      })),
    );

    const names = [...new Set(newTasks.flatMap((task) => task.names))];
    if (names.length === 0) return meeting.id;

    await tx
      .insert(people)
      .values(names.map((name) => ({ projectId, name })))
      .onConflictDoNothing();
    const rows = await tx
      .select({ id: people.id, name: people.name })
      .from(people)
      .where(and(eq(people.projectId, projectId), inArray(people.name, names)));
    const personIds = new Map(rows.map((row) => [row.name, row.id]));

    await tx.insert(taskAssignees).values(
      newTasks.flatMap((task) =>
        task.names.map((name) => ({
          taskId: task.id,
          personId: personIds.get(name)!,
        })),
      ),
    );
    return meeting.id;
  });
}

/** The extraction joins several assignees with ", ". */
function splitNames(assignee: string | null) {
  const names = (assignee ?? "").split(",").map((name) => name.trim());
  return [...new Set(names.filter(Boolean))];
}
