import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../hooks/useAuth";
import { Spinner } from "./Spinner";
import apiClient from "../../services/apiClient";
import { authService } from "../../services/authService";

interface SettingsDialogProps { onClose: () => void; }
type Section = "appearance" | "account" | "about";
type PwView = "menu" | "form" | "success";

interface AssistantProfile {
  email: string; firstName: string; lastName: string;
  lastLoginAt: string | null; createdAt: string;
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const Ic = {
  brush: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1 1 2.65 2.02 5 2.02 3.14 0 5-1.86 5-5.02 0-1.66-1.35-3.04-3-3.04z"/></svg>,
  user:  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  info:  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  x:     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  lock:  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  mail:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  clock: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  ban:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
  gear:  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  sun:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  moon:  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  check: <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  checkBig: <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  warn:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  errCirc: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  back:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>,
  chev:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function hoverBtn(el: HTMLElement, bg: string, c?: string) { el.style.background = bg; if (c) el.style.color = c; }
function leaveBtn(el: HTMLElement, c?: string)             { el.style.background = "transparent"; if (c) el.style.color = c; }

// ─── Section label ────────────────────────────────────────────────────────────
function SLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[10.5px] font-semibold uppercase tracking-widest px-1 mb-1.5 mt-5 first:mt-0" style={{ color: "var(--s-muted)" }}>{children}</p>;
}
function SDivider() {
  return <div className="my-2" style={{ height: 1, background: "var(--s-border)" }} />;
}

// ─── Setting action row ───────────────────────────────────────────────────────
function SRow({ icon, label, desc, onClick, danger = false, right, disabled = false }: {
  icon: React.ReactNode; label: string; desc: string;
  onClick?: () => void; danger?: boolean; right?: React.ReactNode; disabled?: boolean;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick} disabled={disabled}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
      style={{ color: danger ? "var(--s-danger)" : "var(--s-text)", transition: "background 0.1s" }}
      onMouseEnter={e => { if (!disabled) hoverBtn(e.currentTarget, danger ? "var(--s-danger-hover)" : "var(--s-hover)"); }}
      onMouseLeave={e => { leaveBtn(e.currentTarget); }}
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: danger ? "var(--s-danger-icon-bg)" : "var(--s-icon-bg)", color: danger ? "var(--s-danger)" : "var(--s-accent)" }}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium" style={{ color: danger ? "var(--s-danger)" : "var(--s-text)" }}>{label}</div>
        <div className="text-xs mt-0.5 leading-snug" style={{ color: "var(--s-muted)" }}>{desc}</div>
      </div>
      {right ?? <span style={{ color: "var(--s-muted)", opacity: 0.5 }}>{Ic.chev}</span>}
    </button>
  );
}

// ─── Inline input ─────────────────────────────────────────────────────────────
function SInput({ label, type = "text", value, onChange, placeholder, disabled, onFocusStyle }: {
  label: string; type?: string; value: string;
  onChange: (v: string) => void; placeholder?: string; disabled?: boolean;
  onFocusStyle?: { border: string; shadow: string };
}) {
  const dfBorder = "var(--s-border)";
  const focBorder = onFocusStyle?.border ?? "var(--s-accent)";
  const focShadow = onFocusStyle?.shadow ?? "0 0 0 3px rgba(59,130,246,0.18)";
  return (
    <div>
      <label className="block text-xs font-medium mb-1" style={{ color: "var(--s-text-soft)" }}>{label}</label>
      <input
        type={type} value={value} disabled={disabled} placeholder={placeholder}
        onChange={e => onChange(e.target.value)}
        className="block w-full px-3 py-2 rounded-lg text-sm"
        style={{ background: "var(--s-input)", border: `1px solid ${dfBorder}`, color: "var(--s-text)", outline: "none", transition: "border-color .15s, box-shadow .15s" }}
        onFocus={e  => { e.currentTarget.style.borderColor = focBorder; e.currentTarget.style.boxShadow = focShadow; }}
        onBlur={e   => { e.currentTarget.style.borderColor = dfBorder;  e.currentTarget.style.boxShadow = "none"; }}
      />
    </div>
  );
}

// ─── Error banner ─────────────────────────────────────────────────────────────
function ErrBanner({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
      style={{ background: "var(--s-danger-panel)", color: "var(--s-danger)", border: "1px solid var(--s-danger-border)" }}>
      {Ic.errCirc} {msg}
    </div>
  );
}

// ─── APPEARANCE ───────────────────────────────────────────────────────────────
function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  const themes = [
    { id: "light" as const, label: "Svetla", desc: "Podrazumevano", icon: Ic.sun,
      preview: (
        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb" }} className="rounded-lg p-2 h-[62px] flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1.5 items-center"><div style={{ background: "#175e8d" }} className="w-3 h-3 rounded-sm shrink-0"/><div style={{ background: "#e5e7eb" }} className="h-1.5 w-10 rounded"/></div>
          <div style={{ background: "#e5e7eb" }} className="h-1.5 w-14 rounded"/>
          <div style={{ background: "#f3f4f6", border: "1px solid #e5e7eb" }} className="h-4 rounded mt-auto w-full"/>
        </div>
      ),
    },
    { id: "dark" as const, label: "Tamna", desc: "Noćni mod", icon: Ic.moon,
      preview: (
        <div style={{ background: "#111827", border: "1px solid #374151" }} className="rounded-lg p-2 h-[62px] flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1.5 items-center"><div style={{ background: "#3b82f6" }} className="w-3 h-3 rounded-sm shrink-0"/><div style={{ background: "#374151" }} className="h-1.5 w-10 rounded"/></div>
          <div style={{ background: "#374151" }} className="h-1.5 w-14 rounded"/>
          <div style={{ background: "#1f2937", border: "1px solid #374151" }} className="h-4 rounded mt-auto w-full"/>
        </div>
      ),
    },
  ];
  return (
    <div>
      <SLabel>Tema aplikacije</SLabel>
      <div className="grid grid-cols-2 gap-2">
        {themes.map(t => {
          const active = theme === t.id;
          return (
            <button key={t.id} onClick={() => setTheme(t.id)}
              className="relative rounded-xl p-3 text-left active:scale-[0.98]"
              style={{ border: `2px solid ${active ? "var(--s-accent)" : "var(--s-border)"}`, background: active ? "var(--s-active-tile)" : "var(--s-tile)", transition: "border-color .15s, background .15s" }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = "var(--s-text-soft)"; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = "var(--s-border)"; }}>
              <div className="mb-2.5">{t.preview}</div>
              <div className="flex items-center justify-between gap-1">
                <div>
                  <div className="text-xs font-semibold" style={{ color: active ? "var(--s-accent)" : "var(--s-text)" }}>{t.label}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: "var(--s-muted)" }}>{t.desc}</div>
                </div>
                <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: "var(--s-accent)", opacity: active ? 1 : 0, transform: active ? "scale(1)" : "scale(0.5)", transition: "opacity .15s, transform .15s" }}>
                  {Ic.check}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <SDivider />
      <SLabel>Aktivna tema</SLabel>
      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
        style={{ background: "var(--s-surface)", border: "1px solid var(--s-border)" }}>
        <span style={{ color: "var(--s-accent)" }}>{theme === "light" ? Ic.sun : Ic.moon}</span>
        <span className="text-sm font-medium" style={{ color: "var(--s-text)" }}>{theme === "light" ? "Svetla tema je aktivna" : "Tamna tema je aktivna"}</span>
        <div className="ml-auto w-2 h-2 rounded-full animate-pulse" style={{ background: "#22c55e" }}/>
      </div>
    </div>
  );
}

// ─── ACCOUNT ──────────────────────────────────────────────────────────────────
function AccountSection() {
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";

  // Profile state
  const [profile, setProfile]     = useState<AssistantProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(isAssistant);

  // Password view: "menu" | "form" | "success"
  const [pwView, setPwView]             = useState<PwView>("menu");
  const [pwCurrent, setPwCurrent]       = useState("");
  const [pwNew, setPwNew]               = useState("");
  const [pwConfirm, setPwConfirm]       = useState("");
  const [pwLoading, setPwLoading]       = useState(false);
  const [pwError, setPwError]           = useState<string | null>(null);

  // Deactivate (assistant only)
  const [showDeact, setShowDeact]       = useState(false);
  const [deactPw, setDeactPw]           = useState("");
  const [deactErr, setDeactErr]         = useState<string | null>(null);
  const [deactLoading, setDeactLoading] = useState(false);
  const deactRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isAssistant) return;
    apiClient.get<AssistantProfile>("/auth/assistant-profile")
      .then(r => setProfile(r.data)).catch(() => {}).finally(() => setProfileLoading(false));
  }, [isAssistant]);

  useEffect(() => {
    if (showDeact) setTimeout(() => deactRef.current?.focus(), 60);
  }, [showDeact]);

  const resetPwForm = () => { setPwCurrent(""); setPwNew(""); setPwConfirm(""); setPwError(null); };

  const handlePasswordSave = async () => {
    setPwError(null);
    if (pwNew.length < 6)       { setPwError("Nova lozinka mora imati najmanje 6 karaktera"); return; }
    if (pwNew !== pwConfirm)    { setPwError("Lozinke se ne poklapaju"); return; }
    setPwLoading(true);
    try {
      if (isAssistant) await authService.changePasswordAssistant(pwCurrent, pwNew);
      else             await authService.changePassword(pwCurrent, pwNew);
      setPwView("success");
      setTimeout(() => { setPwView("menu"); resetPwForm(); }, 2000);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setPwError(ax.response?.data?.message ?? "Greška pri promeni lozinke");
    } finally { setPwLoading(false); }
  };

  const handleDeactivate = async () => {
    if (!deactPw) { setDeactErr("Unesite lozinku za potvrdu"); return; }
    setDeactLoading(true); setDeactErr(null);
    try {
      await apiClient.post("/auth/deactivate-account", { password: deactPw });
      localStorage.removeItem("token"); localStorage.removeItem("user");
      window.location.href = "/login";
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setDeactErr(ax.response?.data?.message ?? "Greška pri deaktivaciji");
    } finally { setDeactLoading(false); }
  };

  const fmt = (iso: string | null) => {
    if (!iso) return "Nikada";
    return new Date(iso).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  // Derive display info for both roles
  const displayName  = profile ? `${profile.firstName} ${profile.lastName}` : `${user?.firstName ?? ""} ${user?.lastName ?? ""}`;
  const displayEmail = profile?.email ?? "—";
  const initials     = `${(profile?.firstName ?? user?.firstName ?? "")[0] ?? ""}${(profile?.lastName ?? user?.lastName ?? "")[0] ?? ""}`.toUpperCase() || "??";
  const roleLabel    = isAssistant ? "Asistent" : "Student";

  if (profileLoading) return <div className="flex justify-center py-10"><Spinner /></div>;

  // ── Password change form ──
  if (pwView === "form") return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Back header */}
      <div className="flex items-center gap-2 mb-4">
        <button
          className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg"
          style={{ color: "var(--s-text-soft)", border: "1px solid var(--s-border)", background: "transparent", transition: "background .1s, color .1s" }}
          onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)", "var(--s-text)")}
          onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-text-soft)")}
          onClick={() => { setPwView("menu"); resetPwForm(); }}>
          {Ic.back} Nazad
        </button>
        <h3 className="text-sm font-semibold" style={{ color: "var(--s-text)" }}>Promena lozinke</h3>
      </div>

      {/* Icon + title */}
      <div className="flex items-center gap-3 mb-5 px-1">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "var(--s-icon-bg)", color: "var(--s-accent)" }}>
          {Ic.lock}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--s-muted)" }}>
          Unesite trenutnu lozinku i izaberite novu. Preporučuje se kombinacija velikih i malih slova, brojeva i simbola.
        </p>
      </div>

      <div className="space-y-3">
        <SInput label="Trenutna lozinka" type="password" value={pwCurrent} onChange={setPwCurrent} placeholder="••••••••" disabled={pwLoading} />
        <SInput label="Nova lozinka"     type="password" value={pwNew}     onChange={setPwNew}     placeholder="Minimum 6 karaktera" disabled={pwLoading} />
        <SInput label="Potvrdi novu lozinku" type="password" value={pwConfirm} onChange={setPwConfirm} placeholder="••••••••" disabled={pwLoading} />
        {pwError && <ErrBanner msg={pwError} />}
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => { setPwView("menu"); resetPwForm(); }}
            className="flex-1 py-2 text-sm font-medium rounded-lg"
            style={{ border: "1px solid var(--s-border)", color: "var(--s-text-soft)", background: "transparent", transition: "background .1s" }}
            onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)")}
            onMouseLeave={e => leaveBtn(e.currentTarget)}>
            Otkaži
          </button>
          <button
            onClick={handlePasswordSave} disabled={pwLoading}
            className="flex-1 py-2 text-sm font-semibold rounded-lg text-white disabled:opacity-50 flex items-center justify-center gap-2"
            style={{ background: "var(--s-accent)", transition: "filter .1s" }}
            onMouseEnter={e => { if (!pwLoading) (e.currentTarget as HTMLElement).style.filter = "brightness(1.12)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.filter = "none"; }}>
            {pwLoading ? <><Spinner size={14} /> Čuvanje...</> : "Sačuvaj lozinku"}
          </button>
        </div>
      </div>
    </div>
  );

  // ── Success state ──
  if (pwView === "success") return (
    <div className="flex flex-col items-center gap-3 py-10" style={{ animation: "var(--animate-scale-in)" }}>
      <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "rgba(34,197,94,0.12)" }}>
        {Ic.checkBig}
      </div>
      <p className="text-sm font-semibold" style={{ color: "#22c55e" }}>Lozinka je uspešno promenjena!</p>
      <p className="text-xs" style={{ color: "var(--s-muted)" }}>Bićete vraćeni na pregled naloga.</p>
    </div>
  );

  // ── Main account menu ──
  return (
    <div>
      {/* Profile card */}
      <SLabel>Profil</SLabel>
      <div className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1"
        style={{ background: "var(--s-surface)", border: "1px solid var(--s-border)" }}>
        <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 select-none"
          style={{ background: "var(--s-accent)" }}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold truncate" style={{ color: "var(--s-text)" }}>{displayName}</span>
            <span className="shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
              style={{ background: "var(--s-icon-bg)", color: "var(--s-accent)" }}>
              {roleLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span style={{ color: "var(--s-muted)" }}>{Ic.mail}</span>
            <span className="text-xs truncate" style={{ color: "var(--s-muted)" }}>{displayEmail}</span>
          </div>
          {isAssistant && profile?.lastLoginAt !== undefined && (
            <div className="flex items-center gap-1.5 mt-0.5">
              <span style={{ color: "var(--s-muted)" }}>{Ic.clock}</span>
              <span className="text-xs" style={{ color: "var(--s-muted)" }}>
                Poslednji pristup: <strong style={{ color: "var(--s-text-soft)" }}>{fmt(profile?.lastLoginAt ?? null)}</strong>
              </span>
            </div>
          )}
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
          style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}>
          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: "#22c55e" }}/>
          Aktivan
        </span>
      </div>

      <SDivider />

      {/* Security */}
      <SLabel>Bezbednost</SLabel>
      <SRow
        icon={Ic.lock}
        label="Promeni lozinku"
        desc="Ažuriraj lozinku za prijavu. Preporučuje se jaka lozinka sa kombinacijom znakova."
        onClick={() => { resetPwForm(); setPwView("form"); }}
      />

      {/* Danger zone — assistant only */}
      {isAssistant && (
        <>
          <SDivider />
          <SLabel>Opasna zona</SLabel>
          <SRow
            icon={Ic.ban} danger
            label="Deaktiviraj nalog"
            desc="Trajno onemogućava pristup. Podaci ostaju sačuvani, ali se više nećeš moći prijaviti."
            onClick={() => setShowDeact(v => !v)}
            right={
              <span style={{ color: "var(--s-danger)", opacity: 0.7, display: "inline-block", transition: "transform .2s", transform: showDeact ? "rotate(90deg)" : "none" }}>
                {Ic.chev}
              </span>
            }
          />
          {showDeact && (
            <div className="mt-1.5 rounded-xl p-4 space-y-3"
              style={{ animation: "var(--animate-fade-in-up)", background: "var(--s-danger-panel)", border: "1px solid var(--s-danger-border)" }}>
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: "rgba(239,68,68,0.12)", color: "var(--s-danger)" }}>
                  {Ic.warn}
                </div>
                <div>
                  <p className="text-xs font-semibold" style={{ color: "var(--s-danger)" }}>Ova akcija se ne može poništiti</p>
                  <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--s-danger-muted)" }}>
                    Unesi svoju trenutnu lozinku da potvrdiš deaktivaciju naloga.
                  </p>
                </div>
              </div>
              <input
                ref={deactRef} type="password" value={deactPw}
                onChange={e => setDeactPw(e.target.value)} onKeyDown={e => e.key === "Enter" && handleDeactivate()}
                placeholder="Trenutna lozinka"
                className="block w-full px-3 py-2 rounded-lg text-sm"
                style={{ background: "var(--s-input)", border: "1px solid var(--s-danger-border)", color: "var(--s-text)", outline: "none" }}
                onFocus={e  => { e.currentTarget.style.boxShadow = "0 0 0 3px rgba(239,68,68,0.2)"; }}
                onBlur={e   => { e.currentTarget.style.boxShadow = "none"; }}
              />
              {deactErr && <ErrBanner msg={deactErr} />}
              <div className="flex gap-2">
                <button onClick={() => { setShowDeact(false); setDeactPw(""); setDeactErr(null); }}
                  className="flex-1 px-3 py-2 text-xs font-medium rounded-lg"
                  style={{ border: "1px solid var(--s-border)", color: "var(--s-text-soft)", background: "transparent", transition: "background .1s" }}
                  onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)")}
                  onMouseLeave={e => leaveBtn(e.currentTarget)}>
                  Otkaži
                </button>
                <button onClick={handleDeactivate} disabled={deactLoading}
                  className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg text-white disabled:opacity-50 flex items-center justify-center gap-1.5"
                  style={{ background: "#dc2626", transition: "filter .1s" }}
                  onMouseEnter={e => { if (!deactLoading) (e.currentTarget as HTMLElement).style.filter = "brightness(1.1)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.filter = "none"; }}>
                  {deactLoading ? <><Spinner size={12} /> Deaktivacija...</> : "Potvrdi deaktivaciju"}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── ABOUT ────────────────────────────────────────────────────────────────────
function AboutSection() {
  const [html, setHtml]     = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(false);
  useEffect(() => {
    fetch("https://raw.githubusercontent.com/owlCoder/public_api_buckets/refs/heads/ev/ev-changelog.html")
      .then(r => r.text()).then(t => setHtml(t)).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (error) return (
    <div className="flex flex-col items-center gap-3 py-10" style={{ color: "var(--s-muted)" }}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-40"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p className="text-sm">Nije moguće učitati sadržaj.</p>
    </div>
  );
  return (
    <div className="ev-about-content overflow-y-auto max-h-[400px] text-sm leading-relaxed pr-1"
      style={{ color: "var(--s-text-soft)", scrollbarWidth: "thin" as const }}
      dangerouslySetInnerHTML={{ __html: html ?? "" }}
    />
  );
}

// ─── MAIN ──────────────────────────────────────────────────────────────────────
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const { theme } = useTheme();
  const [section, setSection] = useState<Section>("appearance");
  const dark = theme === "dark";

  const vars = {
    "--s-sidebar":        dark ? "#1f2937" : "#f3f4f6",
    "--s-content":        dark ? "#111827" : "#ffffff",
    "--s-surface":        dark ? "#2d3748" : "#f9fafb",
    "--s-tile":           dark ? "#1f2937" : "#ffffff",
    "--s-active-tile":    dark ? "#0d1e32" : "#eff6ff",
    "--s-hover":          dark ? "#374151" : "#f3f4f6",
    "--s-input":          dark ? "#111827" : "#ffffff",
    "--s-border":         dark ? "#374151" : "#e5e7eb",
    "--s-text":           dark ? "#f9fafb" : "#111827",
    "--s-text-soft":      dark ? "#d1d5db" : "#374151",
    "--s-muted":          dark ? "#9ca3af" : "#6b7280",
    "--s-accent":         dark ? "#3b82f6" : "#175e8d",
    "--s-icon-bg":        dark ? "#374151" : "#f3f4f6",
    "--s-danger":         dark ? "#f87171" : "#dc2626",
    "--s-danger-muted":   dark ? "#fca5a5" : "#ef4444",
    "--s-danger-hover":   dark ? "#280f0f" : "#fef2f2",
    "--s-danger-icon-bg": dark ? "rgba(239,68,68,0.12)" : "#fee2e2",
    "--s-danger-panel":   dark ? "#1c0a0a" : "#fff5f5",
    "--s-danger-border":  dark ? "#4b1c1c" : "#fecaca",
    "--s-nav-active":     dark ? "#374151" : "#e5e7eb",
    "--s-nav-active-text":dark ? "#f9fafb" : "#111827",
    "--s-nav-text":       dark ? "#9ca3af" : "#6b7280",
    "--s-nav-hover":      dark ? "rgba(55,65,81,0.5)" : "rgba(229,231,235,0.5)",
  } as React.CSSProperties;

  const nav: { id: Section; label: string; icon: React.ReactNode }[] = [
    { id: "appearance", label: "Izgled",       icon: Ic.brush },
    { id: "account",    label: "Nalog",        icon: Ic.user  },
    { id: "about",      label: "O aplikaciji", icon: Ic.info  },
  ];
  const titles: Record<Section, string> = { appearance: "Izgled", account: "Nalog", about: "O aplikaciji" };

  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="flex w-full max-w-[680px] rounded-2xl overflow-hidden"
        style={{ ...vars, animation: "var(--animate-scale-in)", minHeight: 500, maxHeight: "88vh",
          boxShadow: dark ? "0 25px 60px -12px rgba(0,0,0,0.85),0 0 0 1px rgba(255,255,255,0.06)" : "0 25px 60px -12px rgba(0,0,0,0.25),0 0 0 1px rgba(0,0,0,0.06)" }}>

        {/* Sidebar */}
        <div className="w-[200px] shrink-0 flex flex-col py-4 px-2.5"
          style={{ background: "var(--s-sidebar)", borderRight: "1px solid var(--s-border)" }}>
          <div className="flex items-center gap-2 px-2.5 pb-3 mb-1" style={{ borderBottom: "1px solid var(--s-border)" }}>
            <span style={{ color: "var(--s-muted)" }}>{Ic.gear}</span>
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--s-muted)" }}>Podešavanja</span>
          </div>
          <nav className="flex-1 space-y-0.5 pt-2">
            {nav.map(item => {
              const active = section === item.id;
              return (
                <button key={item.id} onClick={() => setSection(item.id)}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-left"
                  style={{ background: active ? "var(--s-nav-active)" : "transparent", color: active ? "var(--s-nav-active-text)" : "var(--s-nav-text)", transition: "background .1s, color .1s" }}
                  onMouseEnter={e => { if (!active) hoverBtn(e.currentTarget, "var(--s-nav-hover)"); }}
                  onMouseLeave={e => { if (!active) leaveBtn(e.currentTarget); }}>
                  <span style={{ color: active ? "var(--s-accent)" : "var(--s-muted)", transition: "color .1s" }}>{item.icon}</span>
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="pt-2 mt-2" style={{ borderTop: "1px solid var(--s-border)" }}>
            <button onClick={onClose}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm"
              style={{ color: "var(--s-muted)", transition: "background .1s, color .1s" }}
              onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-nav-hover)", "var(--s-text)")}
              onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-muted)")}>
              {Ic.x} Zatvori
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-w-0" style={{ background: "var(--s-content)" }}>
          <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--s-border)" }}>
            <h2 className="text-base font-semibold" style={{ color: "var(--s-text)" }}>{titles[section]}</h2>
            <button onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg"
              style={{ color: "var(--s-muted)", transition: "background .1s, color .1s" }}
              onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)", "var(--s-text)")}
              onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-muted)")}>
              {Ic.x}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5" style={{ scrollbarWidth: "thin" as const }}>
            {section === "appearance" && <AppearanceSection />}
            {section === "account"    && <AccountSection />}
            {section === "about"      && <AboutSection />}
          </div>
        </div>
      </div>

      <style>{`
        .ev-about-content h1,.ev-about-content h2,.ev-about-content h3{font-weight:600;margin-top:1rem;margin-bottom:.4rem;color:var(--s-text)}
        .ev-about-content h1{font-size:1.05rem}.ev-about-content h2{font-size:.95rem}.ev-about-content h3{font-size:.875rem}
        .ev-about-content p{margin-bottom:.5rem}
        .ev-about-content ul{padding-left:1.2rem;list-style:disc;margin-bottom:.5rem}
        .ev-about-content li{margin-bottom:.25rem}
        .ev-about-content a{color:#3b82f6;text-decoration:underline}
        .ev-about-content code{font-family:ui-monospace,monospace;font-size:.8em;padding:.1em .35em;border-radius:4px;background:var(--s-surface);border:1px solid var(--s-border);color:var(--s-accent)}
      `}</style>
    </div>,
    document.body,
  );
}
