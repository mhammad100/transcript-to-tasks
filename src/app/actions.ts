"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db/client";
import * as db from "@/db/projects";
import { projectNameSchema } from "@/lib/extraction/schema";

type ActionResult = { error?: string };

const FAILED = "Something went wrong. Please try again.";

export async function renameProject(
  id: string,
  name: string,
): Promise<ActionResult> {
  const input = z.tuple([z.uuid(), projectNameSchema]).safeParse([id, name]);
  if (!input.success) return { error: input.error.issues[0].message };

  return run(() => db.renameProject(getDb(), ...input.data));
}

export async function deleteProject(id: string): Promise<ActionResult> {
  const input = z.uuid().safeParse(id);
  if (!input.success) return { error: FAILED };

  return run(() => db.deleteProject(getDb(), input.data));
}

async function run(change: () => Promise<void>): Promise<ActionResult> {
  try {
    await change();
  } catch {
    return { error: FAILED };
  }
  refresh();
  return {};
}
