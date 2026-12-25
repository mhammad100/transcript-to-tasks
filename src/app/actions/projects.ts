"use server";

import { z } from "zod";

import { getDb } from "@/db/client";
import * as db from "@/db/projects";
import { projectNameSchema } from "@/lib/extraction/schema";

import { FAILED, save, type ActionResult } from "./result";

export async function renameProject(
  id: string,
  name: string,
): Promise<ActionResult> {
  const input = z.tuple([z.uuid(), projectNameSchema]).safeParse([id, name]);
  if (!input.success) return { error: input.error.issues[0].message };

  return save(() => db.renameProject(getDb(), ...input.data));
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const input = z.uuid().safeParse(id);
  if (!input.success) return { error: FAILED };

  return save(() => db.deleteProject(getDb(), input.data));
}
