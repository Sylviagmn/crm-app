"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { getCountryName, type Lang, type Translations } from "@/lib/i18n";

type User = { id: string; name: string; color: string; initials: string };
type Company = {
  id: string; name: string; industry: string | null; website: string | null;
  country: string | null; createdAt: Date; user: User | null;
  _count: { contacts: number; deals: number };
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

export default function CompaniesClientList({ companies, lang, tr }: {
  companies: Company[]; lang: Lang; tr: Translations;
}) {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  const countries = useMemo(() => {
    const seen = new Set<string>();
    companies.forEach((c) => { if (c.country) seen.add(c.country); });
    return [...seen].sort();
  }, [companies]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return companies.filter((c) => {
      if (selectedCountry && c.country !== selectedCountry) return false;
      if (dateFrom || dateTo) {
        const created = new Date(c.createdAt);
        if (dateFrom && created < new Date(dateFrom)) return false;
        if (dateTo) { const end = new Date(dateTo); end.setDate(end.getDate() + 1); if (created >= end) return false; }
      }
      if (q && !c.name.toLowerCase().includes(q) &&
          !c.industry?.toLowerCase().includes(q) &&
          !c.country?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [companies, selectedCountry, search, dateFrom, dateTo]);

  return (
    <div>
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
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
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-400 font-medium">{tr.common.dateFrom}</span>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors w-36" />
          <span className="text-xs text-slate-400 font-medium">{tr.common.dateTo}</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors w-36" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(""); setDateTo(""); }} className="text-xs text-slate-400 hover:text-red-500 transition-colors">✕</button>
          )}
        </div>
        <span className="text-xs text-slate-400 ml-auto">{filtered.length} / {companies.length}</span>
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-300 text-sm">{tr.companies.empty}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th-cell">{tr.companies.colName}</th>
                <th className="th-cell">{tr.companies.colIndustry}</th>
                <th className="th-cell">{tr.companies.colCountry}</th>
                <th className="th-cell">{tr.companies.colWebsite}</th>
                <th className="th-cell">{tr.companies.colContacts}</th>
                <th className="th-cell">{tr.companies.colDeals}</th>
                <th className="th-cell">{tr.profile.createdBy}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((company) => (
                <tr key={company.id} className="tr-row">
                  <td className="td-cell">
                    <Link href={`/companies/${company.id}`} className="font-semibold text-blue-600 hover:underline">{company.name}</Link>
                  </td>
                  <td className="td-cell text-slate-500">{company.industry ?? <span className="text-slate-200">—</span>}</td>
                  <td className="td-cell">
                    {company.country
                      ? <CountryBadge code={company.country} lang={lang} />
                      : <span className="text-slate-200">—</span>}
                  </td>
                  <td className="td-cell">
                    {company.website ? (
                      <a href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                        target="_blank" rel="noreferrer" className="text-blue-500 hover:underline truncate block max-w-[140px]">
                        {company.website.replace(/https?:\/\//, "")}
                      </a>
                    ) : <span className="text-slate-200">—</span>}
                  </td>
                  <td className="td-cell text-slate-600 font-medium">{company._count.contacts}</td>
                  <td className="td-cell text-slate-600 font-medium">{company._count.deals}</td>
                  <td className="td-cell">
                    {company.user ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center" style={{ backgroundColor: company.user.color }}>
                          {company.user.initials}
                        </div>
                        <span className="text-xs text-slate-500">{company.user.name}</span>
                      </div>
                    ) : <span className="text-slate-200">—</span>}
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
