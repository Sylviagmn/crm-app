import { prisma } from "@/lib/prisma";
import Link from "next/link";

const STAGES = ["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] as const;

const stageLabels: Record<string, string> = {
  LEAD: "Lead",
  QUALIFIED: "Qualifiziert",
  PROPOSAL: "Angebot",
  NEGOTIATION: "Verhandlung",
  CLOSED_WON: "Gewonnen",
  CLOSED_LOST: "Verloren",
};

const stageColors: Record<string, string> = {
  LEAD: "bg-gray-100 border-gray-200",
  QUALIFIED: "bg-blue-50 border-blue-200",
  PROPOSAL: "bg-yellow-50 border-yellow-200",
  NEGOTIATION: "bg-orange-50 border-orange-200",
  CLOSED_WON: "bg-green-50 border-green-200",
  CLOSED_LOST: "bg-red-50 border-red-200",
};

export default async function DealsPage() {
  const deals = await prisma.deal.findMany({
    orderBy: { createdAt: "desc" },
    include: { contact: true, company: true },
  });

  const dealsByStage = STAGES.map((stage) => ({
    stage,
    deals: deals.filter((d) => d.stage === stage),
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Deals Pipeline</h1>
        <Link href="/deals/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">+ Neuer Deal</Link>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {dealsByStage.map(({ stage, deals }) => (
          <div key={stage} className={`flex-shrink-0 w-64 rounded-xl border p-3 ${stageColors[stage]}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-700">{stageLabels[stage]}</span>
              <span className="text-xs text-gray-500 bg-white rounded-full px-2 py-0.5">{deals.length}</span>
            </div>
            <div className="flex flex-col gap-2">
              {deals.map((deal) => (
                <Link key={deal.id} href={`/deals/${deal.id}`} className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition-shadow block">
                  <p className="font-medium text-sm text-gray-900">{deal.title}</p>
                  {deal.value && <p className="text-green-600 text-sm font-semibold mt-1">{deal.value.toLocaleString("de-DE")} €</p>}
                  {deal.contact && <p className="text-gray-500 text-xs mt-1">{deal.contact.firstName} {deal.contact.lastName}</p>}
                  {deal.company && <p className="text-gray-400 text-xs">{deal.company.name}</p>}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
