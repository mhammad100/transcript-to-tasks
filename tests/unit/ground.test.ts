import { expect, test } from "vitest";

import { groundExtraction } from "@/lib/extraction/ground";

const ground = (
  transcript: string,
  assignee: string | null,
  deadline: string | null = null,
) =>
  groundExtraction(
    { summary: "s", tasks: [{ task: "t", assignee, deadline }] },
    transcript,
  ).tasks[0];

test("keeps names and deadlines that appear in the transcript", () => {
  expect(ground("Anna sends it by Friday.", "Anna", "by Friday")).toEqual({
    task: "t",
    assignee: "Anna",
    deadline: "by Friday",
  });
});

test("removes invented names and deadlines", () => {
  expect(ground("Someone should send it.", "Anna", "Friday")).toEqual({
    task: "t",
    assignee: null,
    deadline: null,
  });
});

test("checks each person on a shared task separately", () => {
  expect(ground("Anna and Boris do it.", "Anna, Boris, Carl").assignee).toBe(
    "Anna, Boris",
  );
});

test("ignores case, line breaks and curly quotes when matching", () => {
  expect(ground("O\u2019Neil: end of\nnext week", "O'Neil", "End of next week")).toEqual({
    task: "t",
    assignee: "O'Neil",
    deadline: "End of next week",
  });
});

test("treats blank values as unknown and drops blank tasks", () => {
  expect(ground("Anna", " ", "")).toMatchObject({ assignee: null, deadline: null });
  const blank = { task: " ", assignee: null, deadline: null };
  expect(groundExtraction({ summary: "s", tasks: [blank] }, "x").tasks).toEqual([]);
});
