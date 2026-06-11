export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      contact: true,
      company: true,
      user: true,
      activities: { orderBy: { createdAt: "desc" }, include: { user: true } },
    },
  });
  if (!deal) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(deal);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const deal = await prisma.deal.update({
    where: { id },
    data: {
      title: body.title,
      value: body.value ? parseFloat(body.value) : null,
      stage: body.stage,
      country: body.country || null,
      contactId: body.contactId || null,
      companyId: body.companyId || null,
      closeDate: body.closeDate ? new Date(body.closeDate) : null,
      notes: body.notes || null,
    },
  });
  return NextResponse.json(deal);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.deal.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
