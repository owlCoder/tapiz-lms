import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useChangePassword } from "../../hooks/useChangePassword";
import { ChangePasswordModal } from "./ChangePasswordModal";
import { Spinner } from "./Spinner";
import apiClient from "../../services/apiClient";

interface SettingsDialogProps { onClose: () => void; }
type Section = "appearance" | "account" | "about";

interface AssistantProfile {
  email: string; firstName: string; lastName: string;
  lastLoginAt: string | null; createdAt: string;
}

// ── Icons ────────────────────────────────────────────────────────────────────
const Ic = {
  brush: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1 1 2.65 2.02 5 2.02 3.14 0 5-1.86 5-5.02 0-1.66-1.35-3.04-3-3.04z"/></svg>,
  user:  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  info:  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  x:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  lock:  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  mail:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  clock: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  ban:   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
  chev:  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
  sun:   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  moon:  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  gear:  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
};

// ── Reusable section row ─────────────────────────────────────────────────────
function SettingRow({ icon, iconColor = "text-primary-600", label, description, onClick, danger = false, right, disabled = false }: {
  icon: React.ReactNode; iconColor?: string; label: string; description: string;
  onClick?: () => void; danger?: boolean; right?: React.ReactNode; disabled?: boolean;
}) {
  const base = "w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-150 text-left group";
  const color = danger
    ? "hover:bg-[#280f0f] text-red-400"
    : "hover:bg-gray-100 dark:hover:bg-[#374151]";
  return (
    <button className={`${base} ${color} ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
      onClick={disabled ? undefined : onClick} disabled={disabled}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${danger ? "bg-red-500/10 text-red-400" : "bg-gray-100 dark:bg-[#374151]"} ${iconColor}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-medium ${danger ? "text-red-400" : "text-gray-800 dark:text-gray-100"}`}>{label}</div>
        <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 leading-tight">{description}</div>
      </div>
      {right ?? (
        <span className="text-gray-300 dark:text-gray-600 group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all">{Ic.chev}</span>
      )}
    </button>
  );
}

// ── Section heading ──────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 px-1 mb-1 mt-4 first:mt-0">{children}</p>;
}

// ── Divider ──────────────────────────────────────────────────────────────────
function Divider() {
  return <div className="h-px bg-gray-100 dark:bg-[#374151] my-1" />;
}

// ── APPEARANCE ───────────────────────────────────────────────────────────────
function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  const themes = [
    {
      id: "light" as const, label: "Svetla tema", desc: "Bela pozadina, tamni tekst",
      icon: Ic.sun, preview: (
        <div className="rounded-lg bg-[#f9fafb] border border-gray-200 p-2 h-16 flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1 items-center"><div className="w-3 h-3 rounded bg-[#175e8d]"/><div className="h-1.5 w-10 rounded bg-gray-300"/></div>
          <div className="h-1.5 w-14 rounded bg-gray-200"/>
          <div className="h-1.5 w-10 rounded bg-gray-200"/>
          <div className="h-4 rounded bg-white border border-gray-200 mt-auto w-full"/>
        </div>
      ),
    },
    {
      id: "dark" as const, label: "Tamna tema", desc: "Tamna pozadina, svetli tekst",
      icon: Ic.moon, preview: (
        <div className="rounded-lg bg-[#111827] border border-[#374151] p-2 h-16 flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1 items-center"><div className="w-3 h-3 rounded bg-[#3b82f6]"/><div className="h-1.5 w-10 rounded bg-[#374151]"/></div>
          <div className="h-1.5 w-14 rounded bg-[#374151]"/>
          <div className="h-1.5 w-10 rounded bg-[#2d3748]"/>
          <div className="h-4 rounded bg-[#1f2937] border border-[#374151] mt-auto w-full"/>
        </div>
      ),
    },
  ];

  return (
    <div>
      <SectionLabel>Tema aplikacije</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {themes.map(t => (
          <button key={t.id} onClick={() => setTheme(t.id)}
            className={`relative rounded-xl border-2 p-3 text-left transition-all duration-150 active:scale-[0.98] ${
              theme === t.id
                ? "border-primary-600 dark:border-blue-500 bg-primary-50 dark:bg-[#162032]"
                : "border-gray-200 dark:border-[#374151] hover:border-gray-300 dark:hover:border-[#4b5563] bg-white dark:bg-[#1f2937]"
            }`}>
            {/* Preview */}
            <div className="mb-2.5">{t.preview}</div>
            {/* Label row */}
            <div className="flex items-center justify-between gap-1">
              <div>
                <div className={`text-xs font-semibold ${theme === t.id ? "text-primary-700 dark:text-blue-400" : "text-gray-700 dark:text-gray-200"}`}>{t.label}</div>
                <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">{t.desc}</div>
              </div>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                theme === t.id
                  ? "bg-primary-600 dark:bg-blue-500 scale-100"
                  : "bg-gray-200 dark:bg-[#374151] scale-75 opacity-0"
              }`}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            </div>
          </button>
        ))}
      </div>

      <Divider />
      <SectionLabel>Aktivna tema</SectionLabel>
      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-[#1f2937] border border-gray-100 dark:border-[#374151]">
        <div className="text-primary-600 dark:text-blue-400">{theme === "light" ? Ic.sun : Ic.moon}</div>
        <span className="text-sm text-gray-700 dark:text-gray-200 font-medium">
          {theme === "light" ? "Svetla tema je aktivna" : "Tamna tema je aktivna"}
        </span>
        <div className="ml-auto w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-500 animate-pulse"/>
      </div>
    </div>
  );
}

// ── ACCOUNT ──────────────────────────────────────────────────────────────────
function AccountSection() {
  const [profile, setProfile] = useState<AssistantProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const { handleSubmit: handlePasswordSubmit } = useChangePassword();
  const pwRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiClient.get<AssistantProfile>("/auth/assistant-profile")
      .then(r => setProfile(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (showDeactivate) setTimeout(() => pwRef.current?.focus(), 50);
  }, [showDeactivate]);

  const handleDeactivate = async () => {
    if (!deactivatePassword) { setDeactivateError("Unesite lozinku za potvrdu"); return; }
    setDeactivateLoading(true); setDeactivateError(null);
    try {
      await apiClient.post("/auth/deactivate-account", { password: deactivatePassword });
      localStorage.removeItem("token"); localStorage.removeItem("user");
      window.location.href = "/login";
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setDeactivateError(ax.response?.data?.message ?? "Greška pri deaktivaciji");
    } finally { setDeactivateLoading(false); }
  };

  const fmt = (iso: string | null) => {
    if (!iso) return "Nikada";
    return new Date(iso).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const initials = profile ? `${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`.toUpperCase() : "??";

  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;

  return (
    <div>
      {/* ── Profile card ── */}
      {profile && (
        <>
          <SectionLabel>Informacije o nalogu</SectionLabel>
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-gray-50 dark:bg-[#1f2937] border border-gray-100 dark:border-[#374151] mb-1">
            {/* Avatar */}
            <div className="w-12 h-12 rounded-full bg-primary-700 dark:bg-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0 select-none">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{profile.firstName} {profile.lastName}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-gray-400 dark:text-gray-500 shrink-0">{Ic.mail}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{profile.email}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-gray-400 dark:text-gray-500 shrink-0">{Ic.clock}</span>
                <span className="text-xs text-gray-400 dark:text-gray-500">Poslednji pristup: <span className="text-gray-600 dark:text-gray-300 font-medium">{fmt(profile.lastLoginAt)}</span></span>
              </div>
            </div>
            <div className="shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 inline-block"/>
                Aktivan
              </span>
            </div>
          </div>

          <Divider />
        </>
      )}

      {/* ── Password ── */}
      <SectionLabel>Bezbednost</SectionLabel>
      <SettingRow
        icon={Ic.lock}
        iconColor="text-primary-600 dark:text-blue-400"
        label="Promeni lozinku"
        description="Ažuriraj lozinku za prijavu na nalog. Preporučuje se jaka lozinka sa malim i velikim slovima, brojevima i simbolima."
        onClick={() => setShowPasswordModal(true)}
      />

      <Divider />

      {/* ── Danger zone ── */}
      <SectionLabel>Opasna zona</SectionLabel>
      <SettingRow
        icon={Ic.ban}
        danger
        label="Deaktiviraj nalog"
        description="Trajno onemogućava pristup aplikaciji. Svi tvoji podaci ostaju sačuvani, ali se više nećeš moći prijaviti."
        onClick={() => setShowDeactivate(v => !v)}
        right={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className={`text-red-400 transition-transform duration-200 ${showDeactivate ? "rotate-90" : ""}`}>
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        }
      />

      {/* Deactivate panel */}
      {showDeactivate && (
        <div className="mt-1 rounded-xl bg-red-50 dark:bg-[#200d0d] border border-red-200 dark:border-[#4b1c1c] p-4 space-y-3"
          style={{ animation: "var(--animate-fade-in-up)" }}>
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-500/10 flex items-center justify-center shrink-0 text-red-500 dark:text-red-400 mt-0.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold text-red-700 dark:text-red-400">Ova akcija se ne može poništiti</p>
              <p className="text-xs text-red-500 dark:text-red-500/80 mt-0.5 leading-relaxed">Unesi svoju trenutnu lozinku da potvrdiš deaktivaciju naloga.</p>
            </div>
          </div>
          <input
            ref={pwRef}
            type="password"
            className="block w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#1f2937] border border-red-200 dark:border-[#4b1c1c] text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-red-400 dark:focus:ring-red-500/50 transition-all"
            placeholder="Trenutna lozinka"
            value={deactivatePassword}
            onChange={e => setDeactivatePassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleDeactivate()}
          />
          {deactivateError && (
            <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {deactivateError}
            </p>
          )}
          <div className="flex gap-2 pt-0.5">
            <button onClick={() => { setShowDeactivate(false); setDeactivatePassword(""); setDeactivateError(null); }}
              className="flex-1 px-3 py-2 text-xs font-medium rounded-lg border border-gray-200 dark:border-[#374151] text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#374151] transition-colors">
              Otkaži
            </button>
            <button onClick={handleDeactivate} disabled={deactivateLoading}
              className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5">
              {deactivateLoading ? <><Spinner size={12} /> Deaktivacija...</> : "Potvrdi deaktivaciju"}
            </button>
          </div>
        </div>
      )}

      {showPasswordModal && (
        <ChangePasswordModal onClose={() => setShowPasswordModal(false)} onSubmit={handlePasswordSubmit} />
      )}
    </div>
  );
}

// ── ABOUT ─────────────────────────────────────────────────────────────────────
function AboutSection() {
  const [html, setHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("https://raw.githubusercontent.com/owlCoder/public_api_buckets/refs/heads/ev/ev-changelog.html")
      .then(r => r.text()).then(t => setHtml(t)).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (error) return (
    <div className="flex flex-col items-center gap-3 py-10 text-gray-400 dark:text-gray-500">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-40">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <p className="text-sm">Nije moguće učitati sadržaj.</p>
    </div>
  );

  return (
    <div
      className="text-sm leading-relaxed text-gray-600 dark:text-gray-300 overflow-y-auto max-h-[420px] pr-1 ev-about-content"
      style={{ scrollbarWidth: "thin" }}
      dangerouslySetInnerHTML={{ __html: html ?? "" }}
    />
  );
}

// ── MAIN DIALOG ───────────────────────────────────────────────────────────────
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const [section, setSection] = useState<Section>("appearance");

  const nav: { id: Section; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: "appearance", label: "Izgled",        icon: Ic.brush },
    { id: "account",    label: "Nalog",         icon: Ic.user  },
    { id: "about",      label: "O aplikaciji",  icon: Ic.info  },
  ];

  const sectionTitles: Record<Section, string> = {
    appearance: "Izgled",
    account:    "Nalog",
    about:      "O aplikaciji",
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl"
        style={{ animation: "var(--animate-scale-in)", minHeight: 480, maxHeight: "88vh", background: "var(--settings-bg, #fff)" }}
      >
        {/* ── LEFT sidebar (Discord-style) ── */}
        <div className="w-52 shrink-0 flex flex-col py-4 px-2"
          style={{ background: "var(--settings-sidebar, #f3f4f6)" }}>
          {/* Sidebar header */}
          <div className="px-3 pb-3 mb-1 border-b border-gray-200 dark:border-[#374151]">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 flex items-center justify-center text-gray-500 dark:text-gray-400">{Ic.gear}</div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Podešavanja</span>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 space-y-0.5 pt-1">
            {nav.map(item => (
              <button key={item.id} onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-100 text-left group ${
                  section === item.id
                    ? "bg-gray-200 dark:bg-[#374151] text-gray-900 dark:text-gray-100"
                    : "text-gray-500 dark:text-gray-400 hover:bg-gray-200/60 dark:hover:bg-[#374151]/60 hover:text-gray-700 dark:hover:text-gray-200"
                }`}>
                <span className={`transition-colors ${section === item.id ? "text-primary-700 dark:text-blue-400" : "text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400"}`}>
                  {item.icon}
                </span>
                {item.label}
                {item.badge && (
                  <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-primary-600 text-white">{item.badge}</span>
                )}
              </button>
            ))}
          </nav>

          {/* Sidebar footer */}
          <div className="pt-2 mt-2 border-t border-gray-200 dark:border-[#374151]">
            <button onClick={onClose}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-[#374151]/60 transition-all duration-100">
              <span className="opacity-70">{Ic.x}</span>
              Zatvori
            </button>
          </div>
        </div>

        {/* ── RIGHT content ── */}
        <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#1f2937]">
          {/* Content header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-[#374151] shrink-0">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{sectionTitles[section]}</h2>
            <button onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#374151] transition-all">
              {Ic.x}
            </button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-6 py-5" style={{ scrollbarWidth: "thin" }}>
            {section === "appearance" && <AppearanceSection />}
            {section === "account"    && <AccountSection />}
            {section === "about"      && <AboutSection />}
          </div>
        </div>
      </div>

      {/* Inject dark-aware CSS variables into the settings dialog */}
      <style>{`
        html.dark .ev-settings-dialog { --settings-bg: #1f2937; --settings-sidebar: #111827; }
        html:not(.dark) .ev-settings-dialog { --settings-bg: #fff; --settings-sidebar: #f3f4f6; }
        /* Fix bg-white inside dialog for dark mode */
        html.dark [data-settings] .bg-white { background-color: #1f2937 !important; }
        /* About section styles for injected HTML */
        .ev-about-content h1, .ev-about-content h2, .ev-about-content h3 { color: inherit; font-weight: 600; margin-top: 1rem; margin-bottom: 0.5rem; }
        .ev-about-content h1 { font-size: 1.1rem; }
        .ev-about-content h2 { font-size: 1rem; }
        .ev-about-content h3 { font-size: 0.9rem; }
        .ev-about-content p  { margin-bottom: 0.5rem; }
        .ev-about-content ul { padding-left: 1.25rem; list-style: disc; }
        .ev-about-content li { margin-bottom: 0.25rem; }
        .ev-about-content a  { color: #3b82f6; text-decoration: underline; }
        html.dark .ev-about-content { color: #d1d5db; }
      `}</style>
    </div>,
    document.body,
  );
}
