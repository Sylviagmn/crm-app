"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import { COUNTRIES, getCountryName } from "@/lib/i18n";
import TranslateButton from "@/components/TranslateButton";
import FlagIcon from "@/components/FlagIcon";

type User = { id: string; name: string; color: string; initials: string };
type Company = { id: string; name: string };
type Activity = {
  id: string; type: string; title: string; notes: string | null; lang: string | null;
  status: string; dueDate: string | null; user: User | null;
};
type Deal = { id: string; title: string; stage: string; value: number | null; user: User | null };
type Contact = {
  id: string; firstName: string; lastName: string;
  email: string | null; phone: string | null; jobTitle: string | null;
  country: string | null; status: string; notes: string | null;
  companyId: string | null; company: Company | null;
  user: User | null; activities: Activity[]; deals: Deal[];
};

const STATUS_STYLE: Record<string, { badge: string; dot: string }> = {
  COLD_LEAD:  { badge: "bg-slate-100 text-slate-600",      dot: "bg-slate-400" },
  WARM_LEAD:  { badge: "bg-amber-50 text-amber-700",       dot: "bg-amber-400" },
  HOT_LEAD:   { badge: "bg-red-50 text-red-600",           dot: "bg-red-500" },
  PROSPECT:   { badge: "bg-blue-50 text-blue-700",         dot: "bg-blue-500" },
  SIGNED:     { badge: "bg-emerald-50 text-emerald-700",   dot: "bg-emerald-500" },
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

export default function ContactPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [contact, setContact] = useState<Contact | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    jobTitle: "", companyId: "", status: "COLD_LEAD", country: "", notes: "",
  });
  const [statusState, setStatusState] = useState<Record<string, string>>({});
  const [suggestion, setSuggestion] = useState<{ summary: string; nextAction: string; timing: string; draft: string } | null>(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  async function generateSuggestion() {
    if (!contact) return;
    setLoadingSuggestion(true);
    setSuggestion(null);
    const res = await fetch("/api/suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId: contact.id, lang }),
    });
    const data = await res.json();
    if (data.error === "no_key") {
      setSuggestion({ summary: "", nextAction: tr.suggestions.noKey, timing: "", draft: "" });
    } else if (data.error) {
      setSuggestion({ summary: "", nextAction: tr.suggestions.error, timing: "", draft: "" });
    } else {
      setSuggestion(data);
    }
    setLoadingSuggestion(false);
  }

  function copyDraft() {
    if (!suggestion?.draft) return;
    navigator.clipboard.writeText(suggestion.draft);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  }

  useEffect(() => {
    fetch(`/api/contacts/${id}`).then((r) => r.json()).then((data: Contact) => {
      setContact(data);
      setForm({
        firstName: data.firstName, lastName: data.lastName,
        email: data.email ?? "", phone: data.phone ?? "",
        jobTitle: data.jobTitle ?? "", companyId: data.companyId ?? "",
        status: data.status ?? "COLD_LEAD", country: data.country ?? "", notes: data.notes ?? "",
      });
      setStatusState(Object.fromEntries(data.activities.map((a) => [a.id, a.status ?? "OPEN"])));
    });
  }, [id]);

  async function handleSave() {
    setSaving(true);
    const res = await fetch(`/api/contacts/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const updated = await res.json();
    setContact((prev) => prev ? { ...prev, ...updated, company: prev.company, user: prev.user, activities: prev.activities, deals: prev.deals } : prev);
    setEditing(false);
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm(tr.contacts.deleteConfirm)) return;
    await fetch(`/api/contacts/${id}`, { method: "DELETE" });
    router.push("/contacts");
  }

  const STATUS_CYCLE: Record<string, string> = { OPEN: "IN_PROGRESS", IN_PROGRESS: "DONE", DONE: "OPEN" };
  async function cycleStatus(activityId: string) {
    const next = STATUS_CYCLE[statusState[activityId] ?? "OPEN"] ?? "OPEN";
    setStatusState((s) => ({ ...s, [activityId]: next }));
    await fetch(`/api/activities/${activityId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    });
  }

  if (!contact) return (
    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">{tr.common.loading}</div>
  );

  const statusStyle = STATUS_STYLE[contact.status] ?? STATUS_STYLE.COLD_LEAD;

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <Link href="/contacts" className="text-slate-400 hover:text-slate-600 text-sm font-medium mt-1">{tr.common.back}</Link>
        <span className="text-slate-300 mt-1">/</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-semibold text-slate-900">{contact.firstName} {contact.lastName}</h1>
            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${statusStyle.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
              {tr.contacts.statusLabel[contact.status as keyof typeof tr.contacts.statusLabel]}
            </span>
            {contact.country && (
              <span className="text-sm text-slate-500 flex items-center gap-1.5"><FlagIcon code={contact.country} /> {getCountryName(contact.country, lang)}</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
            {contact.jobTitle && <span>{contact.jobTitle}</span>}
            {contact.jobTitle && contact.company && <span>·</span>}
            {contact.company && (
              <Link href={`/companies/${contact.company.id}`} className="hover:text-blue-600 hover:underline">{contact.company.name}</Link>
            )}
            {contact.user && (
              <>
                <span>·</span>
                <div className="flex items-center gap-1">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold" style={{ backgroundColor: contact.user.color }}>
                    {contact.user.initials}
                  </div>
                  <span>{contact.user.name}</span>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {contact.email && (
            <a href={`mailto:${contact.email}`} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-colors">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M2 4h12v9H2V4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M2 4l6 5 6-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
              E-Mail
            </a>
          )}
          {contact.phone && (
            <a href={`tel:${contact.phone}`} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 transition-colors">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M5 1h2l1 3-1.5 1.5a8 8 0 0 0 4 4L12 8l3 1v2a2 2 0 0 1-2 2A13 13 0 0 1 1 3a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>
              Anrufen
            </a>
          )}
          {!editing && (
            <button onClick={() => setEditing(true)} className="btn-outline">{tr.common.edit}</button>
          )}
          <button onClick={handleDelete} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors">
            {tr.common.delete}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-5">
        {/* Left: Contact info */}
        <div className="col-span-2 flex flex-col gap-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.contacts.fFirstName} / {tr.contacts.fLastName}</p>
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="form-label">{tr.contacts.fFirstName}</label>
                    <input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">{tr.contacts.fLastName}</label>
                    <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="form-input" />
                  </div>
                </div>
                <div>
                  <label className="form-label">{tr.contacts.fEmail}</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.contacts.fPhone}</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.contacts.fJobTitle}</label>
                  <input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} className="form-input" />
                </div>
                <div>
                  <label className="form-label">{tr.contacts.fStatus}</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="form-input">
                    {Object.keys(STATUS_STYLE).map((s) => (
                      <option key={s} value={s}>{tr.contacts.statusLabel[s as keyof typeof tr.contacts.statusLabel]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.contacts.fCountry}</label>
                  <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="form-input">
                    <option value="">{tr.common.noCountry}</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">{tr.contacts.fNotes}</label>
                  <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} className="form-input" />
                </div>
              </div>
            ) : (
              <dl className="flex flex-col gap-3 text-sm">
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.contacts.fEmail}</dt>
                  <dd>{contact.email ? <a href={`mailto:${contact.email}`} className="text-blue-600 hover:underline">{contact.email}</a> : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.contacts.fPhone}</dt>
                  <dd>{contact.phone ? <a href={`tel:${contact.phone}`} className="text-slate-700 hover:text-blue-600">{contact.phone}</a> : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.contacts.fJobTitle}</dt>
                  <dd className="text-slate-700">{contact.jobTitle ?? <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.contacts.fCountry}</dt>
                  <dd className="text-slate-700">{contact.country ? <span className="flex items-center gap-1.5"><FlagIcon code={contact.country} /> {getCountryName(contact.country, lang)}</span> : <span className="text-slate-300">—</span>}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-0.5">{tr.contacts.fCompany}</dt>
                  <dd>{contact.company ? <Link href={`/companies/${contact.company.id}`} className="text-blue-600 hover:underline">{contact.company.name}</Link> : <span className="text-slate-300">—</span>}</dd>
                </div>
                {contact.notes && (
                  <div className="pt-2 border-t border-slate-100">
                    <dt className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">{tr.contacts.fNotes}</dt>
                    <dd><TranslateButton text={contact.notes} /></dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          {/* AI Suggestions — Gemini style */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
            {/* Gradient header */}
            <div className="px-5 py-3.5 flex items-center justify-between" style={{ background: "linear-gradient(135deg, #EEF2FF 0%, #F5F3FF 50%, #EDE9FE 100%)" }}>
              <div className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <defs>
                    <linearGradient id="gem-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#4F46E5"/>
                      <stop offset="50%" stopColor="#7C3AED"/>
                      <stop offset="100%" stopColor="#06B6D4"/>
                    </linearGradient>
                  </defs>
                  <path d="M12 2.5C12 2.5 13.5 8 18.5 9.5C13.5 11 12 16.5 12 16.5C12 16.5 10.5 11 5.5 9.5C10.5 8 12 2.5 12 2.5Z" fill="url(#gem-grad)"/>
                  <path d="M19.5 17C19.5 17 20.3 19.7 22 20.5C20.3 21.3 19.5 24 19.5 24C19.5 24 18.7 21.3 17 20.5C18.7 19.7 19.5 17 19.5 17Z" fill="url(#gem-grad)" opacity="0.7"/>
                  <path d="M4 3C4 3 4.6 5 6 5.5C4.6 6 4 8 4 8C4 8 3.4 6 2 5.5C3.4 5 4 3 4 3Z" fill="url(#gem-grad)" opacity="0.6"/>
                </svg>
                <span className="text-sm font-bold" style={{ background: "linear-gradient(90deg, #4F46E5, #7C3AED)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {tr.suggestions.title}
                </span>
              </div>
              <button
                onClick={generateSuggestion}
                disabled={loadingSuggestion}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full text-white disabled:opacity-60 transition-opacity hover:opacity-90"
                style={{ background: "linear-gradient(135deg, #4F46E5, #7C3AED)" }}
              >
                {loadingSuggestion ? (
                  <>
                    <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2" strokeOpacity="0.3"/>
                      <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    {tr.suggestions.generating}
                  </>
                ) : suggestion ? tr.suggestions.refresh : tr.suggestions.generate}
              </button>
            </div>

            <div className="px-5 py-4">
              {/* Empty state */}
              {!suggestion && !loadingSuggestion && (
                <div className="flex flex-col items-center gap-2 py-5 text-center">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, #EEF2FF, #EDE9FE)" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2.5C12 2.5 13.5 8 18.5 9.5C13.5 11 12 16.5 12 16.5C12 16.5 10.5 11 5.5 9.5C10.5 8 12 2.5 12 2.5Z" fill="#A5B4FC"/>
                    </svg>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Analysiert Status, Aktivitäten<br/>und offene Deals
                  </p>
                </div>
              )}

              {/* Loading shimmer */}
              {loadingSuggestion && (
                <div className="space-y-2.5 py-2">
                  {[90, 75, 85, 60, 80].map((w, i) => (
                    <div
                      key={i}
                      className="h-2.5 rounded-full animate-pulse"
                      style={{ width: `${w}%`, background: i < 3 ? "linear-gradient(90deg, #E0E7FF, #EDE9FE, #E0E7FF)" : "#F1F5F9" }}
                    />
                  ))}
                </div>
              )}

              {/* Results */}
              {suggestion && !loadingSuggestion && (
                <div className="space-y-4">
                  {/* Summary — Google AI overview style */}
                  {suggestion.summary && (
                    <p className="text-sm text-slate-700 leading-relaxed pl-3 border-l-2 border-violet-300">
                      {suggestion.summary}
                    </p>
                  )}

                  {/* Next action */}
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 inline-block" />
                      {tr.suggestions.nextAction}
                    </p>
                    <p className="text-sm text-slate-800 leading-relaxed">{suggestion.nextAction}</p>
                  </div>

                  {/* Timing chip */}
                  {suggestion.timing && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-amber-800 border border-amber-200" style={{ background: "#FFFBEB" }}>
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4"/>
                        <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      {suggestion.timing}
                    </div>
                  )}

                  {/* Draft */}
                  {suggestion.draft && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tr.suggestions.draft}</p>
                        <button onClick={copyDraft} className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
                          {copiedDraft ? "✓ " + tr.suggestions.copied : tr.suggestions.copy}
                        </button>
                      </div>
                      <div className="rounded-lg p-3.5 border border-slate-200 bg-slate-50">
                        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{suggestion.draft}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Deals + Activities */}
        <div className="col-span-3 flex flex-col gap-4">
          {/* Deals */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.contacts.deals} ({contact.deals.length})</p>
              <Link href="/deals/new" className="text-xs text-blue-600 hover:underline font-medium">+ {tr.deals.newBtn.replace("+ ", "")}</Link>
            </div>
            {contact.deals.length === 0 ? (
              <div className="px-5 py-6 text-center text-slate-300 text-sm">{tr.common.none}</div>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {contact.deals.map((deal) => (
                    <tr key={deal.id} className="tr-row">
                      <td className="td-cell">
                        <Link href={`/deals/${deal.id}`} className="font-medium text-slate-800 hover:text-blue-600">{deal.title}</Link>
                      </td>
                      <td className="td-cell text-right">
                        {deal.value != null ? <span className="font-semibold text-slate-900">{deal.value.toLocaleString("de-DE")} €</span> : null}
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

          {/* Activities */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.contacts.activities} ({contact.activities.length})</p>
              <Link href={`/activities/new?contactId=${contact.id}`} className="text-xs text-blue-600 hover:underline font-medium">+ {tr.activities.newBtn.replace("+ ", "")}</Link>
            </div>
            {contact.activities.length === 0 ? (
              <div className="px-5 py-6 text-center text-slate-300 text-sm">{tr.common.none}</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {contact.activities.map((act) => {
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
        </div>
      </div>
    </div>
  );
}
