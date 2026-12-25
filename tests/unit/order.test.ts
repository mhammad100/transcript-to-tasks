import { expect, test } from "vitest";

import { placeTask, positionOf } from "@/lib/board/order";
import type { BoardTask, TaskStatus } from "@/lib/board/schema";

const task = (id: string, status: TaskStatus, position: number): BoardTask => ({
  id,
  status,
  position,
  title: id,
  deadline: null,
  personIds: [],
});

const tasks = [
  task("a", "todo", 1),
  task("b", "todo", 2),
  task("c", "todo", 3),
  task("d", "done", 1),
];

const column = (list: BoardTask[], status: TaskStatus) =>
  list.filter((t) => t.status === status).map((t) => t.id);

test("reorders within a column in both directions", () => {
  const down = placeTask(tasks, "a", "b");
  expect(column(down, "todo")).toEqual(["b", "a", "c"]);
  expect(positionOf(down, "a")).toBe(2.5);

  const up = placeTask(tasks, "c", "a");
  expect(column(up, "todo")).toEqual(["c", "a", "b"]);
  expect(positionOf(up, "c")).toBe(0);
});

test("moves above a task in another column", () => {
  const moved = placeTask(tasks, "b", "d");
  expect(column(moved, "todo")).toEqual(["a", "c"]);
  expect(column(moved, "done")).toEqual(["b", "d"]);
  expect(positionOf(moved, "b")).toBe(0);
});

test("moves to the end of a column, or into an empty one", () => {
  const last = placeTask(tasks, "a", "done");
  expect(column(last, "done")).toEqual(["d", "a"]);
  expect(positionOf(last, "a")).toBe(2);

  const only = placeTask(tasks, "a", "in_progress");
  expect(column(only, "in_progress")).toEqual(["a"]);
  expect(positionOf(only, "a")).toBe(1);
});

test("returns the same list when nothing changes", () => {
  expect(placeTask(tasks, "a", "a")).toBe(tasks);
  expect(placeTask(tasks, "c", "todo")).toBe(tasks);
  expect(placeTask(tasks, "a", "unknown")).toBe(tasks);
});
