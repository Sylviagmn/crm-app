"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";

export default function NewActivityPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tr = useTranslation();
  const lang = useLang();
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<{ id: string; firstName: string; lastName: string }[]>([]);
  const [deals, setDeals] = useState<{ id: string; title: string }[]>([]);

  const defaultType = searchParams.get("type") ?? "MEETING";
  const defaultContactId = searchParams.get("contactId") ?? "";
  const defaultDealId = searchParams.get("dealId") ?? "";

  useEffect(() => {
    fetch("/api/contacts").then((r) => r.json()).then(setContacts);
    fetch("/api/deals").then((r) => r.json()).then(setDeals);
  }, []);

  function getUserId() {
    return document.cookie.match(/userId=([^;]+)/)?.[1] ?? null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const data = {
      type: (form.elements.namedItem("type") as HTMLSelectElement).value,
      title: (form.elements.namedItem("title") as HTMLInputElement).value,
      notes: (form.elements.namedItem("notes") as HTMLTextAreaElement).value,
      dueDate: (form.elements.namedItem("dueDate") as HTMLInputElement).value,
      contactId: (form.elements.namedItem("contactId") as HTMLSelectElement).value,
      dealId: (form.elements.namedItem("dealId") as HTMLSelectElement).value,
      userId: getUserId(),
      lang,
    };
    await fetch("/api/activities", { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json" } });
    router.push("/activities");
    router.refresh();
  }

  const inputCls = "form-input";
  const labelCls = "form-label";

  const isMeeting = defaultType === "MEETING";

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/activities" className="text-slate-400 hover:text-slate-600 text-sm font-medium">{tr.common.back}</Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-xl font-semibold text-slate-900">
          {isMeeting ? tr.activities.newMeetingNote : tr.activities.newTitle}
        </h1>
      </div>

      {isMeeting && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-5 flex items-start gap-3">
          <span className="text-xl text-blue-600">◎</span>
          <div>
            <p className="text-sm font-semibold text-blue-800">{tr.activities.postMeeting}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.activities.fType} *</label>
            <select name="type" defaultValue={defaultType} className={inputCls}>
              {Object.entries(tr.activities.typeLabel).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tr.activities.fDueDate}</label>
            <input name="dueDate" type="date" className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{tr.activities.fTitle} *</label>
          <input name="title" required className={inputCls} />
        </div>

        <div>
          <label className={labelCls}>{tr.activities.fNotes}</label>
          <textarea
            name="notes"
            rows={isMeeting ? 6 : 3}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.activities.fContact}</label>
            <select name="contactId" defaultValue={defaultContactId} className={inputCls}>
              <option value="">{tr.common.noContact}</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>{tr.activities.fDeal}</label>
            <select name="dealId" defaultValue={defaultDealId} className={inputCls}>
              <option value="">{tr.common.noDeal}</option>
              {deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </div>
        </div>

        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 text-sm font-semibold disabled:opacity-50 transition-colors">
          {loading ? tr.activities.saving : tr.activities.save}
        </button>
      </form>
    </div>
  );
}
