export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite } from "@/lib/org";
import { str, num, oneOf, ValidationError } from "@/lib/validate";

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as const;

export async function GET() {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const deals = await prisma.deal.findMany({
    where: { orgId: ctx.orgId },
    orderBy: { createdAt: "desc" },
    include: { contact: true, company: true, user: true },
  });
  return NextResponse.json(deals);
}

export async function POST(req: Request) {
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const deal = await prisma.deal.create({
      data: {
        title: str(body.title, "title", { required: true, max: 200 })!,
        value: num(body.value, "value"),
        stage: oneOf(body.stage, STAGES, "stage", "LEAD"),
        notes: str(body.notes, "notes", { max: 10000 }),
        country: str(body.country, "country", { max: 8 }),
        contactId: str(body.contactId, "contactId", { max: 64 }),
        companyId: str(body.companyId, "companyId", { max: 64 }),
        orgId: ctx.orgId,
        userId: ctx.userId,
      },
    });
    return NextResponse.json(deal, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
