"use client";
import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import FlagIcon from "@/components/FlagIcon";
import type { Translations } from "@/lib/i18n";

type User = { id: string; name: string; color: string; initials: string };
type Contact = { id: string; firstName: string; lastName: string };
type Company = { id: string; name: string; country: string | null };
type Deal = {
  id: string; title: string; value: number | null; stage: string;
  closeDate: Date | null; createdAt: Date;
  contact: Contact | null; company: Company | null; user: User | null;
};

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as const;
const STAGE_STYLE: Record<string, { header: string; card: string; dragOver: string }> = {
  LEAD:        { header: "border-t-slate-400",   card: "hover:border-slate-300",   dragOver: "bg-slate-50 border-slate-300" },
  QUALIFIED:   { header: "border-t-blue-500",    card: "hover:border-blue-200",    dragOver: "bg-blue-50 border-blue-300" },
  PROPOSAL:    { header: "border-t-amber-500",   card: "hover:border-amber-200",   dragOver: "bg-amber-50 border-amber-300" },
  NEGOTIATION: { header: "border-t-orange-500",  card: "hover:border-orange-200",  dragOver: "bg-orange-50 border-orange-300" },
  CLOSED_WON:  { header: "border-t-emerald-500", card: "hover:border-emerald-200", dragOver: "bg-emerald-50 border-emerald-300" },
  CLOSED_LOST: { header: "border-t-red-400",     card: "hover:border-red-200",     dragOver: "bg-red-50 border-red-300" },
};

export default function DealsClient({ deals: initialDeals, tr }: { deals: Deal[]; tr: Translations }) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [filterField, setFilterField] = useState<string>("createdAt");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!dateFrom && !dateTo) return deals;
    return deals.filter((d) => {
      const dateVal = filterField === "closeDate" ? d.closeDate : d.createdAt;
      if (!dateVal) return false;
      const date = new Date(dateVal);
      if (dateFrom && date < new Date(dateFrom)) return false;
      if (dateTo) { const end = new Date(dateTo); end.setDate(end.getDate() + 1); if (date >= end) return false; }
      return true;
    });
  }, [deals, dateFrom, dateTo, filterField]);

  const dealsByStage = STAGES.map((stage) => ({
    stage,
    deals: filtered.filter((d) => d.stage === stage),
    total: filtered.filter((d) => d.stage === stage).reduce((s, d) => s + (d.value ?? 0), 0),
  }));

  const moveToStage = useCallback(async (dealId: string, newStage: string) => {
    // Optimistic update
    setDeals((prev) => prev.map((d) => d.id === dealId ? { ...d, stage: newStage } : d));
    await fetch(`/api/deals/${dealId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: newStage }),
    });
  }, []);

  function onDragStart(e: React.DragEvent, dealId: string) {
    setDraggingId(dealId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("dealId", dealId);
  }

  function onDragEnd() {
    setDraggingId(null);
    setDragOverStage(null);
  }

  function onDragOver(e: React.DragEvent, stage: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverStage(stage);
  }

  function onDragLeave() {
    setDragOverStage(null);
  }

  function onDrop(e: React.DragEvent, targetStage: string) {
    e.preventDefault();
    const dealId = e.dataTransfer.getData("dealId");
    const deal = deals.find((d) => d.id === dealId);
    if (dealId && deal && deal.stage !== targetStage) {
      moveToStage(dealId, targetStage);
    }
    setDraggingId(null);
    setDragOverStage(null);
  }

  return (
    <div>
      {/* Filter bar */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="relative inline-flex">
          <select value={filterField} onChange={(e) => setFilterField(e.target.value)}
            className="appearance-none bg-white border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm text-slate-700 shadow-sm hover:border-slate-300 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 focus:outline-none cursor-pointer transition-colors">
            <option value="createdAt">{tr.common.createdAt}</option>
            <option value="closeDate">{tr.deals.fCloseDate}</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        </div>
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
        <span className="text-xs text-slate-400 ml-auto">{filtered.length} / {deals.length} Deals</span>
      </div>

      {/* Kanban board */}
      <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1">
        {dealsByStage.map(({ stage, deals: stageDeals, total }) => {
          const style = STAGE_STYLE[stage];
          const isOver = dragOverStage === stage;
          return (
            <div
              key={stage}
              className="flex-shrink-0 w-60 flex flex-col"
              onDragOver={(e) => onDragOver(e, stage)}
              onDragLeave={onDragLeave}
              onDrop={(e) => onDrop(e, stage)}
            >
              {/* Column header */}
              <div className={`card border-t-2 ${style.header} px-3 py-2.5 mb-2 transition-colors ${isOver ? "bg-slate-50" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr.deals.stageLabel[stage as keyof typeof tr.deals.stageLabel]}
                  </span>
                  <span className="text-xs font-semibold bg-slate-100 text-slate-500 rounded-full px-1.5 py-0.5">{stageDeals.length}</span>
                </div>
                {total > 0 && <p className="text-xs text-slate-400 mt-0.5">{total.toLocaleString("de-DE")} €</p>}
              </div>

              {/* Drop zone */}
              <div
                className={`flex flex-col gap-2 flex-1 rounded-xl p-1.5 min-h-16 transition-all border-2 ${
                  isOver
                    ? `${style.dragOver} border-dashed`
                    : "border-transparent"
                }`}
              >
                {stageDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, deal.id)}
                    onDragEnd={onDragEnd}
                    className={`transition-all ${draggingId === deal.id ? "opacity-40 scale-95" : ""}`}
                  >
                    <Link
                      href={`/deals/${deal.id}`}
                      draggable={false}
                      className={`card p-3 block border-slate-100 ${style.card} transition-all hover:shadow-sm cursor-grab active:cursor-grabbing`}
                      onClick={(e) => { if (draggingId) e.preventDefault(); }}
                    >
                      <p className="text-sm font-semibold text-slate-800 leading-snug">{deal.title}</p>
                      {deal.value != null && (
                        <p className="text-sm font-bold text-slate-900 mt-1.5">{deal.value.toLocaleString("de-DE")} €</p>
                      )}
                      <div className="mt-2 space-y-1">
                        {deal.contact && (
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <span className="text-slate-300">▸</span>
                            {deal.contact.firstName} {deal.contact.lastName}
                          </p>
                        )}
                        {deal.company && (
                          <p className="text-xs text-slate-400 flex items-center gap-1">
                            {deal.company.country && <FlagIcon code={deal.company.country} />}
                            {deal.company.name}
                          </p>
                        )}
                      </div>
                      {deal.user && (
                        <div className="mt-2 flex items-center gap-1.5">
                          <div className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold" style={{ backgroundColor: deal.user.color }}>
                            {deal.user.initials}
                          </div>
                          <span className="text-xs text-slate-400">{deal.user.name}</span>
                        </div>
                      )}
                    </Link>
                  </div>
                ))}

                <Link
                  href="/deals/new"
                  className="block text-center text-xs text-slate-300 hover:text-blue-500 py-2 rounded-lg hover:bg-blue-50 transition-colors border border-dashed border-slate-200 hover:border-blue-200"
                >
                  + Deal
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
