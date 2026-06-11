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
      { firstName: { contains: q, mode: "insensitive" as const } },
      { lastName: { contains: q, mode: "insensitive" as const } },
      { email: { contains: q, mode: "insensitive" as const } },
      { jobTitle: { contains: q, mode: "insensitive" as const } },
      { company: { name: { contains: q, mode: "insensitive" as const } } },
    ],
  } : {};

  if (paginate) {
    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: limit, include: { company: true, user: true } }),
      prisma.contact.count({ where }),
    ]);
    return NextResponse.json({ data: contacts, total, page, limit, pages: Math.ceil(total / limit) });
  }

  const contacts = await prisma.contact.findMany({
    where, orderBy: { createdAt: "desc" }, take: q ? 20 : undefined,
    include: { company: true, user: true },
  });
  return NextResponse.json(contacts);
}

export async function POST(req: Request) {
  const body = await req.json();
  const contact = await prisma.contact.create({
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email || null,
      phone: body.phone || null,
      jobTitle: body.jobTitle || null,
      country: body.country || null,
      status: body.status || "COLD_LEAD",
      notes: body.notes || null,
      companyId: body.companyId || null,
      userId: body.userId || null,
    },
  });
  return NextResponse.json(contact, { status: 201 });
}
