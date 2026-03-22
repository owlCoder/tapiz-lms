import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useChangePassword } from "../../hooks/useChangePassword";
import { ChangePasswordModal } from "./ChangePasswordModal";
import { Spinner } from "./Spinner";
import apiClient from "../../services/apiClient";

interface SettingsDialogProps {
  onClose: () => void;
}

type Section = "appearance" | "account" | "about";

interface AssistantProfile {
  email: string;
  firstName: string;
  lastName: string;
  lastLoginAt: string | null;
  createdAt: string;
}

// ── SVG Icons ────────────────────────────────────────────────────────────────
const BrushIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/>
    <path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1 1 2.65 2.02 5 2.02 3.14 0 5-1.86 5-5.02 0-1.66-1.35-3.04-3-3.04z"/>
  </svg>
);
const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const InfoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
  </svg>
);
const XIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

// ── Appearance Section ───────────────────────────────────────────────────────
function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">Odaberi izgled aplikacije</p>
      <div className="grid grid-cols-2 gap-3">
        {/* Light */}
        <button
          onClick={() => setTheme("light")}
          className={`relative rounded-xl border-2 p-3 text-left transition-all duration-150 ${
            theme === "light"
              ? "border-primary-700 bg-primary-50"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <div className="mb-2 rounded-lg bg-white border border-gray-200 p-2 h-16 flex flex-col gap-1.5 shadow-sm">
            <div className="h-2 w-12 rounded bg-gray-200" />
            <div className="h-1.5 w-16 rounded bg-gray-100" />
            <div className="h-1.5 w-10 rounded bg-gray-100" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-700">Svetla</span>
            {theme === "light" && (
              <div className="w-4 h-4 rounded-full bg-primary-700 flex items-center justify-center">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            )}
          </div>
        </button>

        {/* Dark */}
        <button
          onClick={() => setTheme("dark")}
          className={`relative rounded-xl border-2 p-3 text-left transition-all duration-150 ${
            theme === "dark"
              ? "border-primary-700 bg-primary-50"
              : "border-gray-200 hover:border-gray-300"
          }`}
        >
          <div className="mb-2 rounded-lg bg-slate-800 border border-slate-600 p-2 h-16 flex flex-col gap-1.5 shadow-sm">
            <div className="h-2 w-12 rounded bg-slate-600" />
            <div className="h-1.5 w-16 rounded bg-slate-700" />
            <div className="h-1.5 w-10 rounded bg-slate-700" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-700">Tamna</span>
            {theme === "dark" && (
              <div className="w-4 h-4 rounded-full bg-primary-700 flex items-center justify-center">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            )}
          </div>
        </button>
      </div>
    </div>
  );
}

// ── Account Section ──────────────────────────────────────────────────────────
function AccountSection() {
  const [profile, setProfile] = useState<AssistantProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [deactivatePassword, setDeactivatePassword] = useState("");
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const { handleSubmit: handlePasswordSubmit } = useChangePassword();

  useEffect(() => {
    apiClient.get<AssistantProfile>("/auth/assistant-profile")
      .then(r => setProfile(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleDeactivate = async () => {
    if (!deactivatePassword) { setDeactivateError("Unesite lozinku"); return; }
    setDeactivateLoading(true);
    setDeactivateError(null);
    try {
      await apiClient.post("/auth/deactivate-account", { password: deactivatePassword });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setDeactivateError(ax.response?.data?.message ?? "Greška pri deaktivaciji");
    } finally {
      setDeactivateLoading(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "Nikada";
    return new Date(iso).toLocaleString("sr-RS", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  };

  if (loading) return <div className="flex justify-center py-8"><Spinner /></div>;

  return (
    <div className="space-y-4">
      {profile && (
        <div className="bg-gray-50 rounded-xl p-4 space-y-2 border border-gray-100">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <span className="text-gray-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
            </span>
            <span className="font-medium">{profile.firstName} {profile.lastName}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
            </svg>
            <span>{profile.email}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 border-t border-gray-200 pt-2 mt-2">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            <span>Poslednji pristup: <strong>{formatDate(profile.lastLoginAt)}</strong></span>
          </div>
        </div>
      )}

      <button
        onClick={() => setShowPasswordModal(true)}
        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-left"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-primary-700">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
        <div>
          <div className="font-medium">Promeni lozinku</div>
          <div className="text-xs text-gray-400 mt-0.5">Ažuriraj lozinku naloga</div>
        </div>
      </button>

      <div className="border border-red-100 rounded-xl overflow-hidden">
        <button
          onClick={() => setShowDeactivate(!showDeactivate)}
          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors text-left"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
          </svg>
          <div>
            <div className="font-medium">Deaktiviraj nalog</div>
            <div className="text-xs text-red-400 mt-0.5">Trajno onemogućava pristup</div>
          </div>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`ml-auto transition-transform ${showDeactivate ? "rotate-180" : ""}`}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        {showDeactivate && (
          <div className="px-4 pb-4 bg-red-50 space-y-3 border-t border-red-100">
            <p className="text-xs text-red-600 pt-3">Unesite lozinku da potvrdite deaktivaciju. Ova akcija se ne može poništiti.</p>
            <input
              type="password"
              className="input-field border-red-200 focus:ring-red-400"
              placeholder="Vaša lozinka"
              value={deactivatePassword}
              onChange={e => setDeactivatePassword(e.target.value)}
            />
            {deactivateError && <p className="text-xs text-red-600">{deactivateError}</p>}
            <button
              onClick={handleDeactivate}
              disabled={deactivateLoading}
              className="w-full py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {deactivateLoading ? <span className="flex items-center justify-center gap-2"><Spinner size={14} />Deaktivacija...</span> : "Potvrdi deaktivaciju"}
            </button>
          </div>
        )}
      </div>

      {showPasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowPasswordModal(false)}
          onSubmit={handlePasswordSubmit}
        />
      )}
    </div>
  );
}

// ── About Section ────────────────────────────────────────────────────────────
function AboutSection() {
  const [html, setHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("https://raw.githubusercontent.com/owlCoder/public_api_buckets/refs/heads/ev/ev-changelog.html")
      .then(r => r.text())
      .then(t => setHtml(t))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (error) return <p className="text-sm text-gray-500 text-center py-8">Nije moguće učitati sadržaj.</p>;

  return (
    <div
      className="prose prose-sm max-w-none text-gray-700 overflow-y-auto max-h-96"
      dangerouslySetInnerHTML={{ __html: html ?? "" }}
    />
  );
}

// ── Main Dialog ──────────────────────────────────────────────────────────────
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const [section, setSection] = useState<Section>("appearance");

  const tabs: { id: Section; label: string; icon: React.ReactNode }[] = [
    { id: "appearance", label: "Izgled", icon: <BrushIcon /> },
    { id: "account",    label: "Nalog",  icon: <UserIcon /> },
    { id: "about",      label: "O aplikaciji", icon: <InfoIcon /> },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary-50 rounded-lg flex items-center justify-center text-primary-700">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            </div>
            <h2 className="text-sm font-semibold text-gray-900">Podešavanja</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100">
            <XIcon />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className={`flex-1 flex flex-col items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 transition-all duration-150 ${
                section === tab.id
                  ? "border-primary-700 text-primary-700"
                  : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5">
          {section === "appearance" && <AppearanceSection />}
          {section === "account"    && <AccountSection />}
          {section === "about"      && <AboutSection />}
        </div>
      </div>
    </div>,
    document.body,
  );
}
