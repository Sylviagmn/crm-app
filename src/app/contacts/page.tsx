import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    orderBy: { createdAt: "desc" },
    include: { company: true },
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Kontakte</h1>
        <Link href="/contacts/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">+ Neuer Kontakt</Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {contacts.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            Noch keine Kontakte. <Link href="/contacts/new" className="text-blue-600 underline">Ersten Kontakt anlegen</Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">E-Mail</th>
                <th className="px-5 py-3 font-medium">Telefon</th>
                <th className="px-5 py-3 font-medium">Unternehmen</th>
                <th className="px-5 py-3 font-medium">Position</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <Link href={`/contacts/${contact.id}`} className="text-blue-600 hover:underline font-medium">
                      {contact.firstName} {contact.lastName}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{contact.email ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{contact.phone ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{contact.company?.name ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{contact.jobTitle ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
