"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import { COUNTRIES } from "@/lib/i18n";

export default function NewCompanyPage() {
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [loading, setLoading] = useState(false);

  function getUserId() {
    return document.cookie.match(/userId=([^;]+)/)?.[1] ?? null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const data = {
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      industry: (form.elements.namedItem("industry") as HTMLInputElement).value,
      website: (form.elements.namedItem("website") as HTMLInputElement).value,
      phone: (form.elements.namedItem("phone") as HTMLInputElement).value,
      address: (form.elements.namedItem("address") as HTMLInputElement).value,
      country: (form.elements.namedItem("country") as HTMLSelectElement).value,
      userId: getUserId(),
    };
    await fetch("/api/companies", { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json" } });
    router.push("/companies");
    router.refresh();
  }

  const inputCls = "w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white";
  const labelCls = "block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide";

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/companies" className="text-gray-400 hover:text-gray-600 text-sm">{tr.common.back}</Link>
        <h1 className="text-2xl font-bold text-gray-900">{tr.companies.newTitle}</h1>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-5">
        <div>
          <label className={labelCls}>{tr.companies.fName} *</label>
          <input name="name" required className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.companies.fIndustry}</label>
            <input name="industry" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tr.companies.fWebsite}</label>
            <input name="website" className={inputCls} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{tr.companies.fPhone}</label>
            <input name="phone" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{tr.companies.fCountry}</label>
            <select name="country" className={inputCls}>
              <option value="">{tr.common.noCountry}</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls}>{tr.companies.fAddress}</label>
          <input name="address" className={inputCls} />
        </div>
        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 text-sm font-semibold disabled:opacity-50 transition-colors">
          {loading ? tr.companies.saving : tr.companies.save}
        </button>
      </form>
    </div>
  );
}
