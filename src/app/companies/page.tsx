export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLang } from "@/lib/i18n-server";
import { getOrgContext } from "@/lib/org";
import { t } from "@/lib/i18n";
import CompaniesClientList from "./CompaniesClientList";
import PaginationBar from "@/components/PaginationBar";
import { Suspense } from "react";

const LIMIT = 50;

export default async function CompaniesPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const lang = await getLang();
  const tr = t(lang);
  const ctx = await getOrgContext();
  if (!ctx) redirect("/login");
  const orgId = ctx.orgId;
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1"));

  const skip = (page - 1) * LIMIT;
  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where: { orgId },
      orderBy: { createdAt: "desc" },
      skip, take: LIMIT,
      include: { user: true, _count: { select: { contacts: true, deals: true } } },
    }),
    prisma.company.count({ where: { orgId } }),
  ]);
  const pages = Math.ceil(total / LIMIT);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{tr.companies.title}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{total} {tr.companies.title.toLowerCase()}</p>
        </div>
        <Link href="/companies/new" className="btn-primary">{tr.companies.newBtn}</Link>
      </div>

      {total === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          {tr.companies.empty}{" "}
          <Link href="/companies/new" className="text-blue-600 hover:underline">{tr.companies.emptyLink}</Link>
        </div>
      ) : (
        <>
          <CompaniesClientList companies={companies} lang={lang} tr={tr} />
          <Suspense>
            <PaginationBar page={page} pages={pages} total={total} limit={LIMIT} />
          </Suspense>
        </>
      )}
    </div>
  );
}
