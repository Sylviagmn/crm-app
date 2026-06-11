export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const activities = await prisma.activity.findMany({
    orderBy: { createdAt: "desc" },
    include: { contact: true, deal: true, user: true },
  });
  return NextResponse.json(activities);
}

export async function POST(req: Request) {
  const body = await req.json();
  const activity = await prisma.activity.create({
    data: {
      type: body.type,
      title: body.title,
      notes: body.notes || null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      status: body.status || "OPEN",
      lang: body.lang || null,
      contactId: body.contactId || null,
      dealId: body.dealId || null,
      userId: body.userId || null,
    },
  });
  return NextResponse.json(activity, { status: 201 });
}
