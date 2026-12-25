import { relations } from "drizzle-orm";
import {
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/*
 * Row-level security is on with no policies, which blocks Supabase's public API.
 * The app's own server connects as the table owner, which bypasses it.
 */

const id = () => uuid().primaryKey().defaultRandom();
const createdAt = () =>
  timestamp({ withTimezone: true }).notNull().defaultNow();
const projectId = () =>
  uuid()
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" });

export const taskStatus = pgEnum("task_status", [
  "todo",
  "in_progress",
  "done",
]);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    name: text().notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.updatedAt)],
).enableRLS();

/** One processed transcript. A project can have many. */
export const meetings = pgTable(
  "meetings",
  {
    id: id(),
    projectId: projectId(),
    transcript: text().notNull(),
    summary: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.projectId, t.createdAt)],
).enableRLS();

export const people = pgTable(
  "people",
  {
    id: id(),
    projectId: projectId(),
    name: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.projectId, t.name)],
).enableRLS();

export const tasks = pgTable(
  "tasks",
  {
    id: id(),
    projectId: projectId(),
    /** Null for tasks the user added by hand. */
    meetingId: uuid().references(() => meetings.id, { onDelete: "set null" }),
    title: text().notNull(),
    /** The words used in the meeting, e.g. "Friday". Never a computed date. */
    deadline: text(),
    status: taskStatus().notNull().default("todo"),
    /** Fractional, so moving a card between two others updates only that card. */
    position: doublePrecision().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.projectId, t.status, t.position),
    index().on(t.meetingId),
  ],
).enableRLS();

export const taskAssignees = pgTable(
  "task_assignees",
  {
    taskId: uuid()
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    personId: uuid()
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.taskId, t.personId] }),
    index().on(t.personId),
  ],
).enableRLS();

/**
 * Tokens billed for one reply from the model, including replies that could not
 * be used. Not linked to a project, so the record outlives it.
 */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: id(),
    model: text().notNull(),
    /** Whose OpenAI account paid: the visitor's own, or the server's. */
    keySource: text({ enum: ["own", "server"] }).notNull(),
    /** Identifies a visitor's own key without revealing it. Null for the server's. */
    keyFingerprint: text(),
    /** "completed", or the code of the error shown to the user. */
    outcome: text().notNull(),
    inputTokens: integer().notNull(),
    /** Part of inputTokens, billed at a lower rate. */
    cachedInputTokens: integer().notNull(),
    outputTokens: integer().notNull(),
    /** Part of outputTokens. */
    reasoningTokens: integer().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.keyFingerprint)],
).enableRLS();

export const projectRelations = relations(projects, ({ many }) => ({
  meetings: many(meetings),
  people: many(people),
  tasks: many(tasks),
}));

export const meetingRelations = relations(meetings, ({ one }) => ({
  project: one(projects, {
    fields: [meetings.projectId],
    references: [projects.id],
  }),
}));

export const peopleRelations = relations(people, ({ one }) => ({
  project: one(projects, {
    fields: [people.projectId],
    references: [projects.id],
  }),
}));

export const taskRelations = relations(tasks, ({ one, many }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
  assignees: many(taskAssignees),
}));

export const taskAssigneeRelations = relations(taskAssignees, ({ one }) => ({
  task: one(tasks, { fields: [taskAssignees.taskId], references: [tasks.id] }),
}));
