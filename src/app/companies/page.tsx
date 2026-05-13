import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function CompaniesPage() {
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { contacts: true, deals: true } } },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Unternehmen</h1>
        <Link href="/companies/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">+ Neues Unternehmen</Link>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        {companies.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            Noch keine Unternehmen. <Link href="/companies/new" className="text-blue-600 underline">Erstes Unternehmen anlegen</Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Branche</th>
                <th className="px-5 py-3 font-medium">Website</th>
                <th className="px-5 py-3 font-medium">Kontakte</th>
                <th className="px-5 py-3 font-medium">Deals</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <Link href={`/companies/${company.id}`} className="text-blue-600 hover:underline font-medium">{company.name}</Link>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{company.industry ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{company.website ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{company._count.contacts}</td>
                  <td className="px-5 py-3 text-gray-600">{company._count.deals}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
