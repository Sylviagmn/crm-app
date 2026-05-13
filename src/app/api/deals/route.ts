import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const deals = await prisma.deal.findMany({ orderBy: { createdAt: "desc" }, include: { contact: true, company: true } });
  return NextResponse.json(deals);
}

export async function POST(req: Request) {
  const body = await req.json();
  const deal = await prisma.deal.create({
    data: {
      title: body.title,
      value: body.value ? parseFloat(body.value) : null,
      stage: body.stage || "LEAD",
      contactId: body.contactId || null,
      companyId: body.companyId || null,
    },
  });
  return NextResponse.json(deal, { status: 201 });
}
