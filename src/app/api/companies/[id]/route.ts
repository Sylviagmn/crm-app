export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const company = await prisma.company.findUnique({
    where: { id },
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
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const company = await prisma.company.update({
    where: { id },
    data: {
      name: body.name,
      industry: body.industry || null,
      website: body.website || null,
      phone: body.phone || null,
      address: body.address || null,
      country: body.country || null,
    },
  });
  return NextResponse.json(company);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.company.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
