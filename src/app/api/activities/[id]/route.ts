export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const activity = await prisma.activity.findUnique({
    where: { id },
    include: { contact: true, deal: true, user: true },
  });
  if (!activity) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(activity);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const activity = await prisma.activity.update({
    where: { id },
    data: {
      status: body.status || undefined,
      type: body.type || undefined,
      title: body.title || undefined,
      notes: body.notes !== undefined ? body.notes || null : undefined,
      dueDate: body.dueDate !== undefined ? (body.dueDate ? new Date(body.dueDate) : null) : undefined,
      contactId: body.contactId !== undefined ? body.contactId || null : undefined,
      dealId: body.dealId !== undefined ? body.dealId || null : undefined,
    },
  });
  return NextResponse.json(activity);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.activity.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
