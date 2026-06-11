export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const users = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(
    users.map(({ password, googleId, ...u }) => ({ ...u, hasPassword: !!password, hasGoogle: !!googleId }))
  );
}

export async function POST(req: Request) {
  const body = await req.json();
  const initials = body.name
    .split(" ")
    .map((w: string) => w[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");
  const colors = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#06B6D4", "#EC4899"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const user = await prisma.user.create({
    data: { name: body.name, email: body.email || null, language: body.language || "de", initials, color },
  });
  const { password, ...safe } = user;
  void password;
  return NextResponse.json({ ...safe, hasPassword: false }, { status: 201 });
}
