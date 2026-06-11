export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLang } from "@/lib/i18n-server";
import { getOrgContext } from "@/lib/org";
import { t } from "@/lib/i18n";
import ContactsClientList from "./ContactsClientList";

const LIMIT = 50;

export default async function ContactsPage() {
  const lang = await getLang();
  const tr = t(lang);

  const ctx = await getOrgContext();
  if (!ctx) redirect("/login");
  const orgId = ctx.orgId;

  // First page rendered server-side for instant paint; the client then drives
  // all search / filtering / pagination through /api/contacts over the FULL set.
  const [data, total, statusGroups, countryRows] = await Promise.all([
    prisma.contact.findMany({
      where: { orgId },
      orderBy: { createdAt: "desc" },
      take: LIMIT,
      include: { company: true, user: true },
    }),
    prisma.contact.count({ where: { orgId } }),
    prisma.contact.groupBy({ by: ["status"], where: { orgId }, _count: true }),
    prisma.contact.findMany({
      where: { orgId, country: { not: null } },
      select: { country: true },
      distinct: ["country"],
      orderBy: { country: "asc" },
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  for (const g of statusGroups) statusCounts[g.status] = g._count;
  const countries = countryRows.map((r) => r.country).filter((c): c is string => !!c);

  const initial = {
    data: JSON.parse(JSON.stringify(data)),
    total,
    page: 1,
    limit: LIMIT,
    pages: Math.ceil(total / LIMIT),
    statusCounts,
    countries,
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{tr.contacts.title}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{total} {tr.contacts.title.toLowerCase()}</p>
        </div>
        <Link href="/contacts/new" className="btn-primary">{tr.contacts.newBtn}</Link>
      </div>

      {total === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          {tr.contacts.empty}{" "}
          <Link href="/contacts/new" className="text-blue-600 hover:underline">{tr.contacts.emptyLink}</Link>
        </div>
      ) : (
        <ContactsClientList initial={initial} lang={lang} tr={tr} />
      )}
    </div>
  );
}
