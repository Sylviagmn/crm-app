// Server-side helpers to read the authenticated identity.
//
// The proxy (src/proxy.ts) cryptographically verifies the session cookie and,
// only when valid, forwards the user id in the `x-user-id` request header.
// Route handlers and server components must derive identity from HERE, never
// from the request body or a raw cookie.

import { headers } from "next/headers";

export async function getAuthUserId(): Promise<string | null> {
  const h = await headers();
  return h.get("x-user-id") || null;
}
