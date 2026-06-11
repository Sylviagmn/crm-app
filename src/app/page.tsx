export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLang } from "@/lib/i18n-server";
import { getOrgContext } from "@/lib/org";
import { t, COUNTRIES } from "@/lib/i18n";
import FlagIcon from "@/components/FlagIcon";

const STATUS_CFG = {
  COLD_LEAD: { bar: "bg-slate-400",  pill: "bg-slate-100 text-slate-600" },
  WARM_LEAD: { bar: "bg-amber-400",  pill: "bg-amber-50 text-amber-700" },
  HOT_LEAD:  { bar: "bg-orange-500", pill: "bg-orange-50 text-orange-700" },
  PROSPECT:  { bar: "bg-violet-500", pill: "bg-violet-50 text-violet-700" },
  SIGNED:    { bar: "bg-emerald-500",pill: "bg-emerald-50 text-emerald-700" },
};

const STAGE_CFG = {
  LEAD:        "bg-slate-100 text-slate-600",
  QUALIFIED:   "bg-blue-50 text-blue-700",
  PROPOSAL:    "bg-amber-50 text-amber-700",
  NEGOTIATION: "bg-orange-50 text-orange-700",
  CLOSED_WON:  "bg-emerald-50 text-emerald-700",
  CLOSED_LOST: "bg-red-50 text-red-600",
};

const ACTIVITY_ICON: Record<string, string> = { CALL: "↗", EMAIL: "✉", MEETING: "◎", TASK: "✓", NOTE: "◻" };

export default async function Dashboard() {
  const lang = await getLang();
  const tr = t(lang);

  const ctx = await getOrgContext();
  if (!ctx) redirect("/login");
  const orgId = ctx.orgId;

  const [totalContacts, totalCompanies, totalDeals, openActivities, pipelineValue] = await Promise.all([
    prisma.contact.count({ where: { orgId } }),
    prisma.company.count({ where: { orgId } }),
    prisma.deal.count({ where: { orgId } }),
    prisma.activity.count({ where: { orgId, status: { not: "DONE" } } }),
    prisma.deal.aggregate({ where: { orgId, stage: { notIn: ["CLOSED_WON", "CLOSED_LOST"] } }, _sum: { value: true } }),
  ]);

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

  const [leadCounts, recentDeals, recentActivities, wonDeals, totalValue] = await Promise.all([
    prisma.contact.groupBy({ by: ["status"], where: { orgId }, _count: { status: true } }),
    prisma.deal.findMany({
      where: { orgId },
      take: 5, orderBy: { updatedAt: "desc" },
      include: { contact: true, company: true },
    }),
    prisma.activity.findMany({
      where: { orgId },
      take: 7, orderBy: { createdAt: "desc" },
      include: { contact: true, user: true },
    }),
    prisma.deal.count({ where: { orgId, stage: "CLOSED_WON" } }),
    prisma.deal.aggregate({ where: { orgId, stage: "CLOSED_WON" }, _sum: { value: true } }),
  ]);

  const [overdueActivities, dueTodayActivities] = await Promise.all([
    prisma.activity.findMany({
      where: { orgId, status: { not: "DONE" }, dueDate: { lt: todayStart } },
      take: 5, orderBy: { dueDate: "asc" },
      include: { contact: { select: { id: true, firstName: true, lastName: true } } },
    }),
    prisma.activity.findMany({
      where: { orgId, status: { not: "DONE" }, dueDate: { gte: todayStart, lte: todayEnd } },
      take: 5, orderBy: { dueDate: "asc" },
      include: { contact: { select: { id: true, firstName: true, lastName: true } } },
    }),
  ]);
  const [contactsByCountry, dealsByCountry] = await Promise.all([
    prisma.contact.findMany({ where: { orgId }, select: { country: true } }),
    prisma.deal.findMany({ where: { orgId }, select: { country: true } }),
  ]);

  const leadMap: Record<string, number> = {};
  leadCounts.forEach((r) => { leadMap[r.status] = r._count.status; });

  const convRate = totalDeals > 0 ? Math.round((wonDeals / totalDeals) * 100) : 0;
  const wonValue = totalValue._sum.value ?? 0;

  const funnelSteps = [
    { key: "COLD_LEAD", count: leadMap["COLD_LEAD"] ?? 0 },
    { key: "WARM_LEAD", count: leadMap["WARM_LEAD"] ?? 0 },
    { key: "HOT_LEAD",  count: leadMap["HOT_LEAD"]  ?? 0 },
    { key: "PROSPECT",  count: leadMap["PROSPECT"]  ?? 0 },
    { key: "SIGNED",    count: leadMap["SIGNED"]    ?? 0 },
  ];
  const maxFunnel = Math.max(...funnelSteps.map((f) => f.count), 1);

  const contactCountryMap: Record<string, number> = {};
  contactsByCountry.forEach((r) => { if (r.country) contactCountryMap[r.country] = (contactCountryMap[r.country] ?? 0) + 1; });
  const dealCountryMap: Record<string, number> = {};
  dealsByCountry.forEach((r) => { if (r.country) dealCountryMap[r.country] = (dealCountryMap[r.country] ?? 0) + 1; });

  const allMarketCodes = Array.from(new Set([
    ...Object.keys(contactCountryMap),
    ...Object.keys(dealCountryMap),
  ]));
  const markets = allMarketCodes
    .map((code) => ({
      code,
      name: COUNTRIES.find((c) => c.code === code)?.[lang] ?? code,
      contacts: contactCountryMap[code] ?? 0,
      deals: dealCountryMap[code] ?? 0,
    }))
    .sort((a, b) => (b.contacts + b.deals) - (a.contacts + a.deals))
    .slice(0, 8);
  const maxMarket = Math.max(...markets.map((m) => m.contacts), 1);

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{tr.dashboard.title}</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {new Date().toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/contacts/new" className="btn-outline">{tr.dashboard.addContact}</Link>
          <Link href="/activities/new?type=MEETING" className="btn-outline">+ Meeting</Link>
          <Link href="/deals/new" className="btn-primary">{tr.dashboard.addDeal}</Link>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-5 gap-4">
        {[
          { label: tr.nav.contacts, value: totalContacts, href: "/contacts" },
          { label: tr.nav.companies, value: totalCompanies, href: "/companies" },
          { label: tr.nav.deals, value: totalDeals, href: "/deals" },
          { label: tr.dashboard.openTasks, value: openActivities, href: "/activities" },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="card p-5 hover:shadow-md transition-shadow group">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">{s.label}</p>
            <p className="text-3xl font-bold text-slate-900 mt-2 group-hover:text-blue-600 transition-colors">{s.value}</p>
          </Link>
        ))}
        <Link href="/deals" className="card p-5 hover:shadow-md transition-shadow group bg-gradient-to-br from-blue-50 to-violet-50 border-blue-100">
          <p className="text-xs font-medium text-blue-400 uppercase tracking-wide">Pipeline</p>
          <p className="text-2xl font-bold text-blue-700 mt-2 group-hover:text-blue-900 transition-colors leading-tight">
            {(pipelineValue._sum.value ?? 0).toLocaleString("de-DE")} €
          </p>
          <p className="text-xs text-blue-400 mt-1">offene Deals</p>
        </Link>
      </div>

      {/* Agenda strip — overdue + today */}
      {(overdueActivities.length > 0 || dueTodayActivities.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {overdueActivities.length > 0 && (
            <div className="card p-4 border-red-100 bg-red-50/40">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-red-600 uppercase tracking-wide">Überfällig ({overdueActivities.length})</p>
                <Link href="/activities" className="text-xs text-red-400 hover:text-red-600">Alle →</Link>
              </div>
              <div className="space-y-2">
                {overdueActivities.map((a) => (
                  <Link key={a.id} href={`/activities/${a.id}`} className="flex items-center gap-2.5 group">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                    <span className="text-sm text-slate-700 group-hover:text-blue-600 truncate flex-1">{a.title}</span>
                    {a.contact && <span className="text-xs text-slate-400 shrink-0 truncate max-w-24">{a.contact.firstName} {a.contact.lastName}</span>}
                    {a.dueDate && <span className="text-xs font-semibold text-red-500 shrink-0">{new Date(a.dueDate).toLocaleDateString(lang, { day: "2-digit", month: "2-digit" })}</span>}
                  </Link>
                ))}
              </div>
            </div>
          )}
          {dueTodayActivities.length > 0 && (
            <div className="card p-4 border-amber-100 bg-amber-50/40">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-amber-600 uppercase tracking-wide">Heute fällig ({dueTodayActivities.length})</p>
                <Link href="/activities" className="text-xs text-amber-400 hover:text-amber-600">Alle →</Link>
              </div>
              <div className="space-y-2">
                {dueTodayActivities.map((a) => (
                  <Link key={a.id} href={`/activities/${a.id}`} className="flex items-center gap-2.5 group">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-sm text-slate-700 group-hover:text-blue-600 truncate flex-1">{a.title}</span>
                    {a.contact && <span className="text-xs text-slate-400 shrink-0 truncate max-w-24">{a.contact.firstName} {a.contact.lastName}</span>}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Revenue strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-5 bg-slate-900 border-slate-800">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">{tr.dashboard.totalRevenue}</p>
          <p className="text-2xl font-bold text-white mt-2">{wonValue.toLocaleString("de-DE")} €</p>
          <p className="text-xs text-slate-500 mt-1">{wonDeals} {tr.dashboard.wonDeals.toLowerCase()}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">{tr.dashboard.conversionRate}</p>
          <div className="flex items-end gap-3 mt-2">
            <p className="text-2xl font-bold text-slate-900">{convRate}%</p>
          </div>
          <div className="mt-3 bg-slate-100 rounded-full h-1.5">
            <div className="bg-blue-600 rounded-full h-1.5 transition-all" style={{ width: `${convRate}%` }} />
          </div>
        </div>
        <Link href="/activities/new?type=MEETING" className="card p-5 border-dashed border-blue-200 bg-blue-50/40 hover:bg-blue-50 hover:border-blue-300 transition-all flex flex-col items-center justify-center gap-2 group">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-lg group-hover:bg-blue-200 transition-colors">◎</div>
          <p className="text-sm font-semibold text-blue-700 text-center">{tr.activities.postMeeting}</p>
        </Link>
      </div>

      <div className="grid grid-cols-5 gap-4">
        {/* Lead funnel — 2 cols */}
        <div className="col-span-2 card p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">{tr.dashboard.leadFunnel}</h2>
          <div className="space-y-3">
            {funnelSteps.map((step) => {
              const cfg = STATUS_CFG[step.key as keyof typeof STATUS_CFG];
              const label = tr.contacts.statusLabel[step.key as keyof typeof tr.contacts.statusLabel];
              const pct = Math.round((step.count / maxFunnel) * 100);
              return (
                <div key={step.key} className="flex items-center gap-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-md w-24 text-center shrink-0 ${cfg.pill}`}>{label}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                    <div className={`${cfg.bar} rounded-full h-1.5 transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 w-6 text-right">{step.count}</span>
                </div>
              );
            })}
          </div>
          <Link href="/contacts" className="mt-4 text-xs text-blue-600 hover:underline font-medium block text-right">
            {tr.nav.contacts} →
          </Link>
        </div>

        {/* Recent activities — 3 cols */}
        <div className="col-span-3 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700">{tr.dashboard.recentActivities}</h2>
            <Link href="/activities/new" className="text-xs text-blue-600 hover:underline font-medium">{tr.activities.newBtn}</Link>
          </div>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">{tr.dashboard.noActivities}</p>
          ) : (
            <div className="divide-y divide-slate-50">
              {recentActivities.map((act) => (
                <div key={act.id} className="flex items-center gap-3 py-2.5 group">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${act.status === "DONE" ? "bg-slate-100 text-slate-400" : act.status === "IN_PROGRESS" ? "bg-blue-50 text-blue-600" : "bg-blue-50 text-blue-600"}`}>
                    {ACTIVITY_ICON[act.type]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${act.status === "DONE" ? "line-through text-slate-400" : "text-slate-800"}`}>{act.title}</p>
                    {act.contact && <p className="text-xs text-slate-400 truncate">{act.contact.firstName} {act.contact.lastName}</p>}
                  </div>
                  {act.user && (
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-bold shrink-0" style={{ backgroundColor: act.user.color }}>
                      {act.user.initials}
                    </div>
                  )}
                  {act.status === "DONE" && <span className="text-xs text-emerald-500 font-medium shrink-0">✓</span>}
                  {act.status === "IN_PROGRESS" && <span className="text-xs text-blue-500 font-medium shrink-0">◑</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Market overview */}
      {markets.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700">{tr.dashboard.markets}</h2>
            <Link href="/contacts" className="text-xs text-blue-600 hover:underline font-medium">{tr.nav.contacts} →</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3">
            {markets.map((m) => (
              <div key={m.code} className="flex items-center gap-3">
                <span className="w-7 shrink-0 flex items-center justify-center"><FlagIcon code={m.code} /></span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-slate-700 truncate">{m.name}</span>
                    <span className="text-xs text-slate-400 shrink-0 ml-2">
                      {m.contacts} {tr.dashboard.marketContacts}
                      {m.deals > 0 && <> · {m.deals} {tr.dashboard.marketDeals}</>}
                    </span>
                  </div>
                  <div className="bg-slate-100 rounded-full h-1.5">
                    <div className="bg-blue-500 rounded-full h-1.5 transition-all" style={{ width: `${Math.round((m.contacts / maxMarket) * 100)}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent deals */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-700">{tr.dashboard.recentDeals}</h2>
          <Link href="/deals/new" className="btn-primary text-xs px-3 py-1.5">{tr.dashboard.newDeal}</Link>
        </div>
        {recentDeals.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-10">
            {tr.dashboard.noDeals}{" "}
            <Link href="/deals/new" className="text-blue-600 hover:underline">{tr.dashboard.createFirstDeal}</Link>
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="th-cell">Deal</th>
                <th className="th-cell">{tr.nav.contacts}</th>
                <th className="th-cell">{tr.nav.companies}</th>
                <th className="th-cell">{tr.deals.fValue}</th>
                <th className="th-cell">{tr.deals.fStage}</th>
              </tr>
            </thead>
            <tbody>
              {recentDeals.map((deal) => (
                <tr key={deal.id} className="tr-row">
                  <td className="td-cell">
                    <Link href={`/deals/${deal.id}`} className="font-medium text-blue-600 hover:underline">{deal.title}</Link>
                  </td>
                  <td className="td-cell text-slate-500">
                    {deal.contact ? `${deal.contact.firstName} ${deal.contact.lastName}` : "—"}
                  </td>
                  <td className="td-cell text-slate-500">
                    <span className="flex items-center gap-1">
                      {deal.company?.country && <FlagIcon code={deal.company.country} />}
                      {deal.company?.name ?? "—"}
                    </span>
                  </td>
                  <td className="td-cell font-semibold text-slate-800">
                    {deal.value ? `${deal.value.toLocaleString("de-DE")} €` : "—"}
                  </td>
                  <td className="td-cell">
                    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md ${STAGE_CFG[deal.stage as keyof typeof STAGE_CFG]}`}>
                      {tr.deals.stageLabel[deal.stage as keyof typeof tr.deals.stageLabel]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
