export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(salt + plain).digest("hex");
  return `${salt}:${hash}`;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const name = body.name?.trim();
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const initials = name.split(" ").map((w: string) => w[0]?.toUpperCase() ?? "").filter(Boolean).slice(0, 2).join("");

  const data: Record<string, unknown> = {
    name,
    email: body.email || null,
    language: body.language || "de",
    initials: initials || "?",
  };

  if (body.password && body.password.trim().length >= 4) {
    data.password = hashPassword(body.password.trim());
  }

  const { password: _pw, ...user } = await prisma.user.update({ where: { id }, data });
  return NextResponse.json({ ...user, hasPassword: !!_pw });
}
