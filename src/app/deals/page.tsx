export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLang } from "@/lib/i18n-server";
import { getOrgContext } from "@/lib/org";
import { t } from "@/lib/i18n";
import DealsClient from "./DealsClient";

export default async function DealsPage() {
  const lang = await getLang();
  const tr = t(lang);
  const ctx = await getOrgContext();
  if (!ctx) redirect("/login");
  const deals = await prisma.deal.findMany({
    where: { orgId: ctx.orgId },
    orderBy: { updatedAt: "desc" },
    include: { contact: true, company: true, user: true },
  });

  const totalValue = deals.reduce((s, d) => s + (d.value ?? 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{tr.deals.title}</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {deals.length} Deals · {totalValue.toLocaleString("de-DE")} € {tr.dashboard.totalRevenue.toLowerCase()}
          </p>
        </div>
        <Link href="/deals/new" className="btn-primary">{tr.deals.newBtn}</Link>
      </div>

      <DealsClient deals={deals} tr={tr} />
    </div>
  );
}
