import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, test } from "vitest";

import {
  addPerson,
  createTask,
  deleteTask,
  moveTask,
  removePerson,
  updateTask,
} from "@/db/board";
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
import { getSpending, saveUsage } from "@/db/usage";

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

test("counts each project's tasks for the sidebar", async () => {
  const { id } = await createProject(db, "Counted");
  const extraction = { summary: "s", tasks: [task("A", null), task("B", null)] };
  await saveMeeting(db, id, "t", extraction);
  const [first] = (await getBoard(db, id))!.tasks;
  await moveTask(db, first.id, "done", 1);
  const empty = await createProject(db, "Empty");

  const list = await listProjects(db);
  expect(list.find((p) => p.id === id)).toMatchObject({ taskCount: 2, doneCount: 1 });
  expect(list.find((p) => p.id === empty.id)).toMatchObject({ taskCount: 0, doneCount: 0 });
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

test("adds, edits, moves and deletes tasks", async () => {
  const { id } = await createProject(db, "Board");
  const anna = (await addPerson(db, id, "Anna"))!;
  const input = { deadline: null, status: "todo" as const, personIds: [] };
  await createTask(db, id, { ...input, title: "One", personIds: [anna] });
  await createTask(db, id, { ...input, title: "Two" });
  const load = async () =>
    (await getBoard(db, id))!.tasks.map((t) => [
      t.title,
      t.status,
      t.position,
      t.assignees.map((a) => a.personId),
    ]);
  expect(await load()).toEqual([
    ["One", "todo", 1, [anna]],
    ["Two", "todo", 2, []],
  ]);

  const [one, two] = (await getBoard(db, id))!.tasks;
  await moveTask(db, two.id, "todo", 0.5);
  await updateTask(db, one.id, { ...input, title: "Uno", status: "done" });
  expect(await load()).toEqual([
    ["Two", "todo", 0.5, []],
    ["Uno", "done", 1, []],
  ]);

  await deleteTask(db, two.id);
  expect(await load()).toEqual([["Uno", "done", 1, []]]);
  expect(await updateTask(db, two.id, { ...input, title: "Gone" })).toBe(false);
});

test("keeps a removed person's tasks and rejects duplicate names", async () => {
  const { id } = await createProject(db, "People");
  const anna = (await addPerson(db, id, "Anna"))!;
  expect(await addPerson(db, id, "Anna")).toBeNull();
  const input = { deadline: null, status: "todo" as const, personIds: [anna] };
  await createTask(db, id, { ...input, title: "Call" });
  await removePerson(db, anna);
  expect(await getBoard(db, id)).toMatchObject({
    people: [],
    tasks: [{ title: "Call", assignees: [] }],
  });
});

test("cannot assign someone from another project", async () => {
  const one = await createProject(db, "Mine");
  const two = await createProject(db, "Other");
  const outsider = (await addPerson(db, two.id, "Eve"))!;
  await createTask(db, one.id, {
    title: "Call",
    deadline: null,
    status: "todo",
    personIds: [outsider],
  });
  expect((await getBoard(db, one.id))!.tasks[0].assignees).toEqual([]);
});

test("stores token usage", async () => {
  const usage = {
    model: "gpt-5.4-mini",
    keySource: "server",
    outcome: "completed",
    inputTokens: 900,
    cachedInputTokens: 200,
    outputTokens: 300,
    reasoningTokens: 120,
  } as const;
  await saveUsage(db, usage);
  expect(await db.select().from(schema.aiUsage)).toMatchObject([usage]);
});

test("adds up spending separately for each visitor's key", async () => {
  const usage = {
    model: "gpt-5.4-mini",
    keySource: "own",
    outcome: "completed",
    inputTokens: 1_000_000,
    cachedInputTokens: 0,
    outputTokens: 100_000,
    reasoningTokens: 0,
  } as const;
  await saveUsage(db, { ...usage, keyFingerprint: "a" });
  await saveUsage(db, { ...usage, keyFingerprint: "a", outcome: "refused" });
  await saveUsage(db, { ...usage, keyFingerprint: "b" });

  const spending = await getSpending(db, "a");
  expect(spending?.requests).toBe(2);
  expect(spending?.dollars).toBeCloseTo(2.4); // 2 x ($0.75 + $0.45)
  expect(await getSpending(db, "new")).toEqual({ requests: 0, dollars: 0 });

  await saveUsage(db, { ...usage, keyFingerprint: "a", model: "unknown" });
  expect(await getSpending(db, "a")).toBeUndefined();
});
