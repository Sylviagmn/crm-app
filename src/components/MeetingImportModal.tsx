"use client";
import { useState, useEffect } from "react";
import type { Translations, Lang } from "@/lib/i18n";

type ParsedMeeting = {
  title: string;
  companyName: string | null;
  meetingDate: string | null;
  participants: string[];
  summary: string;
  keyPoints: string[];
  nextSteps: { title: string; type: string; assignee: string | null; dueDate: string | null }[];
};

type Company = { id: string; name: string };

function getUserId(): string | null {
  return document.cookie.match(/userId=([^;]+)/)?.[1] ?? null;
}

export default function MeetingImportModal({ lang, tr }: { lang: Lang; tr: Translations }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"paste" | "review">("paste");
  const [rawText, setRawText] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [parsed, setParsed] = useState<ParsedMeeting | null>(null);
  const [error, setError] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open && companies.length === 0) {
      fetch("/api/companies").then((r) => r.json()).then((data: Company[]) => setCompanies(data));
    }
  }, [open, companies.length]);

  function openModal() {
    setOpen(true);
    setStep("paste");
    setRawText("");
    setParsed(null);
    setError("");
    setSelectedCompanyId("");
    setSaved(false);
  }

  async function analyse() {
    if (!rawText.trim()) return;
    setAnalysing(true);
    setError("");
    try {
      const res = await fetch("/api/meetings/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rawText, lang }),
      });
      const data = await res.json();
      if (data.error === "no_key") { setError(tr.activities.importNoKey); return; }
      if (data.error) { setError(data.error); return; }
      setParsed(data);
      setStep("review");
      // Pre-select company if AI found one
      if (data.companyName) {
        const match = companies.find((c) => c.name.toLowerCase().includes(data.companyName.toLowerCase()));
        if (match) setSelectedCompanyId(match.id);
      }
    } catch {
      setError("Error");
    } finally {
      setAnalysing(false);
    }
  }

  async function save() {
    if (!parsed) return;
    setSaving(true);
    const userId = getUserId();
    const companyId = selectedCompanyId || null;

    // Build meeting notes: full raw text + structured info
    const participantsLine = parsed.participants.length > 0
      ? `${tr.activities.importParticipants}: ${parsed.participants.join(", ")}\n`
      : "";
    const keyPointsBlock = parsed.keyPoints.length > 0
      ? `\n${tr.activities.importKeyPoints}:\n${parsed.keyPoints.map((k) => `• ${k}`).join("\n")}`
      : "";
    const meetingNotes = `${parsed.summary}\n\n${participantsLine}${keyPointsBlock}\n\n---\n${rawText}`;

    // Create the MEETING activity
    await fetch("/api/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "MEETING",
        title: parsed.title,
        notes: meetingNotes,
        dueDate: parsed.meetingDate ?? null,
        status: "DONE",
        lang,
        userId,
      }),
    });

    // Create TASK activities for each next step
    await Promise.all(parsed.nextSteps.map((step) =>
      fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: step.type ?? "TASK",
          title: step.title,
          notes: step.assignee ? `Assigné: ${step.assignee}` : null,
          dueDate: step.dueDate ?? null,
          status: "OPEN",
          lang,
          userId,
        }),
      })
    ));

    setSaved(true);
    setSaving(false);
    setTimeout(() => {
      setOpen(false);
      window.location.reload();
    }, 1200);
  }

  const TYPE_COLOR: Record<string, string> = {
    TASK: "bg-amber-50 text-amber-700",
    CALL: "bg-emerald-50 text-emerald-700",
    EMAIL: "bg-blue-50 text-blue-700",
    MEETING: "bg-violet-50 text-violet-700",
  };

  return (
    <>
      <button onClick={openModal} className="btn-outline">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M8 1v10M3 7l5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M1 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
        </svg>
        {tr.activities.importBtn}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)} />

          {/* Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center">
                  <span className="text-violet-600 text-base">◎</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900">{tr.activities.importTitle}</h2>
              </div>
              <button onClick={() => setOpen(false)} className="text-slate-300 hover:text-slate-500 transition-colors text-lg leading-none">✕</button>
            </div>

            {/* Step indicator */}
            <div className="flex items-center gap-2 px-6 py-3 bg-slate-50 border-b border-slate-100">
              <div className={`flex items-center gap-1.5 text-xs font-semibold ${step === "paste" ? "text-violet-600" : "text-slate-400"}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === "paste" ? "bg-violet-100 text-violet-600" : "bg-emerald-100 text-emerald-600"}`}>
                  {step === "review" ? "✓" : "1"}
                </span>
                Paste
              </div>
              <div className="w-8 h-px bg-slate-200" />
              <div className={`flex items-center gap-1.5 text-xs font-semibold ${step === "review" ? "text-violet-600" : "text-slate-300"}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === "review" ? "bg-violet-100 text-violet-600" : "bg-slate-100 text-slate-300"}`}>2</span>
                Review
              </div>
            </div>

            {error && (
              <div className="px-6 pt-4">
                <div className="flex items-start gap-2.5 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0 mt-0.5 text-red-500">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M8 5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <circle cx="8" cy="11.5" r="0.75" fill="currentColor"/>
                  </svg>
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              </div>
            )}

            <div className="overflow-y-auto flex-1 p-6">
              {step === "paste" && (
                <div className="space-y-4">
                  <textarea
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder={tr.activities.importPaste}
                    rows={10}
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 bg-slate-50 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100 placeholder:text-slate-300 resize-none font-mono leading-relaxed"
                    autoFocus
                  />
                </div>
              )}

              {step === "review" && parsed && (
                <div className="space-y-5">
                  {/* Title */}
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Titre</p>
                    <p className="font-semibold text-slate-900 text-base">{parsed.title}</p>
                    {parsed.meetingDate && (
                      <p className="text-xs text-slate-400 mt-0.5">{new Date(parsed.meetingDate).toLocaleDateString(lang)}</p>
                    )}
                  </div>

                  {/* Participants */}
                  {parsed.participants.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{tr.activities.importParticipants}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {parsed.participants.map((p, i) => (
                          <span key={i} className="bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-full">{p}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Summary */}
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Résumé</p>
                    <p className="text-sm text-slate-700 leading-relaxed">{parsed.summary}</p>
                  </div>

                  {/* Key points */}
                  {parsed.keyPoints.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{tr.activities.importKeyPoints}</p>
                      <ul className="space-y-1">
                        {parsed.keyPoints.map((k, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                            <span className="text-violet-400 mt-0.5 shrink-0">•</span>
                            {k}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Next steps */}
                  {parsed.nextSteps.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{tr.activities.importNextSteps}</p>
                      <div className="space-y-2">
                        {parsed.nextSteps.map((s, i) => (
                          <div key={i} className="flex items-start gap-2.5 bg-slate-50 rounded-lg px-3 py-2.5">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-md shrink-0 mt-0.5 ${TYPE_COLOR[s.type] ?? "bg-slate-100 text-slate-600"}`}>
                              {s.type}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-800">{s.title}</p>
                              {(s.assignee || s.dueDate) && (
                                <p className="text-xs text-slate-400 mt-0.5">
                                  {s.assignee && <span>{s.assignee}</span>}
                                  {s.assignee && s.dueDate && <span> · </span>}
                                  {s.dueDate && <span>{new Date(s.dueDate).toLocaleDateString(lang)}</span>}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Company assignment */}
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">{tr.activities.importSelectCompany}</p>
                    <div className="relative">
                      <select
                        value={selectedCompanyId}
                        onChange={(e) => setSelectedCompanyId(e.target.value)}
                        className="w-full appearance-none bg-white border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm text-slate-700 shadow-sm focus:border-violet-400 focus:ring-2 focus:ring-violet-100 focus:outline-none cursor-pointer"
                      >
                        <option value="">— {tr.common.noCompany} —</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </div>
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
              {step === "paste" ? (
                <>
                  <button onClick={() => setOpen(false)} className="text-sm text-slate-400 hover:text-slate-600 transition-colors">{tr.common.cancel}</button>
                  <button
                    onClick={analyse}
                    disabled={!rawText.trim() || analysing}
                    className="btn-primary bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {analysing ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25"/>
                          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                        {tr.activities.importAnalyzing}
                      </span>
                    ) : tr.activities.importAnalyze}
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setStep("paste")} className="text-sm text-slate-400 hover:text-slate-600 transition-colors">← Back</button>
                  <button
                    onClick={save}
                    disabled={saving || saved}
                    className="btn-primary bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saved ? (
                      <span className="flex items-center gap-1.5">✓ {tr.activities.importSaved}</span>
                    ) : saving ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25"/>
                          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                        {tr.common.saving}
                      </span>
                    ) : tr.activities.importConfirm}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
