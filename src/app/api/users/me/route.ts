export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserId } from "@/lib/auth";

// Returns the currently authenticated user (no secrets).
export async function GET() {
  const id = await getAuthUserId();
  if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { password, googleId, ...safe } = user;
  return NextResponse.json({ ...safe, hasPassword: !!password, hasGoogle: !!googleId });
}
