export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, parseInt(searchParams.get("limit") ?? "50"));
  const skip = (page - 1) * limit;
  const paginate = searchParams.has("page");

  const where = q ? {
    OR: [
      { name: { contains: q, mode: "insensitive" as const } },
      { industry: { contains: q, mode: "insensitive" as const } },
    ],
  } : {};

  if (paginate) {
    const [companies, total] = await Promise.all([
      prisma.company.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit, include: { user: true, _count: { select: { contacts: true, deals: true } } } }),
      prisma.company.count({ where }),
    ]);
    return NextResponse.json({ data: companies, total, page, limit, pages: Math.ceil(total / limit) });
  }

  const companies = await prisma.company.findMany({
    where, orderBy: { createdAt: "desc" }, take: q ? 20 : undefined,
    include: { user: true, _count: { select: { contacts: true, deals: true } } },
  });
  return NextResponse.json(companies);
}

export async function POST(req: Request) {
  const body = await req.json();
  const company = await prisma.company.create({
    data: {
      name: body.name,
      industry: body.industry || null,
      website: body.website || null,
      phone: body.phone || null,
      address: body.address || null,
      country: body.country || null,
      userId: body.userId || null,
    },
  });
  return NextResponse.json(company, { status: 201 });
}
