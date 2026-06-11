"use client";
import { useState, useEffect } from "react";
import { LANGS, type Translations } from "@/lib/i18n";

type User = { id: string; name: string; email?: string | null; language: string; color: string; initials: string; hasPassword: boolean; hasGoogle?: boolean; picture?: string | null };

export default function UserProfileWidget({ tr }: { tr: Translations }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"profile" | "switch">("profile");
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [form, setForm] = useState({ name: "", email: "", language: "de", password: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pwError, setPwError] = useState("");
  const [creating, setCreating] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ name: "", email: "", language: "de" });

  useEffect(() => {
    const userId = document.cookie.match(/userId=([^;]+)/)?.[1];
    fetch("/api/users").then((r) => r.json()).then((us: User[]) => {
      setUsers(us);
      const found = userId ? us.find((u) => u.id === userId) ?? null : null;
      setCurrentUser(found);
      if (found) setForm({ name: found.name, email: found.email ?? "", language: found.language, password: "", confirmPassword: "" });
    });
  }, []);

  function selectUser(user: User) {
    document.cookie = `userId=${user.id}; path=/; max-age=31536000; SameSite=Lax`;
    document.cookie = `lang=${user.language}; path=/; max-age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  async function handleSave() {
    setPwError("");
    if (form.password && form.password !== form.confirmPassword) {
      setPwError(tr.profile.pwMismatch ?? "Passwörter stimmen nicht überein");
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
    const updated: User = await res.json();
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => u.id === updated.id ? updated : u));
    document.cookie = `lang=${updated.language}; path=/; max-age=31536000; SameSite=Lax`;
    setForm({ ...form, password: "", confirmPassword: "" });
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); if (form.language !== updated.language) window.location.reload(); }, 1200);
  }

  async function handleCreate() {
    if (!newUserForm.name.trim()) return;
    setSaving(true);
    const res = await fetch("/api/users", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUserForm),
    });
    const user: User = await res.json();
    selectUser(user);
  }

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={() => { setOpen(true); setView("profile"); }}
        className="flex items-center gap-2 hover:opacity-90 transition-opacity"
      >
        {currentUser?.picture ? (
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
              <div className="flex items-center gap-2">
                {view === "switch" && (
                  <button onClick={() => setView("profile")} className="text-slate-400 hover:text-slate-700 mr-1">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 4L6 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                  </button>
                )}
                <h2 className="text-sm font-semibold text-slate-900">
                  {view === "switch" ? tr.profile.switchProfile : tr.profile.myProfile}
                </h2>
              </div>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </button>
            </div>

            {view === "profile" && currentUser && (
              <div className="flex flex-col flex-1 px-6 py-5 gap-5">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  {currentUser.picture ? (
                    <img src={currentUser.picture} alt={currentUser.name} className="w-14 h-14 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0" style={{ backgroundColor: currentUser.color }}>
                      {currentUser.initials}
                    </div>
                  )}
                  <div>
                    <p className="text-base font-semibold text-slate-900">{currentUser.name}</p>
                    {currentUser.email && <p className="text-sm text-slate-400">{currentUser.email}</p>}
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs text-slate-400">{LANGS.find(l => l.code === currentUser.language)?.label ?? currentUser.language}</p>
                      {currentUser.hasGoogle && (
                        <span className="flex items-center gap-1 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full">
                          <svg width="10" height="10" viewBox="0 0 18 18" fill="none"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.616Z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/><path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332Z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/></svg>
                          Google
                        </span>
                      )}
                    </div>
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
                      placeholder="min. 4 Zeichen"
                    />
                  </div>
                  <div>
                    <label className="form-label">{tr.profile.fPasswordConfirm ?? "Passwort bestätigen"}</label>
                    <input
                      type="password"
                      value={form.confirmPassword}
                      onChange={(e) => { setForm({ ...form, confirmPassword: e.target.value }); setPwError(""); }}
                      className="form-input"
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

                <div className="mt-auto pt-4 border-t border-slate-100 flex flex-col gap-2">
                  <button
                    onClick={() => { setCreating(false); setView("switch"); }}
                    className="w-full text-sm text-slate-500 hover:text-blue-600 py-2 hover:bg-blue-50 rounded-lg transition-colors font-medium"
                  >
                    {tr.profile.switchProfile}
                  </button>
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
            )}

            {view === "profile" && !currentUser && (
              <div className="flex flex-col items-center justify-center flex-1 gap-4 p-6">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-2xl text-slate-300">?</div>
                <p className="text-sm text-slate-400 text-center">{tr.profile.noProfile}</p>
                <button onClick={() => setView("switch")} className="btn-primary">
                  {tr.profile.selectProfile}
                </button>
              </div>
            )}

            {view === "switch" && (
              <div className="flex flex-col flex-1">
                <div className="flex-1 overflow-y-auto">
                  {users.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-10">{tr.profile.noProfile}</p>
                  ) : (
                    <div className="divide-y divide-slate-50">
                      {users.map((u) => (
                        <button
                          key={u.id}
                          onClick={() => selectUser(u)}
                          className={`w-full flex items-center gap-3 px-6 py-4 hover:bg-blue-50 transition-colors text-left ${u.id === currentUser?.id ? "bg-blue-50" : ""}`}
                        >
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ backgroundColor: u.color }}>
                            {u.initials}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{u.name}</p>
                            {u.email && <p className="text-xs text-slate-400 truncate">{u.email}</p>}
                          </div>
                          {u.id === currentUser?.id && (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-blue-500 shrink-0">
                              <path d="M3 8l4 4 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 p-4 shrink-0">
                  {!creating ? (
                    <button
                      onClick={() => { setCreating(true); setNewUserForm({ name: "", email: "", language: "de" }); }}
                      className="w-full btn-outline justify-center"
                    >
                      {tr.profile.newProfile}
                    </button>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{tr.profile.createProfile}</p>
                      <input
                        placeholder={tr.profile.fName}
                        value={newUserForm.name}
                        onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                        className="form-input"
                        autoFocus
                      />
                      <input
                        placeholder={tr.profile.fEmail}
                        value={newUserForm.email}
                        onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                        className="form-input"
                      />
                      <select
                        value={newUserForm.language}
                        onChange={(e) => setNewUserForm({ ...newUserForm, language: e.target.value })}
                        className="form-input"
                      >
                        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.flag} {l.label}</option>)}
                      </select>
                      <div className="flex gap-2">
                        <button onClick={() => setCreating(false)} className="btn-outline flex-1 justify-center">{tr.common.cancel}</button>
                        <button onClick={handleCreate} disabled={saving || !newUserForm.name.trim()} className="btn-primary flex-1 justify-center">
                          {saving ? tr.common.saving : tr.common.save}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
