"use client";
import { useState, useEffect } from "react";
import { LANGS, type Translations } from "@/lib/i18n";

type Membership = { orgId: string; name: string; role: string };
type User = { id: string; name: string; email?: string | null; language: string; color: string; initials: string; hasPassword: boolean; hasGoogle?: boolean; picture?: string | null; org?: { id: string; role: string } | null; memberships?: Membership[] };

export default function UserProfileWidget({ tr }: { tr: Translations }) {
  const [open, setOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [form, setForm] = useState({ name: "", email: "", language: "de", password: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pwError, setPwError] = useState("");

  // Identity now comes from the authenticated session (httpOnly cookie), exposed
  // via /api/users/me — never from a client-readable cookie.
  useEffect(() => {
    fetch("/api/users/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((u: User | null) => {
        setCurrentUser(u);
        if (u) setForm({ name: u.name, email: u.email ?? "", language: u.language, password: "", confirmPassword: "" });
      })
      .catch(() => {});
  }, []);

  async function switchOrg(orgId: string) {
    if (orgId === currentUser?.org?.id) return;
    const res = await fetch("/api/orgs/switch", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orgId }),
    });
    if (res.ok) window.location.reload();
  }

  async function handleSave() {
    setPwError("");
    if (form.password && form.password !== form.confirmPassword) {
      setPwError(tr.profile.pwMismatch ?? "Passwörter stimmen nicht überein");
      return;
    }
    if (form.password && form.password.length < 8) {
      setPwError("Min. 8 Zeichen");
      return;
    }
    if (!currentUser) return;
    setSaving(true);
    const body: Record<string, string> = { name: form.name, email: form.email, language: form.language };
    if (form.password) body.password = form.password;
    const res = await fetch(`/api/users/${currentUser.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setPwError(data.error ?? "Error");
      setSaving(false);
      return;
    }
    const updated: User = await res.json();
    setCurrentUser(updated);
    document.cookie = `lang=${updated.language}; path=/; max-age=31536000; SameSite=Lax`;
    const langChanged = form.language !== updated.language;
    setForm({ name: updated.name, email: updated.email ?? "", language: updated.language, password: "", confirmPassword: "" });
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); if (langChanged) window.location.reload(); }, 1200);
  }

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 hover:opacity-90 transition-opacity"
      >
        {currentUser?.picture ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={currentUser.picture} alt={currentUser.name} className="w-8 h-8 rounded-full object-cover shrink-0 ring-2 ring-slate-700" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ backgroundColor: currentUser?.color ?? "#475569" }}>
            {currentUser?.initials ?? "?"}
          </div>
        )}
        <span className="text-sm font-medium text-slate-300 hidden sm:block max-w-[140px] truncate">
          {currentUser?.name ?? tr.profile.noProfile}
        </span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-slate-500 shrink-0">
          <path d="M2 3.5 5 6.5 8 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
      </button>

      {/* Modal overlay */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-end">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />

          {/* Panel */}
          <div className="relative z-10 w-96 h-screen bg-white shadow-2xl flex flex-col overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
              <h2 className="text-sm font-semibold text-slate-900">{tr.profile.myProfile}</h2>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </button>
            </div>

            {currentUser ? (
              <div className="flex flex-col flex-1 px-6 py-5 gap-5">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  {currentUser.picture ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={currentUser.picture} alt={currentUser.name} className="w-14 h-14 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0" style={{ backgroundColor: currentUser.color }}>
                      {currentUser.initials}
                    </div>
                  )}
                  <div>
                    <p className="text-base font-semibold text-slate-900">{currentUser.name}</p>
                    {currentUser.email && <p className="text-sm text-slate-400">{currentUser.email}</p>}
                  </div>
                </div>

                <div className="h-px bg-slate-100" />

                {/* Edit form */}
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.common.edit}</p>
                  <div>
                    <label className="form-label">{tr.profile.fName}</label>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="form-input" />
                  </div>
                  <div>
                    <label className="form-label">{tr.profile.fEmail}</label>
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-input" placeholder="optional" />
                  </div>
                  <div>
                    <label className="form-label">{tr.profile.fLanguage}</label>
                    <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="form-input">
                      {LANGS.map((l) => <option key={l.code} value={l.code}>{l.flag} {l.label}</option>)}
                    </select>
                  </div>
                </div>

                <div className="h-px bg-slate-100" />

                {/* Password section */}
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                    {currentUser.hasPassword ? (tr.profile.changePassword ?? "Passwort ändern") : (tr.profile.setPassword ?? "Passwort setzen")}
                  </p>
                  <div>
                    <label className="form-label">{tr.profile.fPasswordNew ?? "Neues Passwort"}</label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => { setForm({ ...form, password: e.target.value }); setPwError(""); }}
                      className="form-input"
                      placeholder="min. 8 Zeichen"
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label className="form-label">{tr.profile.fPasswordConfirm ?? "Passwort bestätigen"}</label>
                    <input
                      type="password"
                      value={form.confirmPassword}
                      onChange={(e) => { setForm({ ...form, confirmPassword: e.target.value }); setPwError(""); }}
                      className="form-input"
                      autoComplete="new-password"
                    />
                  </div>
                  {pwError && <p className="text-xs text-red-500">{pwError}</p>}
                </div>

                {/* Save */}
                <button
                  onClick={handleSave}
                  disabled={saving || !form.name.trim()}
                  className="btn-primary justify-center"
                >
                  {saved ? "✓ " + tr.common.save : saving ? tr.common.saving : tr.common.save}
                </button>

                {/* Organization + switcher */}
                {currentUser.memberships && currentUser.memberships.length > 0 && (
                  <>
                    <div className="h-px bg-slate-100" />
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Organization</p>
                      {currentUser.memberships.map((m) => {
                        const active = m.orgId === currentUser.org?.id;
                        return (
                          <button
                            key={m.orgId}
                            onClick={() => switchOrg(m.orgId)}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors ${active ? "border-blue-200 bg-blue-50" : "border-slate-200 hover:border-slate-300"}`}
                          >
                            <span className="text-sm font-medium text-slate-800 truncate">{m.name}</span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] uppercase tracking-wide text-slate-400">{m.role}</span>
                              {active && (
                                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-blue-500">
                                  <path d="M3 8l4 4 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="mt-auto pt-4 border-t border-slate-100">
                  <button
                    onClick={async () => {
                      await fetch("/api/auth/logout", { method: "POST" });
                      window.location.href = "/login";
                    }}
                    className="w-full text-sm text-red-400 hover:text-red-600 py-2 hover:bg-red-50 rounded-lg transition-colors font-medium"
                  >
                    {tr.profile.logout ?? "Abmelden"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center flex-1 gap-4 p-6">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-2xl text-slate-300">?</div>
                <p className="text-sm text-slate-400 text-center">{tr.profile.noProfile}</p>
                <a href="/login" className="btn-primary">{tr.profile.selectProfile}</a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
