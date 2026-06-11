export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOrgContext, canWrite } from "@/lib/org";
import { str, email as parseEmail, oneOf, ValidationError } from "@/lib/validate";

const STATUSES = ["COLD_LEAD", "WARM_LEAD", "HOT_LEAD", "PROSPECT", "SIGNED"] as const;

function searchClause(q: string): Prisma.ContactWhereInput {
  return {
    OR: [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { jobTitle: { contains: q, mode: "insensitive" } },
      { company: { name: { contains: q, mode: "insensitive" } } },
    ],
  };
}

function dateClause(from: string | null, to: string | null): Prisma.ContactWhereInput[] {
  const out: Prisma.ContactWhereInput[] = [];
  if (from) out.push({ createdAt: { gte: new Date(from) } });
  if (to) {
    const end = new Date(to);
    end.setDate(end.getDate() + 1); // inclusive end-of-day
    out.push({ createdAt: { lt: end } });
  }
  return out;
}

export async function GET(req: Request) {
  const ctx = await getOrgContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const paginate = searchParams.has("page");

  // Legacy/autocomplete contract: no `page` param → plain array (q-search only).
  if (!paginate) {
    const contacts = await prisma.contact.findMany({
      where: q ? { AND: [{ orgId: ctx.orgId }, searchClause(q)] } : { orgId: ctx.orgId },
      orderBy: { createdAt: "desc" },
      take: q ? 20 : undefined,
      include: { company: true, user: true },
    });
    return NextResponse.json(contacts);
  }

  // Server-side filtering over the FULL dataset (fixes filter-on-one-page bug).
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "50")));
  const skip = (page - 1) * limit;

  const country = searchParams.get("country")?.trim() || null;
  const status = searchParams.get("status")?.trim() || null;
  const from = searchParams.get("from")?.trim() || null;
  const to = searchParams.get("to")?.trim() || null;
  const validStatus = status && (STATUSES as readonly string[]).includes(status) ? status : null;

  // Clauses shared by every facet — org scope first, then search + date.
  const common: Prisma.ContactWhereInput[] = [{ orgId: ctx.orgId }];
  if (q) common.push(searchClause(q));
  common.push(...dateClause(from, to));

  const countryClause: Prisma.ContactWhereInput[] = country ? [{ country }] : [];
  const statusClause: Prisma.ContactWhereInput[] = validStatus
    ? [{ status: validStatus as (typeof STATUSES)[number] }]
    : [];

  const whereData: Prisma.ContactWhereInput = { AND: [...common, ...countryClause, ...statusClause] };
  // Status chips reflect all other active filters but not the status filter itself.
  const whereForStatus: Prisma.ContactWhereInput[] = [...common, ...countryClause];
  // Country dropdown reflects all other active filters but not the country filter itself.
  const whereForCountry: Prisma.ContactWhereInput[] = [...common, ...statusClause];

  const [data, total, statusGroups, countryRows] = await Promise.all([
    prisma.contact.findMany({
      where: whereData,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: { company: true, user: true },
    }),
    prisma.contact.count({ where: whereData }),
    prisma.contact.groupBy({ by: ["status"], where: { AND: whereForStatus }, _count: true }),
    prisma.contact.findMany({
      where: { AND: [...whereForCountry, { country: { not: null } }] },
      select: { country: true },
      distinct: ["country"],
      orderBy: { country: "asc" },
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  for (const g of statusGroups) statusCounts[g.status] = g._count;
  const countries = countryRows.map((r) => r.country).filter((c): c is string => !!c);

  return NextResponse.json({
    data,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
    statusCounts,
    countries,
  });
}

export async function POST(req: Request) {
  try {
    // Owner + tenant come from the authenticated session, never the request body.
    const ctx = await getOrgContext();
    if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!canWrite(ctx.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const contact = await prisma.contact.create({
      data: {
        firstName: str(body.firstName, "firstName", { required: true, max: 120 })!,
        lastName: str(body.lastName, "lastName", { max: 120 }) ?? "",
        email: parseEmail(body.email, "email"),
        phone: str(body.phone, "phone", { max: 60 }),
        jobTitle: str(body.jobTitle, "jobTitle", { max: 160 }),
        country: str(body.country, "country", { max: 8 }),
        status: oneOf(body.status, STATUSES, "status", "COLD_LEAD"),
        notes: str(body.notes, "notes", { max: 10000 }),
        companyId: str(body.companyId, "companyId", { max: 64 }),
        orgId: ctx.orgId,
        userId: ctx.userId,
      },
    });
    return NextResponse.json(contact, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
