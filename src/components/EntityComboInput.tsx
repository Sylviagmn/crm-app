"use client";
import { useState, useEffect, useRef } from "react";

interface Option { id: string; label: string; sub?: string; }

interface Props {
  name: string;
  placeholder: string;
  searchUrl: string;
  createUrl: string;
  buildLabel: (item: Record<string, unknown>) => string;
  buildSub?: (item: Record<string, unknown>) => string;
  buildCreatePayload: (query: string, extra?: Record<string, string>) => Record<string, unknown>;
  createLabel: (query: string) => string;
  onSelect?: (id: string, label: string) => void;
  defaultValue?: string;
  defaultLabel?: string;
}

export default function EntityComboInput({
  name, placeholder, searchUrl, createUrl,
  buildLabel, buildSub, buildCreatePayload, createLabel,
  onSelect, defaultValue, defaultLabel,
}: Props) {
  const [query, setQuery] = useState(defaultLabel ?? "");
  const [results, setResults] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(defaultValue ?? "");
  const [creating, setCreating] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (!query.trim() || selectedId) { setResults([]); return; }
    timer.current = setTimeout(async () => {
      const url = searchUrl.includes("?") ? `${searchUrl}&q=${encodeURIComponent(query)}` : `${searchUrl}?q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      const json = await res.json();
      const items: Record<string, unknown>[] = Array.isArray(json) ? json : (json.data ?? []);
      const filtered = items
        .slice(0, 8)
        .map((i) => ({ id: String(i.id), label: buildLabel(i), sub: buildSub ? buildSub(i) : undefined }));
      setResults(filtered);
      setOpen(true);
    }, 200);
  }, [query, selectedId]);

  function pick(opt: Option) {
    setQuery(opt.label);
    setSelectedId(opt.id);
    setResults([]);
    setOpen(false);
    onSelect?.(opt.id, opt.label);
  }

  async function create() {
    setCreating(true);
    setOpen(false);
    const res = await fetch(createUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildCreatePayload(query)),
    });
    const item: Record<string, unknown> = await res.json();
    const opt: Option = { id: String(item.id), label: buildLabel(item) };
    pick(opt);
    setCreating(false);
  }

  function clear() {
    setQuery("");
    setSelectedId("");
    setResults([]);
    onSelect?.("", "");
  }

  return (
    <div ref={ref} className="relative">
      <input type="hidden" name={name} value={selectedId} />
      <div className="relative">
        <input
          type="text"
          value={query}
          placeholder={placeholder}
          onChange={(e) => { setQuery(e.target.value); setSelectedId(""); }}
          onFocus={() => { if (results.length > 0) setOpen(true); }}
          className="form-input pr-8"
          autoComplete="off"
        />
        {(selectedId || query) && (
          <button type="button" onClick={clear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs w-5 h-5 flex items-center justify-center rounded-full hover:bg-slate-100"
          >✕</button>
        )}
        {selectedId && (
          <div className="absolute right-7 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-emerald-500" />
        )}
      </div>

      {open && (query.trim()) && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          {results.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => pick(opt)}
              className="w-full flex items-start gap-2 px-3 py-2.5 hover:bg-blue-50 text-left transition-colors"
            >
              <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-xs text-slate-500 shrink-0 mt-0.5 font-semibold">
                {opt.label[0]?.toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">{opt.label}</p>
                {opt.sub && <p className="text-xs text-slate-400">{opt.sub}</p>}
              </div>
            </button>
          ))}

          {query.trim() && (
            <button
              type="button"
              onClick={create}
              disabled={creating}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-left border-t border-slate-100 hover:bg-blue-50 transition-colors"
            >
              <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-bold shrink-0">+</div>
              <p className="text-sm font-medium text-blue-600">{createLabel(query)}</p>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
