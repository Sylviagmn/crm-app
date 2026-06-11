"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { getCountryName, type Lang, type Translations } from "@/lib/i18n";
import CsvImportModal from "@/components/CsvImportModal";

type User = { id: string; name: string; color: string; initials: string };
type Company = { id: string; name: string };
type Contact = {
  id: string; firstName: string; lastName: string;
  email: string | null; phone: string | null; jobTitle: string | null;
  country: string | null; status: string; createdAt: Date;
  company: Company | null; user: User | null;
};

const STATUS_ORDER = ["COLD_LEAD", "WARM_LEAD", "HOT_LEAD", "PROSPECT", "SIGNED"] as const;
const STATUS_STYLE: Record<string, string> = {
  COLD_LEAD: "bg-slate-100 text-slate-600 border border-slate-200",
  WARM_LEAD: "bg-amber-50 text-amber-700 border border-amber-200",
  HOT_LEAD:  "bg-red-50 text-red-600 border border-red-200",
  PROSPECT:  "bg-violet-50 text-violet-700 border border-violet-200",
  SIGNED:    "bg-emerald-50 text-emerald-700 border border-emerald-200",
};

function CountryBadge({ code, lang }: { code: string; lang: Lang }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex items-center justify-center h-4 px-1.5 rounded bg-slate-200 text-slate-600 text-[10px] font-bold tracking-tight">
        {code}
      </span>
      <span className="text-slate-600">{getCountryName(code, lang)}</span>
    </span>
  );
}


export default function ContactsClientList({ contacts, lang, tr }: {
  contacts: Contact[]; lang: Lang; tr: Translations;
}) {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  const countries = useMemo(() => {
    const seen = new Set<string>();
    contacts.forEach((c) => { if (c.country) seen.add(c.country); });
    return [...seen].sort();
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return contacts.filter((c) => {
      if (selectedCountry && c.country !== selectedCountry) return false;
      if (selectedStatus && c.status !== selectedStatus) return false;
      if (dateFrom || dateTo) {
        const created = new Date(c.createdAt);
        if (dateFrom && created < new Date(dateFrom)) return false;
        if (dateTo) { const end = new Date(dateTo); end.setDate(end.getDate() + 1); if (created >= end) return false; }
      }
      if (q) {
        const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
        const email = c.email?.toLowerCase() ?? "";
        const job = c.jobTitle?.toLowerCase() ?? "";
        const company = c.company?.name.toLowerCase() ?? "";
        if (!fullName.includes(q) && !email.includes(q) && !job.includes(q) && !company.includes(q)) return false;
      }
      return true;
    });
  }, [contacts, selectedCountry, selectedStatus, search, dateFrom, dateTo]);

  const grouped = useMemo(() => {
    const g: Record<string, Contact[]> = {};
    STATUS_ORDER.forEach((s) => { g[s] = []; });
    filtered.forEach((c) => { g[c.status]?.push(c); });
    return g;
  }, [filtered]);

  return (
    <div>
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        {/* Search */}
        <div className="relative flex-1 min-w-48 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M9.5 9.5l2.5 2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder={tr.common.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input form-input-search py-2 text-sm"
          />
        </div>

        {/* Country filter dropdown */}
        {countries.length > 0 && (
          <div className="relative inline-flex">
            <select
              value={selectedCountry ?? ""}
              onChange={(e) => setSelectedCountry(e.target.value || null)}
              className="appearance-none bg-white border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors min-w-40"
            >
              <option value="">{tr.common.all}</option>
              {countries.map((code) => (
                <option key={code} value={code}>[{code}] {getCountryName(code, lang)}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
          </div>
        )}

        {/* Date range picker */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-400 font-medium">{tr.common.dateFrom}</span>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors w-36" />
          <span className="text-xs text-slate-400 font-medium">{tr.common.dateTo}</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors w-36" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(""); setDateTo(""); }} className="text-xs text-slate-400 hover:text-red-500 transition-colors ml-0.5">✕</button>
          )}
        </div>

        <CsvImportModal tr={tr} />

        {/* Status filter */}
        <div className="flex flex-wrap gap-1.5 ml-auto">
          {STATUS_ORDER.filter((s) => contacts.some((c) => c.status === s)).map((s) => {
            const count = contacts.filter((c) => c.status === s).length;
            return (
              <button
                key={s}
                onClick={() => setSelectedStatus(selectedStatus === s ? null : s)}
                className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                  selectedStatus === s ? STATUS_STYLE[s] : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"
                }`}
              >
                {tr.contacts.statusLabel[s as keyof typeof tr.contacts.statusLabel]} {count}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center text-slate-300 text-sm">{tr.contacts.empty}</div>
      ) : (
        <div className="space-y-5">
          {STATUS_ORDER.map((status) => {
            if (grouped[status].length === 0) return null;
            return (
              <div key={status}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLE[status]}`}>
                    {tr.contacts.statusLabel[status as keyof typeof tr.contacts.statusLabel]}
                  </span>
                  <span className="text-xs text-slate-400">{grouped[status].length}</span>
                </div>
                <div className="card overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="th-cell">{tr.contacts.colName}</th>
                        <th className="th-cell">{tr.contacts.colPosition}</th>
                        <th className="th-cell">{tr.contacts.colCompany}</th>
                        <th className="th-cell">{tr.contacts.colCountry}</th>
                        <th className="th-cell">{tr.contacts.colEmail}</th>
                        <th className="th-cell">{tr.contacts.colPhone}</th>
                        <th className="th-cell">{tr.profile.createdBy}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grouped[status].map((contact) => (
                        <tr key={contact.id} className="tr-row">
                          <td className="td-cell">
                            <Link href={`/contacts/${contact.id}`} className="font-semibold text-blue-600 hover:underline">
                              {contact.firstName} {contact.lastName}
                            </Link>
                          </td>
                          <td className="td-cell text-slate-500">{contact.jobTitle ?? <span className="text-slate-200">—</span>}</td>
                          <td className="td-cell">
                            {contact.company ? (
                              <Link href={`/companies/${contact.company.id}`} className="hover:text-blue-600 hover:underline text-slate-600">
                                {contact.company.name}
                              </Link>
                            ) : <span className="text-slate-200">—</span>}
                          </td>
                          <td className="td-cell">
                            {contact.country
                              ? <CountryBadge code={contact.country} lang={lang} />
                              : <span className="text-slate-200">—</span>}
                          </td>
                          <td className="td-cell text-slate-500">{contact.email ?? <span className="text-slate-200">—</span>}</td>
                          <td className="td-cell text-slate-500">{contact.phone ?? <span className="text-slate-200">—</span>}</td>
                          <td className="td-cell">
                            {contact.user ? (
                              <div className="flex items-center gap-1.5">
                                <div className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center" style={{ backgroundColor: contact.user.color }}>
                                  {contact.user.initials}
                                </div>
                                <span className="text-xs text-slate-500">{contact.user.name}</span>
                              </div>
                            ) : <span className="text-slate-200">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
