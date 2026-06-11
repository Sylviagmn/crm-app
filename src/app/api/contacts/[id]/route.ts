export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite, canDelete } from "@/lib/org";
import { str, email as parseEmail, oneOf, ValidationError } from "@/lib/validate";

const STATUSES = ["COLD_LEAD", "WARM_LEAD", "HOT_LEAD", "PROSPECT", "SIGNED"] as const;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const contact = await prisma.contact.findFirst({
    where: { id, orgId: ctx.orgId },
    include: {
      company: true,
      user: true,
      activities: { orderBy: { createdAt: "desc" }, include: { user: true } },
      deals: { orderBy: { updatedAt: "desc" }, include: { user: true } },
    },
  });
  if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(contact);
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  // Confirm the record belongs to the caller's org before mutating it.
  const existing = await prisma.contact.findFirst({ where: { id, orgId: ctx.orgId }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json().catch(() => ({}));
    const contact = await prisma.contact.update({
      where: { id },
      data: {
        firstName: str(body.firstName, "firstName", { required: true, max: 120 })!,
        lastName: str(body.lastName, "lastName", { max: 120 }) ?? "",
        email: parseEmail(body.email, "email"),
        phone: str(body.phone, "phone", { max: 60 }),
        jobTitle: str(body.jobTitle, "jobTitle", { max: 160 }),
        companyId: str(body.companyId, "companyId", { max: 64 }),
        status: body.status ? oneOf(body.status, STATUSES, "status") : undefined,
        country: str(body.country, "country", { max: 8 }),
        notes: str(body.notes, "notes", { max: 10000 }),
      },
    });
    return NextResponse.json(contact);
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

  // deleteMany scoped by org → a foreign id simply deletes nothing (404).
  const { count } = await prisma.contact.deleteMany({ where: { id, orgId: ctx.orgId } });
  if (count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(null, { status: 204 });
}
