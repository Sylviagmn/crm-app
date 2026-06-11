"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import { COUNTRIES, getCountryName, type Lang, type Translations } from "@/lib/i18n";
import Link from "next/link";

type AIInsights = { facts: string[]; recommendations: string[] };
type NewsItem = { headline: string; summary: string; category: string; impact: string; company: string | null };
type ChatMessage = { role: "user" | "assistant"; content: string };

type Contact = { id: string; firstName: string; lastName: string; email: string | null; country: string | null; status: string; createdAt: Date };
type Company = { id: string; name: string; country: string | null };
type Deal = { id: string; title: string; stage: string; value: number | null; country: string | null };

const STATUS_ORDER = ["COLD_LEAD", "WARM_LEAD", "HOT_LEAD", "PROSPECT", "SIGNED"] as const;
const STATUS_COLOR: Record<string, string> = {
  COLD_LEAD: "bg-slate-400", WARM_LEAD: "bg-amber-400",
  HOT_LEAD: "bg-red-500", PROSPECT: "bg-blue-500", SIGNED: "bg-emerald-500",
};
const STATUS_TEXT: Record<string, string> = {
  COLD_LEAD: "bg-slate-100 text-slate-600", WARM_LEAD: "bg-amber-50 text-amber-700",
  HOT_LEAD: "bg-red-50 text-red-600", PROSPECT: "bg-blue-50 text-blue-700",
  SIGNED: "bg-emerald-50 text-emerald-700",
};
const OPEN_STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION"];

const CATEGORY_ICON: Record<string, string> = {
  Leadership: "👔", Market: "📈", Regulatory: "⚖️", "M&A": "🤝", Economic: "💰",
};
const IMPACT_STYLE: Record<string, string> = {
  High: "bg-red-50 text-red-600 border border-red-100",
  Medium: "bg-amber-50 text-amber-600 border border-amber-100",
  Low: "bg-slate-50 text-slate-500 border border-slate-200",
};

function fmt(n: number) {
  return n.toLocaleString("de-DE", { maximumFractionDigits: 0 });
}

function SelectWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative inline-flex">
      {children}
      <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

const selectCls = "appearance-none bg-white border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors";

export default function MarketsClient({ contacts, companies, deals, lang, tr }: {
  contacts: Contact[]; companies: Company[]; deals: Deal[]; lang: Lang; tr: Translations;
}) {
  const [selectedCountry, setSelectedCountry] = useState<string>("");

  // AI Insights
  const [aiInsights, setAiInsights] = useState<AIInsights | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiCountry, setAiCountry] = useState<string>("");

  // News
  const [news, setNews] = useState<NewsItem[] | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsCountry, setNewsCountry] = useState<string>("");

  // Chat
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const availableCountries = useMemo(() => {
    const seen = new Set<string>();
    contacts.forEach((c) => { if (c.country) seen.add(c.country); });
    companies.forEach((c) => { if (c.country) seen.add(c.country); });
    deals.forEach((d) => { if (d.country) seen.add(d.country); });
    return [...seen].sort((a, b) => {
      const ac = contacts.filter(c => c.country === a).length;
      const bc = contacts.filter(c => c.country === b).length;
      return bc - ac;
    });
  }, [contacts, companies, deals]);

  const fc = useMemo(() => selectedCountry ? contacts.filter(c => c.country === selectedCountry) : contacts, [contacts, selectedCountry]);
  const fco = useMemo(() => selectedCountry ? companies.filter(c => c.country === selectedCountry) : companies, [companies, selectedCountry]);
  const fd = useMemo(() => selectedCountry ? deals.filter(d => d.country === selectedCountry) : deals, [deals, selectedCountry]);

  const statusCounts = useMemo(() => {
    const m: Record<string, number> = {};
    STATUS_ORDER.forEach(s => { m[s] = fc.filter(c => c.status === s).length; });
    return m;
  }, [fc]);

  const pipeline = fd.filter(d => OPEN_STAGES.includes(d.stage)).reduce((s, d) => s + (d.value ?? 0), 0);
  const won = fd.filter(d => d.stage === "CLOSED_WON").reduce((s, d) => s + (d.value ?? 0), 0);
  const openDeals = fd.filter(d => OPEN_STAGES.includes(d.stage)).length;
  const convRate = fc.length > 0 ? Math.round(((statusCounts["SIGNED"] ?? 0) / fc.length) * 100) : 0;

  const stageCounts = useMemo(() => {
    const m: Record<string, { count: number; value: number }> = {};
    fd.forEach(d => { m[d.stage] = { count: (m[d.stage]?.count ?? 0) + 1, value: (m[d.stage]?.value ?? 0) + (d.value ?? 0) }; });
    return m;
  }, [fd]);

  const recentContacts = useMemo(() => [...fc].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10), [fc]);
  const companyNames = useMemo(() => fco.map(c => c.name), [fco]);

  function buildContext() {
    return {
      country: selectedCountry,
      countryName: selectedCountry ? getCountryName(selectedCountry, lang) : "All Markets",
      contactCount: fc.length,
      hotLeads: statusCounts["HOT_LEAD"] ?? 0,
      signed: statusCounts["SIGNED"] ?? 0,
      openDeals,
      pipelineValue: pipeline,
      convRate,
      companyNames: companyNames.slice(0, 15),
    };
  }

  async function generateInsights() {
    if (!selectedCountry) return;
    setAiLoading(true); setAiError(null); setAiInsights(null); setAiCountry(selectedCountry);
    const res = await fetch("/api/markets/insights", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: selectedCountry, countryName: getCountryName(selectedCountry, lang), contactCount: fc.length, hotLeads: statusCounts["HOT_LEAD"] ?? 0, signed: statusCounts["SIGNED"] ?? 0, openDeals, pipelineValue: pipeline, convRate, lang }),
    });
    const data = await res.json();
    if (data.error === "no_key") setAiError("no_key");
    else if (data.error) setAiError("error");
    else setAiInsights(data);
    setAiLoading(false);
  }

  async function generateNews() {
    setNewsLoading(true); setNewsError(null); setNews(null); setNewsCountry(selectedCountry);
    const res = await fetch("/api/markets/news", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: selectedCountry, countryName: selectedCountry ? getCountryName(selectedCountry, lang) : "Global", companyNames: companyNames.slice(0, 12), lang }),
    });
    const data = await res.json();
    if (data.error === "no_key") setNewsError("no_key");
    else if (data.error) setNewsError("error");
    else setNews(data.news ?? []);
    setNewsLoading(false);
  }

  async function sendChat() {
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    const newMessages: ChatMessage[] = [...chatMessages, { role: "user", content: text }];
    setChatMessages(newMessages);
    setChatInput("");
    setChatLoading(true);
    const res = await fetch("/api/markets/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: newMessages, context: buildContext(), lang }),
    });
    const data = await res.json();
    if (data.response) {
      setChatMessages([...newMessages, { role: "assistant", content: data.response }]);
    }
    setChatLoading(false);
  }

  if (availableCountries.length === 0) {
    return (
      <div className="card p-12 text-center text-slate-300 text-sm">
        {tr.markets.noData} — {tr.markets.noDataAssign}
      </div>
    );
  }

  const suggests = [tr.markets.suggest1, tr.markets.suggest2, tr.markets.suggest3, tr.markets.suggest4] as string[];

  return (
    <div className="space-y-6">
      {/* Country filter */}
      <div className="card p-4 flex items-center gap-4">
        <label className="text-sm font-semibold text-slate-600 shrink-0">{tr.markets.selectCountry}</label>
        <SelectWrapper>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className={`${selectCls} min-w-56`}
          >
            <option value="">{tr.markets.allMarkets} ({contacts.length})</option>
            {availableCountries.map((code) => {
              const n = contacts.filter(c => c.country === code).length;
              return (
                <option key={code} value={code}>
                  [{code}] {getCountryName(code, lang)} — {n} {tr.markets.totalContacts.toLowerCase()}
                </option>
              );
            })}
          </select>
        </SelectWrapper>
        {selectedCountry && (
          <button onClick={() => setSelectedCountry("")} className="text-xs text-slate-400 hover:text-slate-700 transition-colors">
            ✕ {tr.markets.allMarkets}
          </button>
        )}
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: tr.markets.totalContacts, value: fc.length, color: "text-slate-900", sub: `${statusCounts["HOT_LEAD"] ?? 0} Hot` },
          { label: tr.markets.totalCompanies, value: fco.length, color: "text-slate-900", sub: "" },
          { label: tr.markets.openDeals, value: openDeals, color: "text-blue-600", sub: `${fmt(pipeline)} € Pipeline` },
          { label: tr.markets.wonRevenue, value: `${fmt(won)} €`, color: "text-emerald-700", sub: `${fd.filter(d => d.stage === "CLOSED_WON").length} ${tr.markets.customers}` },
          { label: tr.markets.conversionRate, value: `${convRate}%`, color: convRate >= 20 ? "text-emerald-600" : convRate >= 10 ? "text-amber-600" : "text-slate-500", sub: `${statusCounts["SIGNED"] ?? 0} ${tr.markets.customers}` },
        ].map(({ label, value, color, sub }) => (
          <div key={label} className="card p-4">
            <p className="text-xs text-slate-400 mb-1">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
          </div>
        ))}
      </div>

      {/* ── GOOGLE-STYLE AI HUB ── */}
      <div className="overflow-hidden rounded-2xl shadow-md border border-slate-200/60">
        {/* Gradient header */}
        <div className="relative bg-gradient-to-br from-[#1a73e8] via-[#5f6fb0] to-[#7c3aed] px-6 pt-7 pb-6 overflow-hidden">
          {/* Subtle circles */}
          <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-white/5" />

          {/* Logo row */}
          <div className="relative flex items-center gap-2 mb-5">
            <div className="flex gap-0.5 items-center">
              <span className="w-3 h-3 rounded-full bg-[#EA4335]" />
              <span className="w-3 h-3 rounded-full bg-[#FBBC04]" />
              <span className="w-3 h-3 rounded-full bg-[#34A853]" />
              <span className="w-3 h-3 rounded-full bg-white/80" />
            </div>
            <span className="text-white font-bold text-sm tracking-tight ml-1">Logora AI</span>
            <span className="text-white/40 text-xs">· Claude</span>
          </div>

          {/* Search / chat input */}
          <div className="relative max-w-2xl">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M10.5 10.5L13 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
              placeholder={tr.markets.chatInputPlaceholder}
              className="w-full bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl pl-11 pr-14 py-3.5 text-white placeholder-white/40 focus:bg-white/20 focus:border-white/50 focus:outline-none text-sm transition-all"
              disabled={chatLoading}
            />
            <button
              onClick={sendChat}
              disabled={chatLoading || !chatInput.trim()}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/35 disabled:opacity-30 rounded-xl px-3 py-1.5 transition-all flex items-center justify-center"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M1 13L13 1M13 1H5M13 1V9" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {/* Suggestion chips */}
          <div className="relative flex flex-wrap gap-2 mt-4">
            {suggests.map((chip) => (
              <button
                key={chip}
                onClick={() => { setChatInput(chip); }}
                className="px-3 py-1.5 text-xs rounded-full bg-white/15 hover:bg-white/30 text-white/85 border border-white/25 transition-all hover:border-white/50 font-medium"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Chat messages area */}
        {chatMessages.length > 0 && (
          <div className="max-h-80 overflow-y-auto px-5 py-4 space-y-3 bg-slate-50/60">
            {chatMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0 mr-2 mt-0.5">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <circle cx="6" cy="6" r="4" stroke="white" strokeWidth="1.2" opacity=".6" />
                      <path d="M4 6h4M6 4v4" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                )}
                <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  msg.role === "user"
                    ? "bg-gradient-to-br from-blue-600 to-violet-600 text-white"
                    : "bg-white text-slate-800 border border-slate-100"
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0 mr-2 mt-0.5">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <circle cx="6" cy="6" r="4" stroke="white" strokeWidth="1.2" opacity=".6" />
                    <path d="M4 6h4M6 4v4" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="bg-white border border-slate-100 rounded-2xl px-4 py-3 shadow-sm">
                  <div className="flex gap-1 items-center h-4">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}
        {chatMessages.length === 0 && !chatLoading && (
          <p className="text-sm text-slate-400 text-center py-5 px-5 bg-white">
            {tr.markets.chatPlaceholder}
          </p>
        )}
      </div>

      {/* AI Market Insights (country-specific) */}
      {selectedCountry && (
        <div className="overflow-hidden rounded-xl border border-violet-200/70 shadow-sm">
          <div className="px-5 py-4 border-b border-violet-100 bg-gradient-to-r from-violet-50 to-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-sm shrink-0">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-white">
                  <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Z" fill="currentColor" opacity=".4" />
                  <path d="M9 5.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM7 8h1v3.5h1V9.5H8V8H7Z" fill="currentColor" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-bold text-violet-900">{tr.markets.aiTitle}</h3>
                {aiInsights && aiCountry === selectedCountry && (
                  <p className="text-xs text-violet-400">{getCountryName(selectedCountry, lang)}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {aiInsights && aiCountry === selectedCountry && !aiLoading && (
                <button onClick={generateInsights} className="text-xs text-violet-500 hover:text-violet-700 font-medium transition-colors">{tr.markets.aiRefresh}</button>
              )}
              {(!aiInsights || aiCountry !== selectedCountry) && !aiLoading && (
                <button onClick={generateInsights} className="flex items-center gap-1.5 text-xs bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold px-3 py-1.5 rounded-lg hover:from-violet-700 hover:to-indigo-700 transition-all shadow-sm">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="shrink-0"><path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  {tr.markets.aiGenerate}
                </button>
              )}
            </div>
          </div>
          {aiLoading && (
            <div className="flex items-center gap-2 text-sm text-violet-500 py-5 px-5 bg-white">
              <svg className="animate-spin w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2" /><path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              {tr.markets.aiGenerating}
            </div>
          )}
          {aiError && !aiLoading && (
            <div className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg mx-5 my-4 px-4 py-3">
              {aiError === "no_key" ? tr.markets.aiNoKey : tr.markets.aiError}
            </div>
          )}
          {aiInsights && aiCountry === selectedCountry && !aiLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 bg-white">
              <div>
                <p className="text-[10px] font-bold text-violet-500 uppercase tracking-wide mb-2">{tr.markets.aiFacts}</p>
                <ul className="space-y-2">
                  {aiInsights.facts.map((fact, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-1.5 shrink-0" />{fact}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wide mb-2">{tr.markets.aiAdvice}</p>
                <ul className="space-y-2">
                  {aiInsights.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />{rec}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Market Intelligence News — Google News style */}
      <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-sm shrink-0">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="1" width="5.5" height="5.5" rx="1" fill="white" />
                <rect x="7.5" y="1" width="5.5" height="5.5" rx="1" fill="white" opacity=".6" />
                <rect x="1" y="7.5" width="5.5" height="5.5" rx="1" fill="white" opacity=".6" />
                <rect x="7.5" y="7.5" width="5.5" height="5.5" rx="1" fill="white" opacity=".3" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {tr.markets.newsTitle}{selectedCountry && news && newsCountry === selectedCountry ? ` — ${getCountryName(selectedCountry, lang)}` : ""}
              </h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-blue-500 to-violet-500 text-white shadow-sm">
              {tr.markets.aiGenerated}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {news && newsCountry === selectedCountry && !newsLoading && (
              <button onClick={generateNews} className="text-xs text-slate-500 hover:text-blue-600 font-medium flex items-center gap-1 transition-colors">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M10 6A4 4 0 1 1 6 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  <path d="M6 0.5V3l1.5-1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {tr.markets.newsRefresh}
              </button>
            )}
            {(!news || newsCountry !== selectedCountry) && !newsLoading && (
              <button onClick={generateNews} className="flex items-center gap-1.5 text-xs bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold px-4 py-2 rounded-lg hover:from-blue-700 hover:to-violet-700 transition-all shadow-sm">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="shrink-0"><path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                {tr.markets.newsLoad}
              </button>
            )}
          </div>
        </div>

        {newsLoading && (
          <div className="flex items-center gap-3 text-sm text-slate-500 py-6 px-5 bg-white">
            <svg className="animate-spin w-5 h-5 shrink-0 text-blue-500" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {tr.markets.newsLoading}
          </div>
        )}
        {newsError && !newsLoading && (
          <div className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg mx-5 my-4 px-4 py-3">
            {newsError === "no_key" ? tr.markets.aiNoKey : tr.markets.aiError}
          </div>
        )}
        {!news && !newsLoading && !newsError && (
          <p className="text-sm text-slate-400 py-8 px-5 text-center bg-white">{tr.markets.newsDescription}</p>
        )}
        {news && newsCountry === selectedCountry && !newsLoading && (
          <div className="divide-y divide-slate-50 bg-white">
            {news.map((item, i) => (
              <div key={i} className="flex items-start gap-4 p-4 hover:bg-slate-50/70 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center shrink-0 text-lg shadow-sm">
                  {CATEGORY_ICON[item.category] ?? "📌"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-snug mb-1">{item.headline}</p>
                  <p className="text-xs text-slate-500 leading-relaxed mb-2">{item.summary}</p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{item.category}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${IMPACT_STYLE[item.impact] ?? IMPACT_STYLE.Low}`}>{item.impact}</span>
                    {item.company && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">{item.company}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lead status breakdown */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">{tr.markets.byStatus}</h3>
          <div className="space-y-3">
            {STATUS_ORDER.map((s) => {
              const count = statusCounts[s] ?? 0;
              const pct = fc.length > 0 ? Math.round((count / fc.length) * 100) : 0;
              const label = tr.contacts.statusLabel[s as keyof typeof tr.contacts.statusLabel];
              return (
                <div key={s}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_TEXT[s]}`}>{label}</span>
                    <span className="text-sm font-bold text-slate-900">{count} <span className="text-xs font-normal text-slate-400">({pct}%)</span></span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${STATUS_COLOR[s]} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deal stages */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">{tr.markets.byStage}</h3>
          {fd.length === 0 ? (
            <p className="text-sm text-slate-300 text-center py-8">{tr.markets.noData}</p>
          ) : (
            <div className="space-y-3">
              {(["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as const).map((stage) => {
                const s = stageCounts[stage];
                if (!s || s.count === 0) return null;
                const pct = fd.length > 0 ? Math.round((s.count / fd.length) * 100) : 0;
                const colors: Record<string, string> = {
                  LEAD: "bg-slate-400", QUALIFIED: "bg-blue-400", PROPOSAL: "bg-amber-400",
                  NEGOTIATION: "bg-orange-500", CLOSED_WON: "bg-emerald-500", CLOSED_LOST: "bg-red-400",
                };
                return (
                  <div key={stage}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium text-slate-600">{tr.deals.stageLabel[stage as keyof typeof tr.deals.stageLabel]}</span>
                      <div className="flex items-center gap-3">
                        {s.value > 0 && <span className="text-xs text-slate-400">{fmt(s.value)} €</span>}
                        <span className="text-sm font-bold text-slate-900">{s.count} <span className="text-xs font-normal text-slate-400">({pct}%)</span></span>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${colors[stage]} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Contact list for this market */}
      {fc.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">
              {selectedCountry ? `${tr.markets.contactsIn} ${getCountryName(selectedCountry, lang)}` : tr.markets.recentContactsTitle} ({fc.length})
            </h3>
            <Link href="/contacts" className="text-xs text-blue-600 hover:underline">{tr.markets.showAll}</Link>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th-cell">{tr.contacts.colName}</th>
                <th className="th-cell">{tr.contacts.colEmail}</th>
                <th className="th-cell">{tr.contacts.colStatus}</th>
                {!selectedCountry && <th className="th-cell">{tr.contacts.colCountry}</th>}
              </tr>
            </thead>
            <tbody>
              {recentContacts.map((c) => (
                <tr key={c.id} className="tr-row">
                  <td className="td-cell">
                    <Link href={`/contacts/${c.id}`} className="font-medium text-blue-600 hover:underline">
                      {c.firstName} {c.lastName}
                    </Link>
                  </td>
                  <td className="td-cell text-slate-500">{c.email ?? "—"}</td>
                  <td className="td-cell">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_TEXT[c.status]}`}>
                      {tr.contacts.statusLabel[c.status as keyof typeof tr.contacts.statusLabel]}
                    </span>
                  </td>
                  {!selectedCountry && (
                    <td className="td-cell">
                      {c.country ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{c.country}</span>
                          <span className="text-slate-500">{getCountryName(c.country, lang)}</span>
                        </span>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* All markets summary */}
      {!selectedCountry && availableCountries.length > 1 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700">{tr.markets.allMarketsOverview}</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="th-cell">{tr.contacts.colCountry}</th>
                <th className="th-cell text-right">{tr.markets.totalContacts}</th>
                <th className="th-cell text-right">Hot</th>
                <th className="th-cell text-right">{tr.markets.customers}</th>
                <th className="th-cell text-right">{tr.markets.totalCompanies}</th>
                <th className="th-cell text-right">Pipeline</th>
                <th className="th-cell text-right">{tr.markets.conversionRate}</th>
              </tr>
            </thead>
            <tbody>
              {availableCountries.map((code) => {
                const cc = contacts.filter(c => c.country === code);
                const cco = companies.filter(c => c.country === code).length;
                const dc = deals.filter(d => d.country === code);
                const hot = cc.filter(c => c.status === "HOT_LEAD").length;
                const signed = cc.filter(c => c.status === "SIGNED").length;
                const pipe = dc.filter(d => OPEN_STAGES.includes(d.stage)).reduce((s, d) => s + (d.value ?? 0), 0);
                const conv = cc.length > 0 ? Math.round((signed / cc.length) * 100) : 0;
                return (
                  <tr key={code} className="tr-row cursor-pointer" onClick={() => setSelectedCountry(code)}>
                    <td className="td-cell">
                      <span className="inline-flex items-center gap-2">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{code}</span>
                        <span className="font-medium">{getCountryName(code, lang)}</span>
                      </span>
                    </td>
                    <td className="td-cell text-right font-semibold">{cc.length}</td>
                    <td className="td-cell text-right">{hot > 0 ? <span className="text-red-600 font-semibold">{hot}</span> : <span className="text-slate-300">—</span>}</td>
                    <td className="td-cell text-right">{signed > 0 ? <span className="text-emerald-600 font-semibold">{signed}</span> : <span className="text-slate-300">—</span>}</td>
                    <td className="td-cell text-right">{cco}</td>
                    <td className="td-cell text-right">{pipe > 0 ? `${fmt(pipe)} €` : "—"}</td>
                    <td className="td-cell text-right">
                      <span className={`font-semibold ${conv >= 20 ? "text-emerald-600" : conv >= 10 ? "text-amber-600" : "text-slate-400"}`}>{conv}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
