import "server-only";

import { createHash } from "node:crypto";

import { cookies, headers } from "next/headers";

const COOKIE = "openai_key";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type ApiKey = { key: string; source: "own" | "server" };

/** A key configured on the server is always used. Otherwise visitors bring their own. */
export async function getApiKey(): Promise<ApiKey | undefined> {
  // Read first: it keeps the pages that depend on this from being prerendered.
  const own = (await cookies()).get(COOKIE)?.value;
  const server = process.env.OPENAI_API_KEY?.trim();
  if (server) return { key: server, source: "server" };
  return own ? { key: own, source: "own" } : undefined;
}

/**
 * Tells one visitor's usage from another's without storing their key. Keys are
 * long and random, so they cannot be worked out from this.
 */
export function fingerprint(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

/** Kept only in the visitor's browser, in a cookie that page scripts cannot read. */
export async function setOwnKey(key: string) {
  const protocol = (await headers()).get("x-forwarded-proto") ?? "";
  (await cookies()).set(COOKIE, key, {
    httpOnly: true,
    sameSite: "strict",
    secure: protocol.startsWith("https"),
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function removeOwnKey() {
  (await cookies()).delete(COOKIE);
}
