export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

function verifyPassword(plain: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const check = createHash("sha256").update(salt + plain).digest("hex");
  return check === hash;
}

export async function POST(req: Request) {
  const { userId, email, password } = await req.json();

  const user = email
    ? await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } })
    : await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (user.password) {
    if (!password) return NextResponse.json({ error: "Password required", needsPassword: true }, { status: 401 });
    if (!verifyPassword(password, user.password)) {
      return NextResponse.json({ error: "Wrong password" }, { status: 401 });
    }
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("userId", user.id, { path: "/", maxAge: 31536000, sameSite: "lax" });
  res.cookies.set("lang", user.language, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}
