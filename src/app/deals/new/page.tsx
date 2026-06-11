"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";
import { useLang } from "@/lib/useLang";
import { COUNTRIES } from "@/lib/i18n";
import EntityComboInput from "@/components/EntityComboInput";

type ContactDraft = {
  firstName: string; lastName: string; email: string; phone: string;
  jobTitle: string; status: string; country: string;
};
type CompanyDraft = {
  name: string; industry: string; website: string; country: string;
};

const LEAD_STATUSES = ["COLD_LEAD", "WARM_LEAD", "HOT_LEAD", "PROSPECT", "SIGNED"] as const;

export default function NewDealPage() {
  const router = useRouter();
  const tr = useTranslation();
  const lang = useLang();
  const [loading, setLoading] = useState(false);

  // Contact: link existing OR create new
  const [contactId, setContactId] = useState("");
  const [contactMode, setContactMode] = useState<"search" | "new">("search");
  const [contactDraft, setContactDraft] = useState<ContactDraft>({
    firstName: "", lastName: "", email: "", phone: "", jobTitle: "", status: "COLD_LEAD", country: "",
  });

  // Company: link existing OR create new
  const [companyId, setCompanyId] = useState("");
  const [companyMode, setCompanyMode] = useState<"search" | "new">("search");
  const [companyDraft, setCompanyDraft] = useState<CompanyDraft>({
    name: "", industry: "", website: "", country: "",
  });

  function getUserId() {
    return document.cookie.match(/userId=([^;]+)/)?.[1] ?? null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const userId = getUserId();

    // Create company if in "new" mode and name is filled
    let resolvedCompanyId = companyId || null;
    if (companyMode === "new" && companyDraft.name.trim()) {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyDraft.name.trim(),
          industry: companyDraft.industry || null,
          website: companyDraft.website || null,
          country: companyDraft.country || null,
          userId,
        }),
      });
      const company = await res.json();
      resolvedCompanyId = company.id;
    }

    // Create contact if in "new" mode and first/last name is filled
    let resolvedContactId = contactId || null;
    if (contactMode === "new" && contactDraft.firstName.trim()) {
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: contactDraft.firstName.trim(),
          lastName: contactDraft.lastName.trim() || "—",
          email: contactDraft.email || null,
          phone: contactDraft.phone || null,
          jobTitle: contactDraft.jobTitle || null,
          status: contactDraft.status,
          country: contactDraft.country || null,
          companyId: resolvedCompanyId,
          userId,
        }),
      });
      const contact = await res.json();
      resolvedContactId = contact.id;
    }

    const data = {
      title: (form.elements.namedItem("title") as HTMLInputElement).value,
      value: (form.elements.namedItem("value") as HTMLInputElement).value,
      stage: (form.elements.namedItem("stage") as HTMLSelectElement).value,
      country: (form.elements.namedItem("country") as HTMLSelectElement).value,
      notes: (form.elements.namedItem("notes") as HTMLTextAreaElement).value,
      contactId: resolvedContactId,
      companyId: resolvedCompanyId,
      userId,
    };
    await fetch("/api/deals", { method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json" } });
    router.push("/deals");
    router.refresh();
  }

  const inputCls = "form-input";
  const labelCls = "form-label";
  const selectCls = "form-input appearance-none";

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/deals" className="text-slate-400 hover:text-slate-600 text-sm font-medium">{tr.common.back}</Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-xl font-semibold text-slate-900">{tr.deals.newTitle}</h1>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">

        {/* ── Deal info ── */}
        <div className="card p-6 flex flex-col gap-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide -mb-1">Deal</p>
          <div>
            <label className={labelCls}>{tr.deals.fTitle} *</label>
            <input name="title" required className={inputCls} placeholder="z.B. Logora Premium — Spiegel" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>{tr.deals.fValue}</label>
              <div className="relative">
                <input name="value" type="number" min="0" step="0.01" className={`${inputCls} pr-8`} placeholder="0" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">€</span>
              </div>
            </div>
            <div>
              <label className={labelCls}>{tr.deals.fStage}</label>
              <select name="stage" className={selectCls}>
                {Object.entries(tr.deals.stageLabel).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>{tr.deals.fCountry ?? tr.contacts.fCountry}</label>
            <select name="country" className={selectCls}>
              <option value="">{tr.common.noCountry}</option>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>{tr.deals.fNotes}</label>
            <textarea name="notes" rows={3} className={inputCls} />
          </div>
        </div>

        {/* ── Contact ── */}
        <div className="card p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between -mb-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.deals.fContact}</p>
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setContactMode("search")}
                className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${contactMode === "search" ? "bg-white text-slate-700 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
              >
                {tr.common.search}
              </button>
              <button
                type="button"
                onClick={() => setContactMode("new")}
                className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${contactMode === "new" ? "bg-white text-slate-700 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
              >
                + Neu
              </button>
            </div>
          </div>

          {contactMode === "search" ? (
            <EntityComboInput
              name="contactId"
              placeholder={tr.common.search}
              searchUrl="/api/contacts"
              createUrl="/api/contacts"
              buildLabel={(i) => `${i.firstName} ${i.lastName}`}
              buildSub={(i) => String(i.email ?? i.jobTitle ?? "")}
              buildCreatePayload={(q) => {
                const parts = q.trim().split(" ");
                return { firstName: parts[0] ?? q, lastName: parts.slice(1).join(" ") || "—", userId: getUserId() };
              }}
              createLabel={(q) => `+ "${q}"`}
              onSelect={(id) => setContactId(id)}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{tr.contacts.fFirstName} *</label>
                  <input
                    className={inputCls}
                    value={contactDraft.firstName}
                    onChange={(e) => setContactDraft((d) => ({ ...d, firstName: e.target.value }))}
                    placeholder="Marie"
                  />
                </div>
                <div>
                  <label className={labelCls}>{tr.contacts.fLastName}</label>
                  <input
                    className={inputCls}
                    value={contactDraft.lastName}
                    onChange={(e) => setContactDraft((d) => ({ ...d, lastName: e.target.value }))}
                    placeholder="Dupont"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{tr.contacts.fEmail}</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={contactDraft.email}
                    onChange={(e) => setContactDraft((d) => ({ ...d, email: e.target.value }))}
                    placeholder="marie@example.com"
                  />
                </div>
                <div>
                  <label className={labelCls}>{tr.contacts.fPhone}</label>
                  <input
                    className={inputCls}
                    value={contactDraft.phone}
                    onChange={(e) => setContactDraft((d) => ({ ...d, phone: e.target.value }))}
                    placeholder="+33 6 12 34 56 78"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{tr.contacts.fJobTitle}</label>
                  <input
                    className={inputCls}
                    value={contactDraft.jobTitle}
                    onChange={(e) => setContactDraft((d) => ({ ...d, jobTitle: e.target.value }))}
                    placeholder="CEO"
                  />
                </div>
                <div>
                  <label className={labelCls}>{tr.contacts.fStatus}</label>
                  <select
                    className={selectCls}
                    value={contactDraft.status}
                    onChange={(e) => setContactDraft((d) => ({ ...d, status: e.target.value }))}
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{tr.contacts.statusLabel[s]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>{tr.contacts.fCountry}</label>
                <select
                  className={selectCls}
                  value={contactDraft.country}
                  onChange={(e) => setContactDraft((d) => ({ ...d, country: e.target.value }))}
                >
                  <option value="">{tr.common.noCountry}</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* ── Company ── */}
        <div className="card p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between -mb-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.deals.fCompany}</p>
            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setCompanyMode("search")}
                className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${companyMode === "search" ? "bg-white text-slate-700 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
              >
                {tr.common.search}
              </button>
              <button
                type="button"
                onClick={() => setCompanyMode("new")}
                className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${companyMode === "new" ? "bg-white text-slate-700 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
              >
                + Neu
              </button>
            </div>
          </div>

          {companyMode === "search" ? (
            <EntityComboInput
              name="companyId"
              placeholder={tr.common.search}
              searchUrl="/api/companies"
              createUrl="/api/companies"
              buildLabel={(i) => String(i.name)}
              buildSub={(i) => {
                const country = typeof i.country === "string" ? COUNTRIES.find(c => c.code === i.country)?.[lang] ?? i.country : "";
                return [i.industry, country].filter(Boolean).join(" · ");
              }}
              buildCreatePayload={(q) => ({ name: q, userId: getUserId() })}
              createLabel={(q) => `+ "${q}"`}
              onSelect={(id) => setCompanyId(id)}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{tr.companies.fName} *</label>
                  <input
                    className={inputCls}
                    value={companyDraft.name}
                    onChange={(e) => setCompanyDraft((d) => ({ ...d, name: e.target.value }))}
                    placeholder="Acme GmbH"
                  />
                </div>
                <div>
                  <label className={labelCls}>{tr.companies.fIndustry}</label>
                  <input
                    className={inputCls}
                    value={companyDraft.industry}
                    onChange={(e) => setCompanyDraft((d) => ({ ...d, industry: e.target.value }))}
                    placeholder="SaaS"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{tr.companies.fWebsite}</label>
                  <input
                    className={inputCls}
                    value={companyDraft.website}
                    onChange={(e) => setCompanyDraft((d) => ({ ...d, website: e.target.value }))}
                    placeholder="acme.com"
                  />
                </div>
                <div>
                  <label className={labelCls}>{tr.companies.fCountry ?? tr.contacts.fCountry}</label>
                  <select
                    className={selectCls}
                    value={companyDraft.country}
                    onChange={(e) => setCompanyDraft((d) => ({ ...d, country: e.target.value }))}
                  >
                    <option value="">{tr.common.noCountry}</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.flag} {c[lang]}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? tr.deals.saving : tr.deals.save}
          </button>
          <Link href="/deals" className="btn-outline">{tr.common.cancel}</Link>
        </div>
      </form>
    </div>
  );
}
