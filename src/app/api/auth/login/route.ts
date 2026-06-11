export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, hashPassword } from "@/lib/password";
import { signSession, SESSION_COOKIE, sessionCookieOptions, langCookieOptions } from "@/lib/session";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  // Blunt online password guessing: 10 attempts / minute / IP.
  const rl = checkRateLimit(`login:${clientIp(req)}`, 10, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } },
    );
  }

  const { email, password } = await req.json().catch(() => ({}));
  if (!email || typeof email !== "string") {
    return NextResponse.json({ error: "Email required" }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });

  // Account exists via Google but has no password set.
  if (user && !user.password && user.googleId) {
    return NextResponse.json(
      { error: "Use Google sign-in for this account.", useGoogle: true },
      { status: 401 },
    );
  }

  // Generic message to avoid revealing which emails are registered.
  if (!user || !user.password) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const { ok, needsRehash } = await verifyPassword(typeof password === "string" ? password : "", user.password);
  if (!ok) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  // Transparently upgrade legacy SHA-256 hashes to scrypt.
  if (needsRehash && typeof password === "string") {
    await prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(password) } });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await signSession(user.id), sessionCookieOptions());
  res.cookies.set("lang", user.language, langCookieOptions());
  return res;
}
