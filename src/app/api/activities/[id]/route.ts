export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite, canDelete } from "@/lib/org";
import { oneOf, ValidationError } from "@/lib/validate";

const ACTIVITY_TYPES = ["CALL", "EMAIL", "MEETING", "TASK", "NOTE"] as const;
const ACTIVITY_STATUS = ["OPEN", "IN_PROGRESS", "DONE"] as const;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const activity = await prisma.activity.findFirst({
    where: { id, orgId: ctx.orgId },
    include: { contact: true, deal: true, user: true },
  });
  if (!activity) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(activity);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const existing = await prisma.activity.findFirst({ where: { id, orgId: ctx.orgId }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json().catch(() => ({}));
    // Partial update: only fields present in the body are touched.
    const activity = await prisma.activity.update({
      where: { id },
      data: {
        status: body.status ? oneOf(body.status, ACTIVITY_STATUS, "status") : undefined,
        type: body.type ? oneOf(body.type, ACTIVITY_TYPES, "type") : undefined,
        title: body.title || undefined,
        notes: body.notes !== undefined ? body.notes || null : undefined,
        dueDate: body.dueDate !== undefined ? (body.dueDate ? new Date(body.dueDate) : null) : undefined,
        contactId: body.contactId !== undefined ? body.contactId || null : undefined,
        dealId: body.dealId !== undefined ? body.dealId || null : undefined,
      },
    });
    return NextResponse.json(activity);
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canDelete(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const { count } = await prisma.activity.deleteMany({ where: { id, orgId: ctx.orgId } });
  if (count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
