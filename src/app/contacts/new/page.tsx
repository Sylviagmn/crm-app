"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import { COUNTRIES } from "@/lib/i18n";

export default function NewContactPage() {
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [loading, setLoading] = useState(false);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    fetch("/api/companies").then((r) => r.json()).then(setCompanies);
  }, []);

  function getUserId() {
    return document.cookie.match(/userId=([^;]+)/)?.[1] ?? null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const data = {
      firstName: (form.elements.namedItem("firstName") as HTMLInputElement).value,
      lastName: (form.elements.namedItem("lastName") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      phone: (form.elements.namedItem("phone") as HTMLInputElement).value,
      jobTitle: (form.elements.namedItem("jobTitle") as HTMLInputElement).value,
      country: (form.elements.namedItem("country") as HTMLSelectElement).value,
      status: (form.elements.namedItem("status") as HTMLSelectElement).value,
      notes: (form.elements.namedItem("notes") as HTMLTextAreaElement).value,
      companyId: (form.elements.namedItem("companyId") as HTMLSelectElement).value,
      userId: getUserId(),
    };
    await fetch("/api/contacts", { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json" } });
    router.push("/contacts");
    router.refresh();
  }

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white";
  const labelCls = "block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide";

  const statusColors: Record<string, string> = {
    COLD_LEAD: "🔵", WARM_LEAD: "🟡", HOT_LEAD: "🟠", PROSPECT: "🟣", SIGNED: "🟢",
  };

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/contacts" className="text-gray-400 hover:text-gray-600 text-sm">{tr.common.back}</Link>
        <h1 className="text-2xl font-bold text-gray-900">{tr.contacts.newTitle}</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-5">
        {/* Name row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.contacts.fFirstName} *</label>
            <input name="firstName" required className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tr.contacts.fLastName} *</label>
            <input name="lastName" required className={inputCls} />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className={labelCls}>{tr.contacts.fStatus}</label>
          <select name="status" className={inputCls}>
            {Object.entries(tr.contacts.statusLabel).map(([v, l]) => (
              <option key={v} value={v}>{statusColors[v]} {l}</option>
            ))}
          </select>
        </div>

        {/* Contact info row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.contacts.fEmail}</label>
            <input name="email" type="email" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tr.contacts.fPhone}</label>
            <input name="phone" className={inputCls} />
          </div>
        </div>

        {/* Job title + company row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.contacts.fJobTitle}</label>
            <input name="jobTitle" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tr.contacts.fCompany}</label>
            <select name="companyId" className={inputCls}>
              <option value="">{tr.common.noCompany}</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {/* Country */}
        <div>
          <label className={labelCls}>{tr.contacts.fCountry}</label>
          <select name="country" className={inputCls}>
            <option value="">{tr.common.noCountry}</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
            ))}
          </select>
        </div>

        {/* Notes */}
        <div>
          <label className={labelCls}>{tr.contacts.fNotes}</label>
          <textarea name="notes" rows={4} className={inputCls} />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 text-sm font-semibold disabled:opacity-50 transition-colors"
        >
          {loading ? tr.contacts.saving : tr.contacts.save}
        </button>
      </form>
    </div>
  );
}
