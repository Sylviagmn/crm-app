// Signed, tamper-proof session tokens.
//
// The session cookie holds `<userId>.<hmac>` where the HMAC is computed with
// SESSION_SECRET. A client cannot forge a valid token without the secret, so an
// attacker can no longer impersonate a user by simply setting `userId=<id>`.
//
// Implemented with Web Crypto (not node:crypto) so it runs in BOTH the Next.js
// proxy/middleware (edge runtime) and route handlers (node runtime).

export const SESSION_COOKIE = "session";
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

// Resolved lazily (not at module load) so a production *build* without the env
// var doesn't crash; the check fires when a token is actually signed/verified.
function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production");
  }
  return "dev-insecure-secret-set-SESSION_SECRET-in-env";
}

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

let keyPromise: Promise<CryptoKey> | null = null;
function getKey(): Promise<CryptoKey> {
  if (!keyPromise) {
    keyPromise = crypto.subtle.importKey(
      "raw",
      encoder.encode(getSecret()),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
  }
  return keyPromise;
}

async function hmac(data: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await getKey(), encoder.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

// Constant-time string comparison to avoid leaking the signature via timing.
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signSession(userId: string): Promise<string> {
  return `${userId}.${await hmac(userId)}`;
}

export async function verifySession(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const userId = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmac(userId);
  return safeEqual(sig, expected) ? userId : null;
}

export function sessionCookieOptions(maxAge: number = DEFAULT_MAX_AGE) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

// The `lang` cookie is read by client code, so it must stay non-httpOnly.
export function langCookieOptions(maxAge: number = DEFAULT_MAX_AGE) {
  return {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
