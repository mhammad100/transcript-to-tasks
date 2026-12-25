"use server";

import { z } from "zod";

import * as db from "@/db/board";
import { getDb } from "@/db/client";
import {
  personNameSchema,
  TASK_STATUSES,
  taskInputSchema,
} from "@/lib/board/schema";

import { FAILED, save, type ActionResult } from "./result";

type TaskFields = z.input<typeof taskInputSchema>;

export async function createTask(
  projectId: string,
  fields: TaskFields,
): Promise<ActionResult> {
  const input = z.tuple([z.uuid(), taskInputSchema]).safeParse([projectId, fields]);
  if (!input.success) return { error: input.error.issues[0].message };

  return save(() => db.createTask(getDb(), ...input.data));
}

export async function updateTask(
  taskId: string,
  fields: TaskFields,
): Promise<ActionResult> {
  const input = z.tuple([z.uuid(), taskInputSchema]).safeParse([taskId, fields]);
  if (!input.success) return { error: input.error.issues[0].message };

  return save(async () => {
    const exists = await db.updateTask(getDb(), ...input.data);
    if (!exists) return { error: "This task was deleted." };
  });
}

export async function moveTask(
  taskId: string,
  status: string,
  position: number,
): Promise<ActionResult> {
  const input = z
    .tuple([z.uuid(), z.enum(TASK_STATUSES), z.number()])
    .safeParse([taskId, status, position]);
  if (!input.success) return { error: FAILED };

  return save(() => db.moveTask(getDb(), ...input.data));
}

export async function deleteTask(taskId: string): Promise<ActionResult> {
  const input = z.uuid().safeParse(taskId);
  if (!input.success) return { error: FAILED };

  return save(() => db.deleteTask(getDb(), input.data));
}

export async function addPerson(
  projectId: string,
  name: string,
): Promise<ActionResult & { personId?: string }> {
  const input = z.tuple([z.uuid(), personNameSchema]).safeParse([projectId, name]);
  if (!input.success) return { error: input.error.issues[0].message };

  let personId: string | undefined;
  const result = await save(async () => {
    const id = await db.addPerson(getDb(), ...input.data);
    if (!id) return { error: "Someone with this name is already here." };
    personId = id;
  });
  return { ...result, personId };
}

export async function removePerson(personId: string): Promise<ActionResult> {
  const input = z.uuid().safeParse(personId);
  if (!input.success) return { error: FAILED };

  return save(() => db.removePerson(getDb(), input.data));
}
