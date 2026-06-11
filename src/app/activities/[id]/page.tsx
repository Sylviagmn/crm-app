"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import TranslateButton from "@/components/TranslateButton";

type User = { id: string; name: string; color: string; initials: string };
type Contact = { id: string; firstName: string; lastName: string };
type Deal = { id: string; title: string };
type Activity = {
  id: string; type: string; title: string; notes: string | null; lang: string | null;
  status: string; dueDate: string | null;
  contact: Contact | null; deal: Deal | null; user: User | null;
};

const TYPE_STYLE: Record<string, string> = {
  CALL: "bg-emerald-50 text-emerald-700", EMAIL: "bg-blue-50 text-blue-700",
  MEETING: "bg-violet-50 text-violet-700", TASK: "bg-amber-50 text-amber-700", NOTE: "bg-slate-100 text-slate-600",
};

export default function ActivityPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const STATUS_CYCLE: Record<string, string> = { OPEN: "IN_PROGRESS", IN_PROGRESS: "DONE", DONE: "OPEN" };
  const STATUS_STYLE: Record<string, string> = {
    OPEN: "bg-amber-50 text-amber-700 border-amber-200",
    IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
    DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  const STATUS_LABEL: Record<string, string> = { OPEN: "Offen", IN_PROGRESS: "In Bearbeitung", DONE: "Erledigt" };

  const [form, setForm] = useState({
    type: "MEETING", title: "", notes: "", dueDate: "", contactId: "", dealId: "",
  });

  useEffect(() => {
    fetch(`/api/activities/${id}`).then((r) => r.json()).then((data: Activity) => {
      setActivity(data);
        setForm({
        type: data.type, title: data.title, notes: data.notes ?? "",
        dueDate: data.dueDate ? new Date(data.dueDate).toISOString().split("T")[0] : "",
        contactId: data.contact?.id ?? "", dealId: data.deal?.id ?? "",
      });
    });
    fetch("/api/contacts").then((r) => r.json()).then(setContacts);
    fetch("/api/deals").then((r) => r.json()).then(setDeals);
  }, [id]);

  async function handleSave() {
    setSaving(true);
    const res = await fetch(`/api/activities/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: form.type, title: form.title, notes: form.notes,
        dueDate: form.dueDate || null,
        contactId: form.contactId || null, dealId: form.dealId || null,
      }),
    });
    const updated = await res.json();
    setActivity((prev) => prev ? {
      ...prev, ...updated,
      contact: contacts.find((c) => c.id === form.contactId) ?? null,
      deal: deals.find((d) => d.id === form.dealId) ?? null,
    } : prev);
    setEditing(false);
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm("Aktivität wirklich löschen?")) return;
    await fetch(`/api/activities/${id}`, { method: "DELETE" });
    router.push("/activities");
  }

  async function cycleStatus() {
    if (!activity) return;
    const next = STATUS_CYCLE[activity.status] ?? "OPEN";
    await fetch(`/api/activities/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setActivity((prev) => prev ? { ...prev, status: next } : prev);
  }

  if (!activity) return (
    <div className="flex items-center justify-center h-64 text-slate-400 text-sm">{tr.common.loading}</div>
  );

  const typeStyle = TYPE_STYLE[activity.type] ?? TYPE_STYLE.NOTE;
  const statusStyle = STATUS_STYLE[activity.status] ?? STATUS_STYLE.OPEN;
  const needsTranslation = !!activity.notes && !!activity.lang && activity.lang !== lang;

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="flex items-start gap-3 mb-6">
        <Link href="/activities" className="text-slate-400 hover:text-slate-600 text-sm font-medium mt-1">{tr.common.back}</Link>
        <span className="text-slate-300 mt-1">/</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${typeStyle}`}>
              {tr.activities.typeLabel[activity.type as keyof typeof tr.activities.typeLabel]}
            </span>
            <h1 className={`text-xl font-semibold ${activity.status === "DONE" ? "line-through text-slate-400" : "text-slate-900"}`}>
              {activity.title}
            </h1>
          </div>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
            {activity.contact && (
              <Link href={`/contacts/${activity.contact.id}`} className="hover:text-blue-600 hover:underline">
                {activity.contact.firstName} {activity.contact.lastName}
              </Link>
            )}
            {activity.contact && activity.deal && <span>·</span>}
            {activity.deal && (
              <Link href={`/deals/${activity.deal.id}`} className="hover:text-blue-600 hover:underline">
                {activity.deal.title}
              </Link>
            )}
            {activity.dueDate && (
              <>
                <span>·</span>
                <span>{new Date(activity.dueDate).toLocaleDateString(lang)}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={cycleStatus}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors hover:opacity-80 ${statusStyle}`}
          >
            {STATUS_LABEL[activity.status] ?? activity.status}
          </button>
          {!editing && (
            <button onClick={() => setEditing(true)} className="btn-outline">{tr.common.edit}</button>
          )}
          <button onClick={handleDelete} className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors">
            {tr.common.delete}
          </button>
        </div>
      </div>

      <div className="card p-6">
        {editing ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">{tr.activities.fType}</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="form-input">
                  {Object.entries(tr.activities.typeLabel).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">{tr.activities.fDueDate}</label>
                <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="form-input" />
              </div>
            </div>
            <div>
              <label className="form-label">{tr.activities.fTitle} *</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="form-input" />
            </div>
            <div>
              <label className="form-label">{tr.activities.fNotes}</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={6} className="form-input" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">{tr.activities.fContact}</label>
                <select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })} className="form-input">
                  <option value="">{tr.common.noContact}</option>
                  {contacts.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">{tr.activities.fDeal}</label>
                <select value={form.dealId} onChange={(e) => setForm({ ...form, dealId: e.target.value })} className="form-input">
                  <option value="">{tr.common.noDeal}</option>
                  {deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 pt-2 border-t border-slate-100">
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? tr.common.saving : tr.common.save}
              </button>
              <button onClick={() => setEditing(false)} className="btn-outline">{tr.common.cancel}</button>
            </div>
          </div>
        ) : (
          <dl className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="form-label">{tr.activities.fType}</dt>
                <dd>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${typeStyle}`}>
                    {tr.activities.typeLabel[activity.type as keyof typeof tr.activities.typeLabel]}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="form-label">{tr.activities.fDueDate}</dt>
                <dd className="text-slate-700">{activity.dueDate ? new Date(activity.dueDate).toLocaleDateString(lang) : <span className="text-slate-300">—</span>}</dd>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="form-label">{tr.activities.fContact}</dt>
                <dd>{activity.contact ? (
                  <Link href={`/contacts/${activity.contact.id}`} className="text-blue-600 hover:underline">{activity.contact.firstName} {activity.contact.lastName}</Link>
                ) : <span className="text-slate-300">—</span>}</dd>
              </div>
              <div>
                <dt className="form-label">{tr.activities.fDeal}</dt>
                <dd>{activity.deal ? (
                  <Link href={`/deals/${activity.deal.id}`} className="text-blue-600 hover:underline">{activity.deal.title}</Link>
                ) : <span className="text-slate-300">—</span>}</dd>
              </div>
            </div>
            {activity.notes ? (
              <div className="pt-3 border-t border-slate-100">
                <dt className="form-label mb-2">{tr.activities.fNotes}</dt>
                <dd>
                  <TranslateButton text={activity.notes!} sourceLang={activity.lang ?? undefined} />
                </dd>
              </div>
            ) : null}
          </dl>
        )}
      </div>
    </div>
  );
}
