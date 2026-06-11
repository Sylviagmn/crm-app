export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserId } from "@/lib/auth";
import { str, oneOf, ValidationError } from "@/lib/validate";

const ACTIVITY_TYPES = ["CALL", "EMAIL", "MEETING", "TASK", "NOTE"] as const;
const ACTIVITY_STATUS = ["OPEN", "IN_PROGRESS", "DONE"] as const;

export async function GET() {
  const activities = await prisma.activity.findMany({
    orderBy: { createdAt: "desc" },
    include: { contact: true, deal: true, user: true },
  });
  return NextResponse.json(activities);
}

export async function POST(req: Request) {
  try {
    const userId = await getAuthUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const activity = await prisma.activity.create({
      data: {
        type: oneOf(body.type, ACTIVITY_TYPES, "type"),
        title: str(body.title, "title", { required: true, max: 200 })!,
        notes: str(body.notes, "notes", { max: 10000 }),
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        status: oneOf(body.status, ACTIVITY_STATUS, "status", "OPEN"),
        lang: str(body.lang, "lang", { max: 8 }),
        contactId: str(body.contactId, "contactId", { max: 64 }),
        dealId: str(body.dealId, "dealId", { max: 64 }),
        userId,
      },
    });
    return NextResponse.json(activity, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
