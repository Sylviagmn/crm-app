export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLang } from "@/lib/i18n-server";
import { getOrgContext } from "@/lib/org";
import { t } from "@/lib/i18n";
import ActivitiesClientList from "./ActivitiesClientList";
import PaginationBar from "@/components/PaginationBar";
import { Suspense } from "react";

const LIMIT = 50;

export default async function ActivitiesPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const lang = await getLang();
  const tr = t(lang);
  const ctx = await getOrgContext();
  if (!ctx) redirect("/login");
  const orgId = ctx.orgId;
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1"));

  const skip = (page - 1) * LIMIT;
  const [activities, total] = await Promise.all([
    prisma.activity.findMany({
      where: { orgId },
      orderBy: { createdAt: "desc" },
      skip, take: LIMIT,
      include: { contact: true, deal: true, user: true },
    }),
    prisma.activity.count({ where: { orgId } }),
  ]);
  const pages = Math.ceil(total / LIMIT);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{tr.activities.title}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{total} {tr.activities.title.toLowerCase()}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/activities/new?type=MEETING" className="btn-outline">◎ {tr.activities.postMeeting}</Link>
          <Link href="/activities/new" className="btn-primary">{tr.activities.newBtn}</Link>
        </div>
      </div>

      {total === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          {tr.activities.empty}{" "}
          <Link href="/activities/new" className="text-blue-600 hover:underline">{tr.activities.emptyLink}</Link>
        </div>
      ) : (
        <>
          <ActivitiesClientList activities={activities} lang={lang} tr={tr} />
          <Suspense>
            <PaginationBar page={page} pages={pages} total={total} limit={LIMIT} />
          </Suspense>
        </>
      )}
    </div>
  );
}
