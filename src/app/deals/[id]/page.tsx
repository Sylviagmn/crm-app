"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import TranslateButton from "@/components/TranslateButton";
import { COUNTRIES } from "@/lib/i18n";

type User = { id: string; name: string; color: string; initials: string };
type Contact = { id: string; firstName: string; lastName: string };
type Company = { id: string; name: string; country: string | null };
type Activity = {
  id: string; type: string; title: string; notes: string | null; lang: string | null;
  status: string; dueDate: string | null; user: User | null;
};
type Deal = {
  id: string; title: string; value: number | null; stage: string;
  closeDate: string | null; notes: string | null; country: string | null;
  contactId: string | null; companyId: string | null;
  contact: Contact | null; company: Company | null;
  user: User | null; activities: Activity[];
};

const STAGE_STYLE: Record<string, { badge: string; header: string }> = {
  LEAD:        { badge: "bg-slate-100 text-slate-600",    header: "border-slate-400" },
  QUALIFIED:   { badge: "bg-blue-50 text-blue-700",       header: "border-blue-500" },
  PROPOSAL:    { badge: "bg-amber-50 text-amber-700",     header: "border-amber-500" },
  NEGOTIATION: { badge: "bg-orange-50 text-orange-700",   header: "border-orange-500" },
  CLOSED_WON:  { badge: "bg-emerald-50 text-emerald-700", header: "border-emerald-500" },
  CLOSED_LOST: { badge: "bg-red-50 text-red-600",         header: "border-red-400" },
};

const TYPE_STYLE: Record<string, string> = {
  CALL: "bg-emerald-50 text-emerald-700", EMAIL: "bg-blue-50 text-blue-700",
  MEETING: "bg-violet-50 text-violet-700", TASK: "bg-amber-50 text-amber-700", NOTE: "bg-slate-100 text-slate-600",
};

export default function DealPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "", value: "", stage: "LEAD", country: "", contactId: "", companyId: "", closeDate: "", notes: "",
  });
  const [statusState, setStatusState] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`/api/deals/${id}`).then((r) => r.json()).then((data: Deal) => {
      setDeal(data);
      setForm({
        title: data.title, value: data.value?.toString() ?? "",
        stage: data.stage, country: data.country ?? "",
        contactId: data.contactId ?? "",
        companyId: data.companyId ?? "",
        closeDate: data.closeDate ? new Date(data.closeDate).toISOString().split("T")[0] : "",
        notes: data.notes ?? "",
      });
      setStatusState(Object.fromEntries(data.activities.map((a) => [a.id, a.status ?? "OPEN"])));
    });
    fetch("/api/contacts").then((r) => r.json()).then(setContacts);
    fetch("/api/companies").then((r) => r.json()).then(setCompanies);
  }, [id]);

  async function handleSave() {
    setSaving(true);
    const res = await fetch(`/api/deals/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const updated = await res.json();
    setDeal((prev) =>
      prev ? {
        ...prev, ...updated,
        contact: contacts.find((c) => c.id === updated.contactId) ?? null,
        company: companies.find((c) => c.id === updated.companyId) ?? null,
        user: prev.user, activities: prev.activities,
      } : prev
    );
    setEditing(false);
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm(tr.deals.deleteConfirm)) return;
    await fetch(`/api/deals/${id}`, { method: "DELETE" });
    router.push("/deals");
  }

  const STATUS_CYCLE: Record<string, string> = { OPEN: "IN_PROGRESS", IN_PROGRESS: "DONE", DONE: "OPEN" };
  async function cycleStatus(activityId: string) {
    const next = STATUS_CYCLE[statusState[activityId] ?? "OPEN"] ?? "OPEN";
    setStatusState((s) => ({ ...s, [activityId]: next }));
    await fetch(`/api/activities/${activityId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    });
  }

  if (!deal) return (
    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">{tr.common.loading}</div>
  );

  const stageStyle = STAGE_STYLE[deal.stage] ?? STAGE_STYLE.LEAD;

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <Link href="/deals" className="text-slate-400 hover:text-slate-600 text-sm font-medium mt-1">{tr.common.back}</Link>
        <span className="text-slate-300 mt-1">/</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-semibold text-slate-900">{deal.title}</h1>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${stageStyle.badge}`}>
              {tr.deals.stageLabel[deal.stage as keyof typeof tr.deals.stageLabel]}
            </span>
            {deal.value != null && (
              <span className="text-lg font-bold text-slate-900">{deal.value.toLocaleString("de-DE")} €</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
            {deal.contact && (
              <Link href={`/contacts/${deal.contact.id}`} className="hover:text-blue-600 hover:underline">{deal.contact.firstName} {deal.contact.lastName}</Link>
            )}
            {deal.contact && deal.company && <span>·</span>}
            {deal.company && (
              <Link href={`/companies/${deal.company.id}`} className="hover:text-blue-600 hover:underline">{deal.company.name}</Link>
            )}
            {deal.user && (
              <>
                <span>·</span>
                <div className="flex items-center gap-1">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold" style={{ backgroundColor: deal.user.color }}>
                    {deal.user.initials}
                  </div>
                  <span>{deal.user.name}</span>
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
        {/* Left: Deal info */}
        <div className="col-span-2">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.deals.fTitle}</p>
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
                  <label className="form-label">{tr.deals.fTitle} *</label>
                  <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.deals.fValue}</label>
                  <input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.deals.fStage}</label>
                  <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="form-input">
                    {Object.keys(STAGE_STYLE).map((s) => (
                      <option key={s} value={s}>{tr.deals.stageLabel[s as keyof typeof tr.deals.stageLabel]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.deals.fCountry}</label>
                  <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="form-input">
                    <option value="">{tr.common.noCountry}</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.deals.fCloseDate}</label>
                  <input type="date" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.deals.fContact}</label>
                  <select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })} className="form-input">
                    <option value="">{tr.common.noContact}</option>
                    {contacts.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.deals.fCompany}</label>
                  <select value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })} className="form-input">
                    <option value="">{tr.common.noCompany}</option>
                    {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.deals.fNotes}</label>
                  <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={4} className="form-input" />
                </div>
              </div>
            ) : (
              <dl className="flex flex-col gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.deals.fValue}</dt>
                  <dd className="text-slate-700 font-semibold">{deal.value != null ? `${deal.value.toLocaleString("de-DE")} €` : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.deals.fStage}</dt>
                  <dd>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${stageStyle.badge}`}>
                      {tr.deals.stageLabel[deal.stage as keyof typeof tr.deals.stageLabel]}
                    </span>
                  </dd>
                </div>
                {deal.country && (
                  <div>
                    <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.deals.fCountry}</dt>
                    <dd className="text-slate-700 flex items-center gap-1.5">
                      <span className="flag">{COUNTRIES.find(c => c.code === deal.country)?.flag}</span>
                      {COUNTRIES.find(c => c.code === deal.country)?.[lang] ?? deal.country}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.deals.fContact}</dt>
                  <dd>{deal.contact ? (
                    <Link href={`/contacts/${deal.contact.id}`} className="text-blue-600 hover:underline">{deal.contact.firstName} {deal.contact.lastName}</Link>
                  ) : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.deals.fCompany}</dt>
                  <dd>{deal.company ? (
                    <Link href={`/companies/${deal.company.id}`} className="text-blue-600 hover:underline">{deal.company.name}</Link>
                  ) : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.deals.fCloseDate}</dt>
                  <dd className="text-slate-700">{deal.closeDate ? new Date(deal.closeDate).toLocaleDateString(lang) : <span className="text-slate-300">—</span>}</dd>
                </div>
                {deal.notes && (
                  <div className="pt-2 border-t border-slate-100">
                    <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">{tr.deals.fNotes}</dt>
                    <dd><TranslateButton text={deal.notes} /></dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        </div>

        {/* Right: Activities */}
        <div className="col-span-3">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.deals.activities} ({deal.activities.length})</p>
              <Link href={`/activities/new`} className="text-xs text-blue-600 hover:underline font-medium">{tr.deals.newActivity}</Link>
            </div>
            {deal.activities.length === 0 ? (
              <div className="px-5 py-8 text-center text-slate-300 text-sm">{tr.common.none}</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {deal.activities.map((act) => {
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
                        {act.dueDate && (
                          <span className="text-xs text-slate-400 shrink-0">{new Date(act.dueDate).toLocaleDateString(lang)}</span>
                        )}
                        {act.user && (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[9px] font-bold shrink-0" style={{ backgroundColor: act.user.color }}>
                            {act.user.initials}
                          </div>
                        )}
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
            )}
          </div>

          <div className="mt-4">
            <Link
              href={`/activities/new?type=MEETING`}
              className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-200 rounded-xl text-sm text-slate-400 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all"
            >
              ◎ {tr.activities.postMeeting}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
