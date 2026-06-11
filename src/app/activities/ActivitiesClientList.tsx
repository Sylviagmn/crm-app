"use client";
import Link from "next/link";
import { useState, useMemo } from "react";
import TranslateButton from "@/components/TranslateButton";
import MeetingImportModal from "@/components/MeetingImportModal";
import type { Translations, Lang } from "@/lib/i18n";

type Activity = {
  id: string; type: string; title: string; notes: string | null; lang: string | null;
  dueDate: Date | null; status: string; createdAt: Date;
  contact: { id: string; firstName: string; lastName: string } | null;
  deal: { id: string; title: string } | null;
  user: { id: string; name: string; color: string; initials: string } | null;
};

const TYPE_STYLE: Record<string, string> = {
  CALL:    "bg-emerald-50 text-emerald-700",
  EMAIL:   "bg-blue-50 text-blue-700",
  MEETING: "bg-violet-50 text-violet-700",
  TASK:    "bg-amber-50 text-amber-700",
  NOTE:    "bg-slate-100 text-slate-600",
};
const TYPE_ICON: Record<string, string> = {
  CALL: "↗", EMAIL: "✉", MEETING: "◎", TASK: "✓", NOTE: "◻",
};

const STATUS_CYCLE: Record<string, string> = {
  OPEN: "IN_PROGRESS", IN_PROGRESS: "DONE", DONE: "OPEN",
};
const STATUS_STYLE: Record<string, string> = {
  OPEN:        "bg-amber-50 text-amber-700 border border-amber-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border border-blue-200",
  DONE:        "bg-emerald-50 text-emerald-700 border border-emerald-200",
};


export default function ActivitiesClientList({ activities, lang, tr }: {
  activities: Activity[]; lang: Lang; tr: Translations;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [statusState, setStatusState] = useState<Record<string, string>>(
    Object.fromEntries(activities.map((a) => [a.id, a.status]))
  );

  // Filters
  const [filterType, setFilterType] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  async function cycleStatus(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    const current = statusState[id] ?? "OPEN";
    const next = STATUS_CYCLE[current] ?? "OPEN";
    setStatusState((s) => ({ ...s, [id]: next }));
    await fetch(`/api/activities/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
  }

  async function setStatus(id: string, next: string) {
    setStatusState((s) => ({ ...s, [id]: next }));
    await fetch(`/api/activities/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
  }

  const filtered = useMemo(() => {
    return activities.filter((a) => {
      if (filterType && a.type !== filterType) return false;
      if (filterStatus && statusState[a.id] !== filterStatus) return false;
      if (dateFrom || dateTo) {
        const due = a.dueDate ? new Date(a.dueDate) : null;
        if (!due) return false;
        if (dateFrom && due < new Date(dateFrom)) return false;
        if (dateTo) { const end = new Date(dateTo); end.setDate(end.getDate() + 1); if (due >= end) return false; }
      }
      return true;
    });
  }, [activities, filterType, filterStatus, dateFrom, dateTo, statusState]);

  const statusLabel = tr.activities.statusLabel;

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Type filter */}
        <div className="relative inline-flex">
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors min-w-36">
            <option value="">{tr.activities.colType}: {tr.common.all}</option>
            {Object.entries(tr.activities.typeLabel).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>

        {/* Status filter */}
        <div className="relative inline-flex">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors min-w-40">
            <option value="">{tr.activities.colStatus}: {tr.common.all}</option>
            {Object.entries(statusLabel).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
        </div>

        {/* Date range picker */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-400 font-medium">{tr.common.dateFrom}</span>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors w-36" />
          <span className="text-xs text-slate-400 font-medium">{tr.common.dateTo}</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors w-36" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(""); setDateTo(""); }} className="text-xs text-slate-400 hover:text-red-500 transition-colors">✕</button>
          )}
        </div>

        {(filterType || filterStatus) && (
          <button
            onClick={() => { setFilterType(""); setFilterStatus(""); }}
            className="text-xs text-slate-400 hover:text-red-500 font-medium transition-colors"
          >
            ✕ Reset
          </button>
        )}

        <span className="text-xs text-slate-400">{filtered.length} / {activities.length}</span>
        <div className="ml-auto">
          <MeetingImportModal lang={lang} tr={tr} />
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th-cell w-28">{tr.activities.colStatus}</th>
              <th className="th-cell">{tr.activities.colType}</th>
              <th className="th-cell">{tr.activities.colTitle}</th>
              <th className="th-cell">{tr.activities.colContact}</th>
              <th className="th-cell">{tr.activities.colDeal}</th>
              <th className="th-cell">{tr.activities.colDue}</th>
              <th className="th-cell">{tr.activities.colCreatedBy}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((act) => {
              const isExpanded = expanded === act.id;
              const currentStatus = statusState[act.id] ?? "OPEN";
              const isDone = currentStatus === "DONE";
              const hasNotes = !!act.notes;
              const needsTranslation = hasNotes && act.lang && act.lang !== lang;

              return [
                <tr
                  key={act.id}
                  className={`tr-row cursor-pointer select-none ${isDone ? "opacity-60" : ""}`}
                  onClick={() => setStatus(act.id, STATUS_CYCLE[currentStatus] ?? "OPEN")}
                >
                  {/* Status button — click cycles through */}
                  <td className="td-cell" onClick={(e) => cycleStatus(act.id, e)}>
                    <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full cursor-pointer transition-all hover:opacity-80 ${STATUS_STYLE[currentStatus]}`}>
                      {currentStatus === "DONE" && <span className="mr-1">✓</span>}
                      {currentStatus === "IN_PROGRESS" && <span className="mr-1">◑</span>}
                      {currentStatus === "OPEN" && <span className="mr-1">○</span>}
                      {statusLabel[currentStatus as keyof typeof statusLabel]}
                    </span>
                  </td>
                  <td className="td-cell">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md ${TYPE_STYLE[act.type]}`}>
                      <span>{TYPE_ICON[act.type]}</span>
                      {tr.activities.typeLabel[act.type as keyof typeof tr.activities.typeLabel]}
                    </span>
                  </td>
                  <td className="td-cell">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/activities/${act.id}`}
                        className={`font-medium hover:text-blue-600 hover:underline ${isDone ? "line-through text-slate-400" : "text-slate-800"}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {act.title}
                      </Link>
                      {hasNotes && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setExpanded(isExpanded ? null : act.id); }}
                          className="text-xs text-slate-300 hover:text-slate-500"
                        >
                          {isExpanded ? "▲" : "▼"}
                        </button>
                      )}
                      {needsTranslation && (
                        <span className="text-xs bg-blue-50 text-blue-500 border border-blue-100 px-1.5 py-0.5 rounded-md font-medium">
                          🌐 {act.lang?.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="td-cell">
                    {act.contact ? (
                      <Link href={`/contacts/${act.contact.id}`} className="hover:text-blue-600 hover:underline" onClick={(e) => e.stopPropagation()}>
                        {act.contact.firstName} {act.contact.lastName}
                      </Link>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="td-cell">
                    {act.deal ? (
                      <Link href={`/deals/${act.deal.id}`} className="hover:text-blue-600 hover:underline" onClick={(e) => e.stopPropagation()}>
                        {act.deal.title}
                      </Link>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="td-cell text-slate-400">
                    {act.dueDate ? new Date(act.dueDate).toLocaleDateString(lang) : <span className="text-slate-200">—</span>}
                  </td>
                  <td className="td-cell">
                    {act.user ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[9px] font-bold" style={{ backgroundColor: act.user.color }}>
                          {act.user.initials}
                        </div>
                        <span className="text-slate-500 text-xs">{act.user.name}</span>
                      </div>
                    ) : <span className="text-slate-200">—</span>}
                  </td>
                </tr>,

                isExpanded && hasNotes && (
                  <tr key={`${act.id}-notes`} className="bg-slate-50">
                    <td />
                    <td colSpan={6} className="px-4 py-3">
                      <div className="bg-white rounded-lg border border-slate-200 p-4">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{tr.activities.fNotes}</p>
                        <TranslateButton text={act.notes!} sourceLang={act.lang ?? lang} />
                      </div>
                    </td>
                  </tr>
                ),
              ];
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="p-10 text-center text-slate-300 text-sm">{tr.activities.empty}</div>
        )}
      </div>
    </div>
  );
}
