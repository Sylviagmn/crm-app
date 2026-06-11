export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite } from "@/lib/org";
import { str, oneOf, ValidationError } from "@/lib/validate";

const ACTIVITY_TYPES = ["CALL", "EMAIL", "MEETING", "TASK", "NOTE"] as const;
const ACTIVITY_STATUS = ["OPEN", "IN_PROGRESS", "DONE"] as const;

export async function GET() {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const activities = await prisma.activity.findMany({
    where: { orgId: ctx.orgId },
    orderBy: { createdAt: "desc" },
    include: { contact: true, deal: true, user: true },
  });
  return NextResponse.json(activities);
}

export async function POST(req: Request) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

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
        orgId: ctx.orgId,
        userId: ctx.userId,
      },
    });
    return NextResponse.json(activity, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
