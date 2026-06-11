"use client";
import { useState } from "react";
import { useLang } from "@/lib/useLang";
import { useTranslation } from "@/lib/useTranslation";

interface Props {
  text: string;
  sourceLang?: string;
}

export default function TranslateButton({ text, sourceLang }: Props) {
  const lang = useLang();
  const tr = useTranslation();
  const [translated, setTranslated] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!text) return null;

  async function translate() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, sourceLang: sourceLang ?? "auto", targetLang: lang }),
    });
    const data = await res.json();
    if (data.error === "no_key") {
      setError("API-Key fehlt — in .env.local eintragen");
    } else if (data.error) {
      setError("Fehler bei der Übersetzung");
    } else {
      setTranslated(data.translated ?? text);
    }
    setLoading(false);
  }

  const displayText = showOriginal ? text : (translated ?? text);

  return (
    <div>
      <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{displayText}</p>
      <div className="flex items-center gap-2 mt-2">
        {error ? (
          <span className="text-xs text-red-500 bg-red-50 px-2.5 py-1 rounded-full border border-red-200">
            {error}
          </span>
        ) : !translated ? (
          <button
            onClick={translate}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200 transition-colors"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeOpacity="0.2"/>
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                {tr.translate.translating}
              </>
            ) : (
              <>{tr.translate.btn}</>
            )}
          </button>
        ) : (
          <button
            onClick={() => setShowOriginal(!showOriginal)}
            className="text-xs text-slate-400 hover:text-slate-600 underline"
          >
            {showOriginal ? tr.translate.translated : tr.translate.original}
          </button>
        )}
      </div>
    </div>
  );
}
