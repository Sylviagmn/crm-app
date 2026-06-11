"use client";
import { useState } from "react";
import { LANGS, type Lang } from "@/lib/i18n";

export default function LanguageSwitcher({ currentLang }: { currentLang: Lang }) {
  const [open, setOpen] = useState(false);

  function select(lang: Lang) {
    document.cookie = `lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    setOpen(false);
    window.location.reload();
  }

  const current = LANGS.find((l) => l.code === currentLang) ?? LANGS[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-slate-800"
      >
        <span>{current.flag}</span>
        <span>{current.code.toUpperCase()}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" className="opacity-50">
          <path d="M2 3.5 5 6.5 8 3.5" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-20 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden w-44">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => select(l.code)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                  l.code === currentLang
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{l.flag}</span>
                <span>{l.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
