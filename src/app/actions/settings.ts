"use server";

import OpenAI from "openai";
import { z } from "zod";

import { removeOwnKey, setOwnKey } from "@/lib/api-key";
import { MODEL } from "@/lib/extraction/extract";

import type { ActionResult } from "./result";

const keySchema = z
  .string()
  .trim()
  .regex(/^[\x21-\x7e]{20,500}$/)
  .refine((key) => !key.includes(";"));

/** Checks the key with OpenAI (free of charge) before keeping it. */
export async function saveApiKey(value: string): Promise<ActionResult> {
  const input = keySchema.safeParse(value);
  if (!input.success) return { error: "This doesn't look like an OpenAI API key." };

  try {
    const openai = new OpenAI({ apiKey: input.data, timeout: 10_000, maxRetries: 1 });
    await openai.models.retrieve(MODEL);
  } catch (error) {
    if (error instanceof OpenAI.AuthenticationError) {
      return { error: "OpenAI didn't accept this key. Check that you copied all of it." };
    }
    if (error instanceof OpenAI.NotFoundError) {
      return { error: `This key doesn't have access to the ${MODEL} model.` };
    }
    // Restricted keys may not be allowed to look up models but still work.
    if (!(error instanceof OpenAI.PermissionDeniedError)) {
      return { error: "We couldn't check the key with OpenAI. Please try again." };
    }
  }

  await setOwnKey(input.data);
  return {};
}

export async function deleteApiKey(): Promise<ActionResult> {
  await removeOwnKey();
  return {};
}
