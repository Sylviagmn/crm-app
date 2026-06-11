export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite, canDelete } from "@/lib/org";
import { str, num, oneOf, ValidationError } from "@/lib/validate";

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as const;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const deal = await prisma.deal.findFirst({
    where: { id, orgId: ctx.orgId },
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
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const existing = await prisma.deal.findFirst({ where: { id, orgId: ctx.orgId }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json().catch(() => ({}));
    const deal = await prisma.deal.update({
      where: { id },
      data: {
        title: str(body.title, "title", { required: true, max: 200 })!,
        value: num(body.value, "value"),
        stage: body.stage ? oneOf(body.stage, STAGES, "stage") : undefined,
        country: str(body.country, "country", { max: 8 }),
        contactId: str(body.contactId, "contactId", { max: 64 }),
        companyId: str(body.companyId, "companyId", { max: 64 }),
        closeDate: body.closeDate ? new Date(body.closeDate) : null,
        notes: str(body.notes, "notes", { max: 10000 }),
      },
    });
    return NextResponse.json(deal);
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

  const { count } = await prisma.deal.deleteMany({ where: { id, orgId: ctx.orgId } });
  if (count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
