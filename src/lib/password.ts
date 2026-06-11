// Password hashing with scrypt (node built-in, no extra dependency).
//
// scrypt is memory-hard and far slower to brute-force than the previous single
// round of salted SHA-256. Legacy `salt:sha256` hashes are still verified so
// existing accounts keep working, and are transparently upgraded on next login
// (see `needsRehash`).

import { scrypt, randomBytes, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);
const KEYLEN = 64;

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(plain, salt, KEYLEN)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(
  plain: string,
  stored: string,
): Promise<{ ok: boolean; needsRehash: boolean }> {
  if (stored.startsWith("scrypt$")) {
    const [, salt, hash] = stored.split("$");
    if (!salt || !hash) return { ok: false, needsRehash: false };
    const derived = (await scryptAsync(plain, salt, KEYLEN)) as Buffer;
    const expected = Buffer.from(hash, "hex");
    const ok = expected.length === derived.length && timingSafeEqual(expected, derived);
    return { ok, needsRehash: false };
  }

  // Legacy format: `<salt>:<sha256(salt+plain)>`
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return { ok: false, needsRehash: false };
  const check = createHash("sha256").update(salt + plain).digest("hex");
  const a = Buffer.from(check, "hex");
  const b = Buffer.from(hash, "hex");
  const ok = a.length === b.length && timingSafeEqual(a, b);
  return { ok, needsRehash: ok }; // upgrade to scrypt once verified
}
