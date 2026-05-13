import { prisma } from "@/lib/prisma";
import Link from "next/link";

const typeLabels: Record<string, string> = {
  CALL: "Anruf",
  EMAIL: "E-Mail",
  MEETING: "Meeting",
  TASK: "Aufgabe",
  NOTE: "Notiz",
};

const typeColors: Record<string, string> = {
  CALL: "bg-green-100 text-green-700",
  EMAIL: "bg-blue-100 text-blue-700",
  MEETING: "bg-purple-100 text-purple-700",
  TASK: "bg-orange-100 text-orange-700",
  NOTE: "bg-gray-100 text-gray-700",
};

export default async function ActivitiesPage() {
  const activities = await prisma.activity.findMany({
    orderBy: { createdAt: "desc" },
    include: { contact: true, deal: true },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Aktivitäten</h1>
        <Link href="/activities/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">+ Neue Aktivität</Link>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        {activities.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            Noch keine Aktivitäten. <Link href="/activities/new" className="text-blue-600 underline">Erste Aktivität anlegen</Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">Typ</th>
                <th className="px-5 py-3 font-medium">Titel</th>
                <th className="px-5 py-3 font-medium">Kontakt</th>
                <th className="px-5 py-3 font-medium">Deal</th>
                <th className="px-5 py-3 font-medium">Fällig</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity) => (
                <tr key={activity.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[activity.type]}`}>{typeLabels[activity.type]}</span>
                  </td>
                  <td className="px-5 py-3 font-medium text-gray-900">{activity.title}</td>
                  <td className="px-5 py-3 text-gray-600">{activity.contact ? `${activity.contact.firstName} ${activity.contact.lastName}` : "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{activity.deal?.title ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{activity.dueDate ? new Date(activity.dueDate).toLocaleDateString("de-DE") : "—"}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${activity.done ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                      {activity.done ? "Erledigt" : "Offen"}
                    </span>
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
