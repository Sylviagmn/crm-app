import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "CRM App",
  description: "HubSpot-like CRM",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body className="bg-gray-50 min-h-screen">
        <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-8">
          <span className="font-bold text-xl text-blue-600">CRM</span>
          <Link href="/" className="text-gray-600 hover:text-blue-600 font-medium">Dashboard</Link>
          <Link href="/contacts" className="text-gray-600 hover:text-blue-600 font-medium">Kontakte</Link>
          <Link href="/companies" className="text-gray-600 hover:text-blue-600 font-medium">Unternehmen</Link>
          <Link href="/deals" className="text-gray-600 hover:text-blue-600 font-medium">Deals</Link>
          <Link href="/activities" className="text-gray-600 hover:text-blue-600 font-medium">Aktivitäten</Link>
        </nav>
        <main className="p-6">{children}</main>
      </body>
    </html>
  );
}
