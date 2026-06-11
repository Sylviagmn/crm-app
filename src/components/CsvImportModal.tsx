"use client";
import { useState, useRef } from "react";
import type { Translations } from "@/lib/i18n";

type Row = Record<string, string>;

const EXPECTED_COLS = ["firstName", "lastName", "email", "phone", "jobTitle", "company", "country", "status"];
const COL_ALIASES: Record<string, string[]> = {
  firstName:  ["firstname", "vorname", "prénom", "nombre", "first name", "first_name"],
  lastName:   ["lastname", "nachname", "nom", "apellido", "last name", "last_name"],
  email:      ["email", "e-mail", "mail", "correo"],
  phone:      ["phone", "telefon", "téléphone", "teléfono", "telefone", "tel"],
  jobTitle:   ["jobtitle", "position", "title", "poste", "cargo", "job_title", "job title", "rolle"],
  company:    ["company", "unternehmen", "entreprise", "empresa", "azienda", "firma"],
  country:    ["country", "land", "pays", "país", "paese"],
  status:     ["status", "lead status", "leadstatus", "statut"],
};

function detectColumn(header: string): string | null {
  const h = header.toLowerCase().trim();
  for (const [col, aliases] of Object.entries(COL_ALIASES)) {
    if (aliases.includes(h) || h === col) return col;
  }
  return null;
}

function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(/[,;	]/).map((h) => h.replace(/^"|"$/g, "").trim());
  const rows = lines.slice(1).map((line) =>
    line.split(/[,;	]/).map((v) => v.replace(/^"|"$/g, "").trim())
  );
  return { headers, rows };
}

function getUserId(): string | null {
  return document.cookie.match(/userId=([^;]+)/)?.[1] ?? null;
}

export default function CsvImportModal({ tr }: { tr: Translations }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"upload" | "map" | "preview" | "done">("upload");
  const [rawCsv, setRawCsv] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ created: number; skipped: number; skippedList: string[] } | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function openModal() {
    setOpen(true);
    setStep("upload");
    setRawCsv("");
    setHeaders([]);
    setRawRows([]);
    setMapping({});
    setResult(null);
    setError("");
  }

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setRawCsv(text);
      processText(text);
    };
    reader.readAsText(file, "UTF-8");
  }

  function processText(text: string) {
    try {
      const { headers: h, rows } = parseCsv(text);
      setHeaders(h);
      setRawRows(rows);
      // Auto-detect mapping
      const auto: Record<string, string> = {};
      h.forEach((header) => {
        const col = detectColumn(header);
        if (col) auto[col] = header;
      });
      setMapping(auto);
      setStep("map");
    } catch {
      setError("CSV konnte nicht gelesen werden.");
    }
  }

  function buildRows(): Row[] {
    return rawRows
      .filter((row) => row.some((v) => v.trim()))
      .map((row) => {
        const obj: Row = {};
        EXPECTED_COLS.forEach((col) => {
          const header = mapping[col];
          if (header) {
            const idx = headers.indexOf(header);
            obj[col] = idx >= 0 ? (row[idx] ?? "") : "";
          }
        });
        return obj;
      });
  }

  async function doImport() {
    setImporting(true);
    setError("");
    try {
      const rows = buildRows();
      const res = await fetch("/api/contacts/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows, userId: getUserId() }),
      });
      const data = await res.json();
      setResult(data);
      setStep("done");
    } catch {
      setError("Import fehlgeschlagen.");
    } finally {
      setImporting(false);
    }
  }

  const previewRows = buildRows().slice(0, 5);
  const totalRows = rawRows.filter((r) => r.some((v) => v.trim())).length;

  return (
    <>
      <button onClick={openModal} className="btn-outline">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M2 11v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M8 2v8M5 5l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        CSV Import
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-bold">CSV</div>
                <h2 className="text-base font-semibold text-slate-900">CSV Import — {tr.nav.contacts}</h2>
              </div>
              <button onClick={() => setOpen(false)} className="text-slate-300 hover:text-slate-500 text-lg leading-none">✕</button>
            </div>

            {/* Steps indicator */}
            <div className="flex items-center gap-2 px-6 py-3 bg-slate-50 border-b border-slate-100 text-xs font-semibold">
              {(["upload", "map", "preview", "done"] as const).map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  {i > 0 && <div className="w-6 h-px bg-slate-200" />}
                  <span className={`flex items-center gap-1 ${step === s ? "text-blue-600" : ["upload", "map", "preview", "done"].indexOf(step) > i ? "text-emerald-500" : "text-slate-300"}`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === s ? "bg-blue-100 text-blue-600" : ["upload", "map", "preview", "done"].indexOf(step) > i ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-300"}`}>
                      {["upload", "map", "preview", "done"].indexOf(step) > i ? "✓" : i + 1}
                    </span>
                    {["Datei", "Spalten", "Vorschau", "Fertig"][i]}
                  </span>
                </div>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 p-6">
              {/* Step 1: Upload */}
              {step === "upload" && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">
                    Lade eine CSV-Datei hoch. Unterstützte Spalten: <span className="font-mono text-xs bg-slate-100 px-1 rounded">firstName, lastName, email, phone, jobTitle, company, country, status</span>
                  </p>
                  <div
                    className="border-2 border-dashed border-slate-200 rounded-xl p-10 text-center hover:border-blue-300 hover:bg-blue-50/30 transition-colors cursor-pointer"
                    onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                  >
                    <svg className="mx-auto mb-3 text-slate-300" width="32" height="32" viewBox="0 0 24 24" fill="none">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
                      <path d="M14 2v6h6M12 12v6M9 15l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <p className="text-sm font-medium text-slate-500">CSV hier ablegen oder klicken</p>
                    <p className="text-xs text-slate-300 mt-1">UTF-8, Komma- oder Semikolon-getrennt</p>
                  </div>
                  <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                  {error && <p className="text-sm text-red-500">{error}</p>}
                </div>
              )}

              {/* Step 2: Column mapping */}
              {step === "map" && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">{headers.length} Spalten erkannt · {totalRows} Zeilen</p>
                  <div className="grid grid-cols-2 gap-3">
                    {EXPECTED_COLS.map((col) => (
                      <div key={col}>
                        <label className="form-label">{col}</label>
                        <div className="relative">
                          <select
                            className="w-full appearance-none form-input pr-8"
                            value={mapping[col] ?? ""}
                            onChange={(e) => setMapping((m) => ({ ...m, [col]: e.target.value }))}
                          >
                            <option value="">— nicht importieren —</option>
                            {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
                            <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Preview */}
              {step === "preview" && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">{totalRows} Kontakte werden importiert. Vorschau der ersten 5:</p>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50">
                          {EXPECTED_COLS.filter((c) => mapping[c]).map((c) => (
                            <th key={c} className="px-3 py-2 text-left font-semibold text-slate-500 uppercase tracking-wide">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewRows.map((row, i) => (
                          <tr key={i} className="border-t border-slate-100">
                            {EXPECTED_COLS.filter((c) => mapping[c]).map((c) => (
                              <td key={c} className="px-3 py-2 text-slate-700 truncate max-w-24">{row[c] || <span className="text-slate-300">—</span>}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {error && <p className="text-sm text-red-500">{error}</p>}
                </div>
              )}

              {/* Step 4: Done */}
              {step === "done" && result && (
                <div className="space-y-4 text-center py-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto text-emerald-600 text-2xl">✓</div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{result.created} Kontakte importiert</p>
                    {result.skipped > 0 && <p className="text-sm text-slate-400 mt-1">{result.skipped} übersprungen</p>}
                  </div>
                  {result.skippedList.length > 0 && (
                    <div className="text-left bg-amber-50 border border-amber-100 rounded-xl p-4 max-h-40 overflow-y-auto">
                      <p className="text-xs font-semibold text-amber-700 mb-2">Übersprungen:</p>
                      {result.skippedList.map((s, i) => <p key={i} className="text-xs text-amber-600">{s}</p>)}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
              {step === "upload" && (
                <button onClick={() => setOpen(false)} className="text-sm text-slate-400 hover:text-slate-600">{tr.common.cancel}</button>
              )}
              {step === "map" && (
                <>
                  <button onClick={() => setStep("upload")} className="text-sm text-slate-400 hover:text-slate-600">← Zurück</button>
                  <button
                    onClick={() => setStep("preview")}
                    disabled={!mapping.firstName}
                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Vorschau →
                  </button>
                </>
              )}
              {step === "preview" && (
                <>
                  <button onClick={() => setStep("map")} className="text-sm text-slate-400 hover:text-slate-600">← Zurück</button>
                  <button onClick={doImport} disabled={importing} className="btn-primary disabled:opacity-50">
                    {importing ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25"/>
                          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                        Importiere...
                      </span>
                    ) : `${totalRows} Kontakte importieren`}
                  </button>
                </>
              )}
              {step === "done" && (
                <button
                  onClick={() => { setOpen(false); window.location.reload(); }}
                  className="btn-primary mx-auto"
                >
                  Fertig
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
