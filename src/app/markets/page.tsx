export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { getLang } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import MarketsClient from "./MarketsClient";

export default async function MarketsPage() {
  const lang = await getLang();
  const tr = t(lang);

  const [contacts, companies, deals] = await Promise.all([
    prisma.contact.findMany({
      select: {
        id: true, firstName: true, lastName: true,
        email: true, country: true, status: true, createdAt: true,
      },
    }),
    prisma.company.findMany({
      select: { id: true, name: true, country: true },
    }),
    prisma.deal.findMany({
      select: { id: true, title: true, stage: true, value: true, country: true, closeDate: true },
    }),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-900">{tr.markets.title}</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {contacts.length} {tr.markets.totalContacts.toLowerCase()} · {companies.length} {tr.markets.totalCompanies.toLowerCase()} · {deals.length} {tr.markets.totalDeals.toLowerCase()}
        </p>
      </div>
      <MarketsClient contacts={contacts} companies={companies} deals={deals} lang={lang} tr={tr} />
    </div>
  );
}
