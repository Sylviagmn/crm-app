import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { getLang, getPathname } from "@/lib/i18n-server";
import { t } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import UserProfileWidget from "@/components/UserProfileWidget";
import NavLink from "@/components/NavLink";
import NotificationBell from "@/components/NotificationBell";

export const metadata: Metadata = {
  title: "Logora CRM",
  description: "CRM System für Logora",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const tr = t(lang);
  const pathname = await getPathname();
  const isLogin = pathname === "/login";

  const navLinks = [
    { href: "/",            label: tr.nav.dashboard },
    { href: "/contacts",    label: tr.nav.contacts },
    { href: "/companies",   label: tr.nav.companies },
    { href: "/deals",       label: tr.nav.deals },
    { href: "/activities",  label: tr.nav.activities },
    { href: "/markets",     label: tr.nav.markets },
  ];

  return (
    <html lang={lang} data-lang={lang}>
      <body className={isLogin ? "bg-slate-950 min-h-screen" : "bg-slate-50 min-h-screen"}>
        {!isLogin && (
          <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-slate-900 border-b border-slate-800 flex items-center px-6">
            <Link href="/" className="flex items-center gap-2.5 mr-8 shrink-0">
              <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.webp" alt="Logora" className="w-8 h-8 object-contain" />
              </div>
              <div>
                <span className="text-white font-bold text-sm tracking-tight">LOGORA</span>
                <span className="text-blue-400 font-semibold text-xs ml-1.5 tracking-widest">CRM</span>
              </div>
            </Link>
            <nav className="flex items-center gap-1 flex-1">
              {navLinks.map(({ href, label }) => (
                <NavLink key={href} href={href} label={label} />
              ))}
            </nav>
            <div className="flex items-center gap-3 shrink-0">
              <NotificationBell tr={tr} />
              <LanguageSwitcher currentLang={lang} />
              <div className="w-px h-5 bg-slate-700" />
              <UserProfileWidget tr={tr} />
            </div>
          </header>
        )}

        {isLogin ? (
          <>{children}</>
        ) : (
          <main className="pt-14 min-h-screen">
            <div className="max-w-screen-xl mx-auto px-6 py-6">
              {children}
            </div>
          </main>
        )}
      </body>
    </html>
  );
}
