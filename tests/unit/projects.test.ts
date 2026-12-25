import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, test } from "vitest";

import type { Database } from "@/db/client";
import {
  assertDatabaseReady,
  createProject,
  createProjectFromMeeting,
  deleteProject,
  getBoard,
  listProjects,
  renameProject,
  saveMeeting,
} from "@/db/projects";
import * as schema from "@/db/schema";

// A real Postgres running in-process, set up with the real migration files.
const postgres = new PGlite();
const pglite = drizzle(postgres, { schema, casing: "snake_case" });
const db: Database = pglite;

beforeAll(() => migrate(pglite, { migrationsFolder: "./drizzle" }));
afterAll(() => postgres.close());

const task = (name: string, assignee: string | null, deadline: string | null = null) => ({
  task: name,
  assignee,
  deadline,
});

test("appends meetings to a board and reuses people", async () => {
  const { id } = await createProject(db, "Launch");
  await saveMeeting(db, id, "first", {
    summary: "One",
    tasks: [task("Mockup", "Anna", "Friday"), task("Policy", null)],
  });
  await saveMeeting(db, id, "second", {
    summary: "Two",
    tasks: [task("Form", "Anna, Boris")],
  });

  const board = (await getBoard(db, id))!;
  expect(board.meetings.map((m) => m.summary)).toEqual(["Two", "One"]);
  expect(board.people.map((p) => p.name)).toEqual(["Anna", "Boris"]);

  const nameOf = new Map(board.people.map((p) => [p.id, p.name]));
  expect(
    board.tasks.map((t) => [
      t.title,
      t.deadline,
      t.status,
      t.position,
      t.assignees.map((a) => nameOf.get(a.personId)).sort(),
    ]),
  ).toEqual([
    ["Mockup", "Friday", "todo", 1, ["Anna"]],
    ["Policy", null, "todo", 2, []],
    ["Form", null, "todo", 3, ["Anna", "Boris"]],
  ]);
});

test("saves a meeting with no tasks", async () => {
  const { id } = await createProject(db, "Chat");
  expect(await saveMeeting(db, id, "t", { summary: "Chat", tasks: [] })).toBeTruthy();
  expect(await getBoard(db, id)).toMatchObject({
    meetings: [{ summary: "Chat" }],
    tasks: [],
  });
});

test("keeps people separate between projects", async () => {
  const one = await createProject(db, "A");
  const two = await createProject(db, "B");
  const extraction = { summary: "s", tasks: [task("Call", "Anna")] };
  await saveMeeting(db, one.id, "t", extraction);
  await saveMeeting(db, two.id, "t", extraction);
  const [a, b] = [await getBoard(db, one.id), await getBoard(db, two.id)];
  expect(a!.people[0].id).not.toBe(b!.people[0].id);
});

test("lists the most recently used project first", async () => {
  const older = await createProject(db, "Older");
  await createProject(db, "Newer");
  // PGlite's clock ticks in milliseconds, so fresh rows could tie.
  await db.update(schema.projects).set({ updatedAt: sql`now() - interval '1 hour'` });
  await saveMeeting(db, older.id, "t", { summary: "s", tasks: [] });
  expect((await listProjects(db))[0].name).toBe("Older");
});

test("returns nothing for a project that does not exist", async () => {
  const missing = crypto.randomUUID();
  expect(await getBoard(db, missing)).toBeUndefined();
  expect(await saveMeeting(db, missing, "t", { summary: "s", tasks: [] })).toBeNull();
});

test("a failed save leaves nothing behind", async () => {
  const { id } = await createProject(db, "Atomic");
  const invalid = { summary: "s", tasks: [task("Bad\u0000title", "Anna")] };
  await expect(saveMeeting(db, id, "t", invalid)).rejects.toThrow();
  expect(await getBoard(db, id)).toMatchObject({ meetings: [], people: [], tasks: [] });
});

test("row-level security is on for every table", async () => {
  const { rows } = await pglite.execute<{ relname: string }>(
    sql`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`,
  );
  expect(rows).toEqual([]);
});

test("creates, renames and deletes a project with everything in it", async () => {
  await assertDatabaseReady(db);
  const extraction = { summary: "s", tasks: [task("Call", "Anna")] };
  const id = await createProjectFromMeeting(db, "First", "t", extraction);
  await renameProject(db, id, "Second");
  expect(await getBoard(db, id)).toMatchObject({
    name: "Second",
    tasks: [{ title: "Call" }],
  });

  await deleteProject(db, id);
  expect(await getBoard(db, id)).toBeUndefined();
  expect(await db.$count(schema.tasks, eq(schema.tasks.projectId, id))).toBe(0);
  expect(await db.$count(schema.people, eq(schema.people.projectId, id))).toBe(0);
});

test("does not leave an empty project when its first meeting fails", async () => {
  const invalid = { summary: "s", tasks: [task("Bad\u0000title", null)] };
  await expect(createProjectFromMeeting(db, "Ghost", "t", invalid)).rejects.toThrow();
  expect((await listProjects(db)).map((p) => p.name)).not.toContain("Ghost");
});
