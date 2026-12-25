import "server-only";

import { cookies, headers } from "next/headers";

const COOKIE = "openai_key";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type ApiKeyStatus =
  | { source: "own"; lastFour: string }
  | { source: "server" }
  | { source: "none" };

/** The visitor's own key wins over the one configured on the server. */
export async function getApiKey(): Promise<string | undefined> {
  return (await getOwnKey()) ?? (process.env.OPENAI_API_KEY || undefined);
}

/** Safe to send to the browser: never contains the key itself. */
export async function getApiKeyStatus(): Promise<ApiKeyStatus> {
  const own = await getOwnKey();
  if (own) return { source: "own", lastFour: own.slice(-4) };
  return { source: process.env.OPENAI_API_KEY ? "server" : "none" };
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

async function getOwnKey() {
  return (await cookies()).get(COOKIE)?.value || undefined;
}
