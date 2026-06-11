export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUserId } from "@/lib/auth";
import { str, num, oneOf, ValidationError } from "@/lib/validate";

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as const;

export async function GET() {
  const deals = await prisma.deal.findMany({
    orderBy: { createdAt: "desc" },
    include: { contact: true, company: true, user: true },
  });
  return NextResponse.json(deals);
}

export async function POST(req: Request) {
  try {
    const userId = await getAuthUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
        userId,
      },
    });
    return NextResponse.json(deal, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
