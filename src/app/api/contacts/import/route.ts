export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite } from "@/lib/org";

type Row = {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  company?: string;
  country?: string;
  status?: string;
};

const VALID_STATUSES = ["COLD_LEAD", "WARM_LEAD", "HOT_LEAD", "PROSPECT", "SIGNED"];

export async function POST(req: Request) {
  // Imported records belong to the caller's org, not a body-supplied id.
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { userId, orgId } = ctx;

  const { rows } = await req.json().catch(() => ({})) as { rows?: Row[] };
  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json({ error: "No rows" }, { status: 400 });
  }

  const created: string[] = [];
  const skipped: string[] = [];

  for (const row of rows) {
    if (!row.firstName?.trim()) { skipped.push(`${row.email ?? "?"} (kein Vorname)`); continue; }

    // Find or create company if provided
    let companyId: string | null = null;
    if (row.company?.trim()) {
      const existing = await prisma.company.findFirst({ where: { orgId, name: { equals: row.company.trim(), mode: "insensitive" } } });
      if (existing) {
        companyId = existing.id;
      } else {
        const newCo = await prisma.company.create({ data: { name: row.company.trim(), orgId, userId } });
        companyId = newCo.id;
      }
    }

    // Skip if email already exists in this org
    if (row.email?.trim()) {
      const exists = await prisma.contact.findFirst({ where: { orgId, email: { equals: row.email.trim(), mode: "insensitive" } } });
      if (exists) { skipped.push(`${row.email} (bereits vorhanden)`); continue; }
    }

    await prisma.contact.create({
      data: {
        firstName: row.firstName.trim(),
        lastName: row.lastName?.trim() || "—",
        email: row.email?.trim() || null,
        phone: row.phone?.trim() || null,
        jobTitle: row.jobTitle?.trim() || null,
        country: row.country?.trim() || null,
        status: VALID_STATUSES.includes(row.status?.toUpperCase() ?? "") ? (row.status!.toUpperCase() as "COLD_LEAD") : "COLD_LEAD",
        companyId,
        orgId,
        userId,
      },
    });
    created.push(row.firstName + " " + (row.lastName ?? ""));
  }

  return NextResponse.json({ created: created.length, skipped: skipped.length, skippedList: skipped });
}
