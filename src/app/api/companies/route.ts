export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite } from "@/lib/org";
import { str, ValidationError } from "@/lib/validate";

export async function GET(req: Request) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, parseInt(searchParams.get("limit") ?? "50"));
  const skip = (page - 1) * limit;
  const paginate = searchParams.has("page");

  const where = q ? {
    AND: [
      { orgId: ctx.orgId },
      { OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { industry: { contains: q, mode: "insensitive" as const } },
      ] },
    ],
  } : { orgId: ctx.orgId };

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
  try {
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const company = await prisma.company.create({
      data: {
        name: str(body.name, "name", { required: true, max: 200 })!,
        industry: str(body.industry, "industry", { max: 120 }),
        website: str(body.website, "website", { max: 300 }),
        phone: str(body.phone, "phone", { max: 60 }),
        address: str(body.address, "address", { max: 400 }),
        country: str(body.country, "country", { max: 8 }),
        orgId: ctx.orgId,
        userId: ctx.userId,
      },
    });
    return NextResponse.json(company, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
