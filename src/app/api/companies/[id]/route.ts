export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite, canDelete } from "@/lib/org";
import { str, ValidationError } from "@/lib/validate";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const company = await prisma.company.findFirst({
    where: { id, orgId: ctx.orgId },
    include: {
      user: true,
      contacts: { orderBy: { createdAt: "desc" }, include: { user: true } },
      deals: {
        orderBy: { updatedAt: "desc" },
        include: {
          contact: true,
          user: true,
          activities: { orderBy: { createdAt: "desc" }, include: { user: true } },
        },
      },
    },
  });
  if (!company) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(company);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  const existing = await prisma.company.findFirst({ where: { id, orgId: ctx.orgId }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json().catch(() => ({}));
    const company = await prisma.company.update({
      where: { id },
      data: {
        name: str(body.name, "name", { required: true, max: 200 })!,
        industry: str(body.industry, "industry", { max: 120 }),
        website: str(body.website, "website", { max: 300 }),
        phone: str(body.phone, "phone", { max: 60 }),
        address: str(body.address, "address", { max: 400 }),
        country: str(body.country, "country", { max: 8 }),
      },
    });
    return NextResponse.json(company);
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

  const { count } = await prisma.company.deleteMany({ where: { id, orgId: ctx.orgId } });
  if (count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
