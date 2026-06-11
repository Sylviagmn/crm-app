"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import { COUNTRIES, getCountryName } from "@/lib/i18n";
import TranslateButton from "@/components/TranslateButton";
import FlagIcon from "@/components/FlagIcon";

type User = { id: string; name: string; color: string; initials: string };
type Activity = {
  id: string; type: string; title: string; notes: string | null; lang: string | null;
  status: string; dueDate: string | null; user: User | null;
};
type Contact = { id: string; firstName: string; lastName: string; jobTitle: string | null; user: User | null };
type Deal = {
  id: string; title: string; stage: string; value: number | null;
  contact: Contact | null; user: User | null; activities: Activity[];
};
type Company = {
  id: string; name: string; industry: string | null; website: string | null;
  phone: string | null; address: string | null; country: string | null;
  user: User | null; contacts: Contact[]; deals: Deal[];
};

const TYPE_STYLE: Record<string, string> = {
  CALL: "bg-emerald-50 text-emerald-700", EMAIL: "bg-blue-50 text-blue-700",
  MEETING: "bg-violet-50 text-violet-700", TASK: "bg-amber-50 text-amber-700", NOTE: "bg-slate-100 text-slate-600",
};

const STAGE_STYLE: Record<string, string> = {
  LEAD: "bg-slate-100 text-slate-600", QUALIFIED: "bg-blue-50 text-blue-700",
  PROPOSAL: "bg-amber-50 text-amber-700", NEGOTIATION: "bg-orange-50 text-orange-700",
  CLOSED_WON: "bg-emerald-50 text-emerald-700", CLOSED_LOST: "bg-red-50 text-red-600",
};

export default function CompanyPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [company, setCompany] = useState<Company | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", industry: "", website: "", phone: "", address: "", country: "" });
  const [statusState, setStatusState] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`/api/companies/${id}`).then((r) => r.json()).then((data: Company) => {
      setCompany(data);
      setForm({
        name: data.name, industry: data.industry ?? "", website: data.website ?? "",
        phone: data.phone ?? "", address: data.address ?? "", country: data.country ?? "",
      });
      const allActivities = data.deals.flatMap((d) => d.activities);
      setStatusState(Object.fromEntries(allActivities.map((a) => [a.id, a.status ?? "OPEN"])));
    });
  }, [id]);

  const allActivities = useMemo(() => {
    if (!company) return [];
    return company.deals
      .flatMap((d) => d.activities.map((a) => ({ ...a, dealTitle: d.title, dealId: d.id })))
      .sort((a, b) => new Date(b.dueDate ?? 0).getTime() - new Date(a.dueDate ?? 0).getTime());
  }, [company]);

  async function handleSave() {
    setSaving(true);
    const res = await fetch(`/api/companies/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const updated = await res.json();
    setCompany((prev) => prev ? { ...prev, ...updated, user: prev.user, contacts: prev.contacts, deals: prev.deals } : prev);
    setEditing(false);
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm(tr.companies.deleteConfirm)) return;
    await fetch(`/api/companies/${id}`, { method: "DELETE" });
    router.push("/companies");
  }

  const STATUS_CYCLE: Record<string, string> = { OPEN: "IN_PROGRESS", IN_PROGRESS: "DONE", DONE: "OPEN" };
  async function cycleStatus(activityId: string) {
    const next = STATUS_CYCLE[statusState[activityId] ?? "OPEN"] ?? "OPEN";
    setStatusState((s) => ({ ...s, [activityId]: next }));
    await fetch(`/api/activities/${activityId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    });
  }

  if (!company) return (
    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">{tr.common.loading}</div>
  );

  const totalDealValue = company.deals.reduce((s, d) => s + (d.value ?? 0), 0);

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <Link href="/companies" className="text-slate-400 hover:text-slate-600 text-sm font-medium mt-1">{tr.common.back}</Link>
        <span className="text-slate-300 mt-1">/</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-semibold text-slate-900">
              {company.country && <span className="mr-1.5 inline-flex items-center"><FlagIcon code={company.country} /></span>}
              {company.name}
            </h1>
            {company.industry && (
              <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{company.industry}</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
            {company.country && <span>{getCountryName(company.country, lang)}</span>}
            {company.website && (
              <>
                {company.country && <span>·</span>}
                <a href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                  target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 hover:underline">{company.website}</a>
              </>
            )}
            {company.user && (
              <>
                <span>·</span>
                <div className="flex items-center gap-1">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold" style={{ backgroundColor: company.user.color }}>
                    {company.user.initials}
                  </div>
                  <span>{company.user.name}</span>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!editing && (
            <button onClick={() => setEditing(true)} className="btn-outline">{tr.common.edit}</button>
          )}
          <button onClick={handleDelete} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors">
            {tr.common.delete}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-5">
        {/* Left: Company info */}
        <div className="col-span-2 flex flex-col gap-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.companies.fName}</p>
              {editing && (
                <div className="flex gap-2">
                  <button onClick={handleSave} disabled={saving} className="btn-primary" style={{ fontSize: 11, padding: "4px 10px" }}>
                    {saving ? tr.common.saving : tr.common.save}
                  </button>
                  <button onClick={() => setEditing(false)} className="btn-outline" style={{ fontSize: 11, padding: "4px 10px" }}>{tr.common.cancel}</button>
                </div>
              )}
            </div>

            {editing ? (
              <div className="flex flex-col gap-3">
                <div>
                  <label className="form-label">{tr.companies.fName} *</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.companies.fIndustry}</label>
                  <input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.companies.fCountry}</label>
                  <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="form-input">
                    <option value="">{tr.common.noCountry}</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.companies.fWebsite}</label>
                  <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.companies.fPhone}</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.companies.fAddress}</label>
                  <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="form-input" />
                </div>
              </div>
            ) : (
              <dl className="flex flex-col gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.companies.fIndustry}</dt>
                  <dd className="text-slate-700">{company.industry ?? <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.companies.fCountry}</dt>
                  <dd className="text-slate-700">{company.country ? <span className="flex items-center gap-1.5"><FlagIcon code={company.country} /> {getCountryName(company.country, lang)}</span> : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.companies.fWebsite}</dt>
                  <dd>{company.website ? (
                    <a href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                      target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{company.website}</a>
                  ) : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.companies.fPhone}</dt>
                  <dd>{company.phone ? <a href={`tel:${company.phone}`} className="text-slate-700 hover:text-blue-600">{company.phone}</a> : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.companies.fAddress}</dt>
                  <dd className="text-slate-700">{company.address ?? <span className="text-slate-300">—</span>}</dd>
                </div>
              </dl>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{company.contacts.length}</p>
              <p className="text-xs text-slate-400 mt-0.5">{tr.companies.contacts}</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-slate-900">{company.deals.length}</p>
              <p className="text-xs text-slate-400 mt-0.5">{tr.companies.deals}</p>
            </div>
            {totalDealValue > 0 && (
              <div className="card p-4 text-center col-span-2">
                <p className="text-xl font-bold text-emerald-600">{totalDealValue.toLocaleString("de-DE")} €</p>
                <p className="text-xs text-slate-400 mt-0.5">{tr.dashboard.totalRevenue}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Contacts + Deals + Activities */}
        <div className="col-span-3 flex flex-col gap-4">
          {/* Contacts */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.companies.contacts} ({company.contacts.length})</p>
              <Link href="/contacts/new" className="text-xs text-blue-600 hover:underline font-medium">+ {tr.contacts.newBtn.replace("+ ", "")}</Link>
            </div>
            {company.contacts.length === 0 ? (
              <div className="px-5 py-6 text-center text-slate-300 text-sm">{tr.common.none}</div>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {company.contacts.map((c) => (
                    <tr key={c.id} className="tr-row">
                      <td className="td-cell">
                        <Link href={`/contacts/${c.id}`} className="font-medium text-slate-800 hover:text-blue-600">{c.firstName} {c.lastName}</Link>
                      </td>
                      <td className="td-cell text-slate-400">{c.jobTitle ?? ""}</td>
                      <td className="td-cell">
                        {c.user && (
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[9px] font-bold" style={{ backgroundColor: c.user.color }}>
                              {c.user.initials}
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Deals */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.companies.deals} ({company.deals.length})</p>
              <Link href="/deals/new" className="text-xs text-blue-600 hover:underline font-medium">+ {tr.deals.newBtn.replace("+ ", "")}</Link>
            </div>
            {company.deals.length === 0 ? (
              <div className="px-5 py-6 text-center text-slate-300 text-sm">{tr.common.none}</div>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {company.deals.map((deal) => (
                    <tr key={deal.id} className="tr-row">
                      <td className="td-cell">
                        <Link href={`/deals/${deal.id}`} className="font-medium text-slate-800 hover:text-blue-600">{deal.title}</Link>
                        {deal.contact && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            <Link href={`/contacts/${deal.contact.id}`} className="hover:text-blue-500">{deal.contact.firstName} {deal.contact.lastName}</Link>
                          </p>
                        )}
                      </td>
                      <td className="td-cell text-right">
                        {deal.value != null && <span className="font-semibold text-slate-900">{deal.value.toLocaleString("de-DE")} €</span>}
                      </td>
                      <td className="td-cell">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${STAGE_STYLE[deal.stage]}`}>
                          {tr.deals.stageLabel[deal.stage as keyof typeof tr.deals.stageLabel]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Activities (from deals) */}
          {allActivities.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.activities.title} ({allActivities.length})</p>
              </div>
              <div className="divide-y divide-slate-50">
                {allActivities.map((act) => {
                  const actStatus = statusState[act.id] ?? "OPEN";
                  const isDone = actStatus === "DONE";
                  const needsTranslation = !!act.notes && !!act.lang && act.lang !== lang;
                  return (
                    <div key={act.id} className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => cycleStatus(act.id)}
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                            isDone ? "bg-emerald-500 border-emerald-500 text-white" : actStatus === "IN_PROGRESS" ? "bg-blue-100 border-blue-400 text-blue-700" : "border-slate-300 hover:border-blue-400"
                          }`}
                          title={actStatus}
                        >
                          {isDone && <span className="text-[9px] font-bold">✓</span>}
                          {actStatus === "IN_PROGRESS" && <span className="text-[9px] font-bold">◑</span>}
                        </button>
                        <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${TYPE_STYLE[act.type]}`}>
                          {tr.activities.typeLabel[act.type as keyof typeof tr.activities.typeLabel]}
                        </span>
                        <span className={`text-sm flex-1 ${isDone ? "line-through text-slate-400" : "text-slate-800"}`}>{act.title}</span>
                        {needsTranslation && (
                          <span className="text-xs bg-blue-50 text-blue-500 border border-blue-100 px-1.5 py-0.5 rounded font-medium">
                            {act.lang?.toUpperCase()}
                          </span>
                        )}
                        <Link href={`/deals/${act.dealId}`} className="text-xs text-slate-400 hover:text-blue-500 shrink-0">{act.dealTitle}</Link>
                      </div>
                      {act.notes && (
                        <div className="ml-7 mt-2">
                          <TranslateButton text={act.notes} sourceLang={act.lang ?? lang} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
