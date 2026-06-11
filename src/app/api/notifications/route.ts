export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext } from "@/lib/org";

export async function GET() {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const [overdue, dueToday] = await Promise.all([
    prisma.activity.findMany({
      where: { orgId: ctx.orgId, status: { not: "DONE" }, dueDate: { lt: todayStart } },
      include: { contact: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { dueDate: "asc" },
      take: 20,
    }),
    prisma.activity.findMany({
      where: { orgId: ctx.orgId, status: { not: "DONE" }, dueDate: { gte: todayStart, lt: todayEnd } },
      include: { contact: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { dueDate: "asc" },
      take: 20,
    }),
  ]);

  return NextResponse.json({ overdue, dueToday });
}
