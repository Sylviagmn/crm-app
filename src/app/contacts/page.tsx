export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getLang } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import ContactsClientList from "./ContactsClientList";
import PaginationBar from "@/components/PaginationBar";
import { Suspense } from "react";

const LIMIT = 50;

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const lang = await getLang();
  const tr = t(lang);
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1"));

  const skip = (page - 1) * LIMIT;
  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({
      orderBy: { createdAt: "desc" },
      skip, take: LIMIT,
      include: { company: true, user: true },
    }),
    prisma.contact.count(),
  ]);
  const pages = Math.ceil(total / LIMIT);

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
        <>
          <ContactsClientList contacts={contacts} lang={lang} tr={tr} />
          <Suspense>
            <PaginationBar page={page} pages={pages} total={total} limit={LIMIT} />
          </Suspense>
        </>
      )}
    </div>
  );
}
