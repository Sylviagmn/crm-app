import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function Dashboard() {
  const [contacts, companies, deals, activities] = await Promise.all([
    prisma.contact.count(),
    prisma.company.count(),
    prisma.deal.count(),
    prisma.activity.count({ where: { done: false } }),
  ]);

  const recentDeals = await prisma.deal.findMany({
    take: 5,
    orderBy: { createdAt: "desc" },
    include: { contact: true, company: true },
  });

  const stageLabels: Record<string, string> = {
    LEAD: "Lead",
    QUALIFIED: "Qualifiziert",
    PROPOSAL: "Angebot",
    NEGOTIATION: "Verhandlung",
    CLOSED_WON: "Gewonnen",
    CLOSED_LOST: "Verloren",
  };

  const stageColors: Record<string, string> = {
    LEAD: "bg-gray-100 text-gray-700",
    QUALIFIED: "bg-blue-100 text-blue-700",
    PROPOSAL: "bg-yellow-100 text-yellow-700",
    NEGOTIATION: "bg-orange-100 text-orange-700",
    CLOSED_WON: "bg-green-100 text-green-700",
    CLOSED_LOST: "bg-red-100 text-red-700",
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "Kontakte", value: contacts, href: "/contacts", color: "text-blue-600" },
          { label: "Unternehmen", value: companies, href: "/companies", color: "text-purple-600" },
          { label: "Deals", value: deals, href: "/deals", color: "text-green-600" },
          { label: "Offene Aufgaben", value: activities, href: "/activities", color: "text-orange-600" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Neueste Deals</h2>
          <Link href="/deals/new" className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">+ Neuer Deal</Link>
        </div>
        {recentDeals.length === 0 ? (
          <p className="text-gray-400 text-sm py-4">Noch keine Deals. <Link href="/deals/new" className="text-blue-600 underline">Ersten Deal anlegen</Link></p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-2 font-medium">Titel</th>
                <th className="pb-2 font-medium">Kontakt</th>
                <th className="pb-2 font-medium">Wert</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentDeals.map((deal) => (
                <tr key={deal.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2">
                    <Link href={`/deals/${deal.id}`} className="text-blue-600 hover:underline">{deal.title}</Link>
                  </td>
                  <td className="py-2 text-gray-600">{deal.contact ? `${deal.contact.firstName} ${deal.contact.lastName}` : "—"}</td>
                  <td className="py-2 text-gray-600">{deal.value ? `${deal.value.toLocaleString("de-DE")} €` : "—"}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${stageColors[deal.stage]}`}>{stageLabels[deal.stage]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
