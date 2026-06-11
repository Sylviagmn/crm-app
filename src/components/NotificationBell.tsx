"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { type Translations } from "@/lib/i18n";

type Activity = {
  id: string; type: string; title: string; dueDate: string | null;
  contact: { id: string; firstName: string; lastName: string } | null;
};

const LS_KEY = "crm_seen_notification_ids";

export default function NotificationBell({ tr }: { tr: Translations }) {
  const [open, setOpen] = useState(false);
  const [overdue, setOverdue] = useState<Activity[]>([]);
  const [dueToday, setDueToday] = useState<Activity[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => { setOverdue(d.overdue ?? []); setDueToday(d.dueToday ?? []); setLoaded(true); });

    try {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) setSeenIds(new Set(JSON.parse(stored)));
    } catch {}
  }, []);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function persistSeen(ids: Set<string>) {
    try { localStorage.setItem(LS_KEY, JSON.stringify([...ids])); } catch {}
  }

  function markSeen(ids: string[]) {
    setSeenIds((prev) => {
      const next = new Set([...prev, ...ids]);
      persistSeen(next);
      return next;
    });
  }

  function toggleOpen() {
    if (!open) {
      const allIds = [...overdue, ...dueToday].map((a) => a.id);
      markSeen(allIds);
    }
    setOpen((v) => !v);
  }

  const all = [...overdue, ...dueToday];
  const unread = all.filter((a) => !seenIds.has(a.id)).length;
  const total = all.length;

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  }

  function NotifRow({ a, color }: { a: Activity; color: "red" | "amber" }) {
    const isSeen = seenIds.has(a.id);
    return (
      <Link
        href={`/activities/${a.id}`}
        onClick={() => { markSeen([a.id]); setOpen(false); }}
        className={`flex items-start gap-3 px-4 py-3 border-b border-slate-50 transition-colors ${
          color === "red" ? "hover:bg-red-50" : "hover:bg-amber-50"
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 transition-colors ${
          isSeen ? "bg-slate-200" : color === "red" ? "bg-red-500" : "bg-amber-500"
        }`} />
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium truncate transition-colors ${isSeen ? "text-slate-400" : "text-slate-800"}`}>
            {a.title}
          </p>
          {a.contact && (
            <p className="text-xs text-slate-400 truncate">{a.contact.firstName} {a.contact.lastName}</p>
          )}
        </div>
        {a.dueDate && (
          <span className={`text-[10px] font-semibold shrink-0 transition-colors ${
            isSeen ? "text-slate-300" : color === "red" ? "text-red-500" : "text-amber-600"
          }`}>
            {formatDate(a.dueDate)}
          </span>
        )}
      </Link>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggleOpen}
        className="relative flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 2a5 5 0 0 0-5 5v2.5L2 11h12l-1-1.5V7a5 5 0 0 0-5-5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
          <path d="M6.5 13a1.5 1.5 0 0 0 3 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
        </svg>
        {loaded && unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 bg-red-500 rounded-full flex items-center justify-center text-white text-[9px] font-bold px-1 leading-none">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-40 w-80 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Benachrichtigungen</h3>
              {total > 0 && (
                <span className="text-xs bg-red-50 text-red-600 font-semibold px-2 py-0.5 rounded-full border border-red-200">
                  {total} offen
                </span>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {total === 0 ? (
                <div className="px-4 py-8 text-center">
                  <div className="text-2xl mb-2">✓</div>
                  <p className="text-sm text-slate-400">Alles erledigt!</p>
                </div>
              ) : (
                <>
                  {overdue.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-red-50 border-b border-red-100">
                        <p className="text-[10px] font-bold text-red-600 uppercase tracking-wide">
                          Überfällig ({overdue.length})
                        </p>
                      </div>
                      {overdue.map((a) => <NotifRow key={a.id} a={a} color="red" />)}
                    </div>
                  )}
                  {dueToday.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-amber-50 border-b border-amber-100">
                        <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wide">
                          Heute fällig ({dueToday.length})
                        </p>
                      </div>
                      {dueToday.map((a) => <NotifRow key={a.id} a={a} color="amber" />)}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50">
              <Link
                href="/activities"
                onClick={() => setOpen(false)}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Alle Aktivitäten anzeigen →
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
