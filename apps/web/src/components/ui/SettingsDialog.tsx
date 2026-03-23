import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../../hooks/useTheme";
import { useAuth } from "../../hooks/useAuth";
import { Spinner } from "./Spinner";
import { Button } from "./Button";
import apiClient from "../../services/apiClient";
import { authService } from "../../services/authService";
import * as Icon from "../icons";

interface SettingsDialogProps { onClose: () => void; }
type Section = "appearance" | "account" | "about";
type PwView = "menu" | "form" | "success";

interface AssistantProfile {
  email: string; firstName: string; lastName: string;
  lastLoginAt: string | null; createdAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function hoverBtn(el: HTMLElement, bg: string, c?: string) { el.style.background = bg; if (c) el.style.color = c; }
function leaveBtn(el: HTMLElement, c?: string) { el.style.background = "transparent"; if (c) el.style.color = c; }

const formatDate = (iso: string | null): string => {
  if (!iso) return "Nikada";
  return new Date(iso).toLocaleString("sr-RS", { 
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" 
  });
};

// ─── Section Components ───────────────────────────────────────────────────────
function SLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10.5px] font-semibold uppercase tracking-widest px-1 mb-1.5 mt-5 first:mt-0" 
       style={{ color: "var(--s-muted)" }}>
      {children}
    </p>
  );
}

function SDivider() {
  return <div className="my-2" style={{ height: 1, background: "var(--s-border)" }} />;
}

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
      {right ?? <span style={{ color: "var(--s-muted)", opacity: 0.5 }}>{<Icon.ChevronRight size={13} />}</span>}
    </button>
  );
}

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
        onFocus={e => { e.currentTarget.style.borderColor = focBorder; e.currentTarget.style.boxShadow = focShadow; }}
        onBlur={e => { e.currentTarget.style.borderColor = dfBorder; e.currentTarget.style.boxShadow = "none"; }}
      />
    </div>
  );
}

function ErrBanner({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
      style={{ background: "var(--s-danger-panel)", color: "var(--s-danger)", border: "1px solid var(--s-danger-border)" }}>
      {<Icon.Info size={12} />} {msg}
    </div>
  );
}

// ─── Profile Card Component ───────────────────────────────────────────────────
interface ProfileCardProps {
  initials: string;
  displayName: string;
  roleLabel: string;
  displayEmail: string;
  lastLoginAt: string | null;
  createdAt: string | null;
  isActive: boolean;
  isAssistant: boolean;
}

function ProfileCard({ initials, displayName, roleLabel, displayEmail, lastLoginAt, createdAt, isActive, isAssistant }: ProfileCardProps) {
  const { theme } = useTheme();
  
  return (
    <div className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1"
      style={{ background: "var(--s-surface)", border: "1px solid var(--s-border)" }}>
      <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 select-none"
        style={{ background: "var(--s-accent)" }}>
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold truncate" style={{ color: "var(--s-text)" }}>{displayName}</span>
          <span className={`shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${theme === "dark" ? "bg-primary-500" : "bg-primary-300"} text-primary-700`}>
            {roleLabel}
          </span>
        </div>
        
        <div className="flex items-center gap-1.5 mt-0.5">
          <span style={{ color: "var(--s-muted)" }}><Icon.Mail size={13} /></span>
          <span className="text-xs truncate" style={{ color: "var(--s-muted)" }}>{displayEmail}</span>
        </div>
        
        {/* Both Last Login and Account Creation Date - always visible on all screen sizes */}
        <div className="flex flex-col gap-0.5 mt-1">
          {isAssistant && lastLoginAt !== undefined && (
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--s-muted)" }}><Icon.Clock size={12} /></span>
              <span className="text-xs" style={{ color: "var(--s-muted)" }}>
                Poslednji pristup: <strong style={{ color: "var(--s-text-soft)" }}>{formatDate(lastLoginAt)}</strong>
              </span>
            </div>
          )}
          
          {createdAt && (
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--s-muted)" }}><Icon.Calendar size={12} /></span>
              <span className="text-xs" style={{ color: "var(--s-muted)" }}>
                Nalog kreiran:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong style={{ color: "var(--s-text-soft)" }}>{formatDate(createdAt)}</strong>
              </span>
            </div>
          )}
        </div>
      </div>
      
      {isActive && (
        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
          style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}>
          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: "#22c55e" }}/>
          Aktivan
        </span>
      )}
    </div>
  );
}

// ─── Two Factor Component ─────────────────────────────────────────────────────
function TwoFactorRow() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient.get<{ enabled: boolean }>("/auth/2fa-status")
      .then(r => setEnabled(r.data.enabled))
      .catch(() => setEnabled(false));
  }, []);

  const toggle = async () => {
    if (enabled === null || loading) return;
    setLoading(true);
    setError(null);
    try {
      await apiClient.post("/auth/toggle-2fa", { enabled: !enabled });
      setEnabled((prev: boolean | null) => prev !== null ? !prev : prev);
    } catch {
      setError("Greška pri promeni podešavanja");
    } finally { setLoading(false); }
  };

  const toggleEl = (
    <div
      className="relative inline-flex items-center h-5 w-9 rounded-full transition-colors duration-200"
      style={{
        background: enabled ? "var(--s-accent)" : "var(--s-border)",
        opacity: enabled === null || loading ? 0.5 : 1,
        cursor: enabled === null || loading ? "not-allowed" : "pointer",
      }}
    >
      <span
        className="inline-block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200"
        style={{ transform: enabled ? "translateX(18px)" : "translateX(2px)" }}
      />
    </div>
  );

  return (
    <>
      <SRow
        icon=<Icon.Shield />
        label="Dvofaktorska autentifikacija"
        desc="Svaki put pri prijavi biće poslat verifikacioni kod na vaš email. Ako mail servis nije dostupan, kod se preskače."
        right={toggleEl}
        onClick={toggle}
        disabled={enabled === null || loading}
      />
      {error && <ErrBanner msg={error} />}
    </>
  );
}

// ─── Password Change Form Component ──────────────────────────────────────────
interface PasswordFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

function PasswordChangeForm({ onBack, isAssistant }: PasswordFormProps) {
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  const resetPwForm = () => {
    setPwCurrent(""); setPwNew(""); setPwConfirm(""); setPwError(null);
  };

  const handlePasswordSave = async () => {
    setPwError(null);
    if (pwNew.length < 6) { setPwError("Nova lozinka mora imati najmanje 6 karaktera"); return; }
    if (pwNew !== pwConfirm) { setPwError("Lozinke se ne poklapaju"); return; }
    setPwLoading(true);
    try {
      if (isAssistant) await authService.changePasswordAssistant(pwCurrent, pwNew);
      else await authService.changePassword(pwCurrent, pwNew);
      onBack();
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setPwError(ax.response?.data?.message ?? "Greška pri promeni lozinke");
    } finally { setPwLoading(false); }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-2 mb-4">
        <button
          className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg"
          style={{ color: "var(--s-text-soft)", border: "1px solid var(--s-border)", background: "transparent", transition: "background .1s, color .1s" }}
          onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)", "var(--s-text)")}
          onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-text-soft)")}
          onClick={() => { resetPwForm(); onBack(); }}>
          <Icon.ChevronLeft size={14} /> Nazad
        </button>
        <h3 className="text-sm font-semibold" style={{ color: "var(--s-text)" }}>Promena lozinke</h3>
      </div>

      <div className="flex items-center gap-3 mb-5 px-1">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "var(--s-icon-bg)", color: "var(--s-accent)" }}>
          <Icon.Lock />
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--s-muted)" }}>
          Unesite trenutnu lozinku i izaberite novu. Preporučuje se kombinacija velikih i malih slova, brojeva i simbola.
        </p>
      </div>

      <div className="space-y-3">
        <SInput label="Trenutna lozinka" type="password" value={pwCurrent} onChange={setPwCurrent} placeholder="••••••••" disabled={pwLoading} />
        <SInput label="Nova lozinka" type="password" value={pwNew} onChange={setPwNew} placeholder="Minimum 6 karaktera" disabled={pwLoading} />
        <SInput label="Potvrdi novu lozinku" type="password" value={pwConfirm} onChange={setPwConfirm} placeholder="••••••••" disabled={pwLoading} />
        {pwError && <ErrBanner msg={pwError} />}
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => { resetPwForm(); onBack(); }}>
            Otkaži
          </Button>
          <Button variant="primary" fullWidth loading={pwLoading} icon={<Icon.Check size={14} />} onClick={handlePasswordSave}>
            Sačuvaj lozinku
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Deactivation Confirmation Component ─────────────────────────────────────
interface DeactivationConfirmProps {
  onCancel: () => void;
  isAssistant: boolean;
}

function DeactivationConfirm({ onCancel, isAssistant }: DeactivationConfirmProps) {
  const [deactPw, setDeactPw] = useState("");
  const [deactErr, setDeactErr] = useState<string | null>(null);
  const [deactLoading, setDeactLoading] = useState(false);
  const deactRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => deactRef.current?.focus(), 60);
  }, []);

  const handleDeactivate = async () => {
    if (!deactPw) { setDeactErr("Unesite lozinku za potvrdu"); return; }
    setDeactLoading(true); setDeactErr(null);
    try {
      const endpoint = isAssistant ? "/auth/deactivate-account" : "/auth/deactivate-student-account";
      await apiClient.post(endpoint, { password: deactPw });
      localStorage.removeItem("token"); localStorage.removeItem("user");
      window.location.href = "/login";
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setDeactErr(ax.response?.data?.message ?? "Greška pri deaktivaciji");
    } finally { setDeactLoading(false); }
  };

  return (
    <div className="mt-1.5 rounded-xl p-4 space-y-3"
      style={{ animation: "var(--animate-fade-in-up)", background: "var(--s-danger-panel)", border: "1px solid var(--s-danger-border)" }}>
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
          style={{ background: "rgba(239,68,68,0.12)", color: "var(--s-danger)" }}>
          <Icon.Alert size={13} />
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
        onFocus={e => { e.currentTarget.style.boxShadow = "0 0 0 3px rgba(239,68,68,0.2)"; }}
        onBlur={e => { e.currentTarget.style.boxShadow = "none"; }}
      />
      {deactErr && <ErrBanner msg={deactErr} />}
      <div className="flex gap-2">
        <Button variant="secondary" fullWidth icon={<Icon.X size={13} />} onClick={onCancel}>
          Otkaži
        </Button>
        <Button variant="danger" fullWidth loading={deactLoading} icon={<Icon.Ban size={13} />} onClick={handleDeactivate}>
          Potvrdi deaktivaciju
        </Button>
      </div>
    </div>
  );
}

// ─── Account Section Main Component ──────────────────────────────────────────
function AccountSection() {
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const [profile, setProfile] = useState<AssistantProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [pwView, setPwView] = useState<PwView>("menu");
  const [showDeact, setShowDeact] = useState(false);

  useEffect(() => {
    const endpoint = isAssistant ? "/auth/assistant-profile" : "/auth/student-profile";
    apiClient.get<AssistantProfile>(endpoint)
      .then(r => setProfile(r.data)).catch(() => {}).finally(() => setProfileLoading(false));
  }, [isAssistant]);

  const displayName = profile ? `${profile.firstName} ${profile.lastName}` : `${user?.firstName ?? ""} ${user?.lastName ?? ""}`;
  const displayEmail = profile?.email ?? "—";
  const initials = `${(profile?.firstName ?? user?.firstName ?? "")[0] ?? ""}${(profile?.lastName ?? user?.lastName ?? "")[0] ?? ""}`.toUpperCase() || "??";
  const roleLabel = isAssistant ? "Nastavno Osoblje" : "Student";

  if (profileLoading) return <div className="flex justify-center py-10"><Spinner /></div>;

  // Password form view
  if (pwView === "form") {
    return <PasswordChangeForm onBack={() => setPwView("menu")} isAssistant={isAssistant} />;
  }

  // Main account menu
  return (
    <div>
      <SLabel>Profil</SLabel>
      <ProfileCard
        initials={initials}
        displayName={displayName}
        roleLabel={roleLabel}
        displayEmail={displayEmail}
        lastLoginAt={profile?.lastLoginAt ?? null}
        createdAt={profile?.createdAt ?? null}
        isActive={true}
        isAssistant={isAssistant}
      />

      <SDivider />

      <SLabel>Bezbednost</SLabel>
      <SRow
        icon=<Icon.Lock />
        label="Promeni lozinku"
        desc="Ažuriraj lozinku za prijavu. Preporučuje se jaka lozinka sa kombinacijom znakova."
        onClick={() => setPwView("form")}
      />
      <TwoFactorRow />

      <SDivider />
      <SLabel>Lični podaci</SLabel>
      <SRow
        icon=<Icon.Ban /> danger
        label="Deaktiviraj nalog"
        desc="Trajno onemogućava pristup. Podaci ostaju sačuvani, ali se više nećeš moći prijaviti."
        onClick={() => setShowDeact(v => !v)}
        right={
          <span style={{ color: "var(--s-danger)", opacity: 0.7, display: "inline-block", transition: "transform .2s", transform: showDeact ? "rotate(90deg)" : "none" }}>
            <Icon.ChevronRight size={13} />
          </span>
        }
      />
      {showDeact && (
        <DeactivationConfirm 
          onCancel={() => { setShowDeact(false); }} 
          isAssistant={isAssistant} 
        />
      )}
    </div>
  );
}

// ─── Appearance Section Component ────────────────────────────────────────────
function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  const themes = [
    { id: "light" as const, label: "Svetla", desc: "Podrazumevano", icon: <Icon.Sun />,
      preview: (
        <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb" }} className="rounded-lg p-2 h-15.5 flex flex-col gap-1.5 overflow-hidden">
          <div className="flex gap-1.5 items-center"><div style={{ background: "#175e8d" }} className="w-3 h-3 rounded-sm shrink-0"/><div style={{ background: "#e5e7eb" }} className="h-1.5 w-10 rounded"/></div>
          <div style={{ background: "#e5e7eb" }} className="h-1.5 w-14 rounded"/>
          <div style={{ background: "#f3f4f6", border: "1px solid #e5e7eb" }} className="h-4 rounded mt-auto w-full"/>
        </div>
      ),
    },
    { id: "dark" as const, label: "Tamna", desc: "Tamni režim rada", icon: <Icon.Moon />,
      preview: (
        <div style={{ background: "#111827", border: "1px solid #374151" }} className="rounded-lg p-2 h-15.5 flex flex-col gap-1.5 overflow-hidden">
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
                  {<Icon.Check size={10} className="text-white" />}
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
        <span style={{ color: "var(--s-accent)" }}>{theme === "light" ? <Icon.Sun /> : <Icon.Moon />}</span>
        <span className="text-sm font-medium" style={{ color: "var(--s-text)" }}>{theme === "light" ? "Svetla tema je aktivna" : "Tamna tema je aktivna"}</span>
      </div>
    </div>
  );
}

// ─── About Section Component ─────────────────────────────────────────────────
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
    <div className="flex flex-col items-center gap-3 py-10" style={{ color: "var(--s-muted)" }}>
      <Icon.Info size={32} className="opacity-40" />
      <p className="text-sm">Nije moguće učitati sadržaj.</p>
    </div>
  );
  
  return (
    <div className="ev-about-content" style={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div className="ev-about-scroll" style={{ flex: 1, overflowY: "auto", overflowX: "hidden", paddingRight: "4px" }}>
        <div className="ev-about-inner" style={{ maxWidth: "min(100%, 48rem)", marginLeft: "auto", marginRight: "auto" }}>
          <div dangerouslySetInnerHTML={{ __html: html ?? "" }} />
        </div>
      </div>
    </div>
  );
}

// ─── Navigation Components ───────────────────────────────────────────────────
interface MobileNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

function MobileNav({ section, setSection, onClose, nav }: MobileNavProps) {
  return (
    <div className="flex sm:hidden items-center gap-1 px-3 pt-3 pb-2 overflow-x-auto" style={{ borderBottom: "1px solid var(--s-border)" }}>
      <button onClick={onClose}
        className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 mr-1"
        style={{ color: "var(--s-muted)" }}>
        <Icon.X size={16} />
      </button>
      {nav.map(item => {
        const active = section === item.id;
        return (
          <button key={item.id} onClick={() => setSection(item.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all"
            style={{ background: active ? "var(--s-nav-active)" : "transparent", color: active ? "var(--s-nav-active-text)" : "var(--s-nav-text)" }}>
            <span style={{ color: active ? "var(--s-accent)" : "var(--s-muted)" }}>{item.icon}</span>
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

interface DesktopNavProps {
  section: Section;
  setSection: (section: Section) => void;
  onClose: () => void;
  nav: Array<{ id: Section; label: string; icon: React.ReactNode }>;
}

function DesktopNav({ section, setSection, onClose, nav }: DesktopNavProps) {
  return (
    <div className="hidden sm:flex flex-col flex-1 py-4 px-2.5">
      <div className="flex items-center gap-2 px-2.5 pb-3 mb-1" style={{ borderBottom: "1px solid var(--s-border)" }}>
        <span style={{ color: "var(--s-muted)" }}><Icon.Gear /></span>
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
          <Icon.X /> Zatvori
        </button>
      </div>
    </div>
  );
}

// ─── Main Settings Dialog ────────────────────────────────────────────────────
export function SettingsDialog({ onClose }: SettingsDialogProps) {
  const { theme } = useTheme();
  const [section, setSection] = useState<Section>("appearance");
  const dark = theme === "dark";

  const vars = {
    "--s-sidebar": dark ? "#1f2937" : "#f3f4f6",
    "--s-content": dark ? "#111827" : "#ffffff",
    "--s-surface": dark ? "#2d3748" : "#f9fafb",
    "--s-tile": dark ? "#1f2937" : "#ffffff",
    "--s-active-tile": dark ? "#0d1e32" : "#eff6ff",
    "--s-hover": dark ? "#374151" : "#f3f4f6",
    "--s-input": dark ? "#111827" : "#ffffff",
    "--s-border": dark ? "#374151" : "#e5e7eb",
    "--s-text": dark ? "#f9fafb" : "#111827",
    "--s-text-soft": dark ? "#d1d5db" : "#374151",
    "--s-muted": dark ? "#9ca3af" : "#6b7280",
    "--s-accent": dark ? "#3b82f6" : "#175e8d",
    "--s-icon-bg": dark ? "#374151" : "#f3f4f6",
    "--s-danger": dark ? "#f87171" : "#dc2626",
    "--s-danger-muted": dark ? "#fca5a5" : "#ef4444",
    "--s-danger-hover": dark ? "#280f0f" : "#fef2f2",
    "--s-danger-icon-bg": dark ? "rgba(239,68,68,0.12)" : "#fee2e2",
    "--s-danger-panel": dark ? "#1c0a0a" : "#fff5f5",
    "--s-danger-border": dark ? "#4b1c1c" : "#fecaca",
    "--s-nav-active": dark ? "#374151" : "#e5e7eb",
    "--s-nav-active-text": dark ? "#f9fafb" : "#111827",
    "--s-nav-text": dark ? "#9ca3af" : "#6b7280",
    "--s-nav-hover": dark ? "rgba(55,65,81,0.5)" : "rgba(229,231,235,0.5)",
  } as React.CSSProperties;

  const nav: { id: Section; label: string; icon: React.ReactNode }[] = [
    { id: "appearance", label: "Izgled", icon: <Icon.Brush /> },
    { id: "account", label: "Nalog", icon: <Icon.User /> },
    { id: "about", label: "O aplikaciji", icon: <Icon.Info /> },
  ];
  
  const titles: Record<Section, { label: string; icon: React.ReactNode }> = {
    appearance: { label: "Izgled", icon: <Icon.Brush /> },
    account: { label: "Nalog", icon: <Icon.User /> },
    about: { label: "O aplikaciji", icon: <Icon.Info /> },
  };

  return createPortal(
    <div className="fixed inset-0 z-150 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="flex flex-col sm:flex-row w-full sm:max-w-170 rounded-t-2xl sm:rounded-2xl overflow-hidden sm:min-h-130 sm:h-130"
        style={{ ...vars, animation: "var(--animate-scale-in)", maxHeight: "80vh",
          boxShadow: dark ? "0 25px 60px -12px rgba(0,0,0,0.85),0 0 0 1px rgba(255,255,255,0.06)" : "0 25px 60px -12px rgba(0,0,0,0.25),0 0 0 1px rgba(0,0,0,0.06)" }}>

        {/* Sidebar */}
        <div className="sm:w-50 shrink-0 flex flex-col sm:py-4 sm:px-2.5"
          style={{ background: "var(--s-sidebar)", borderRight: "none" }}>
          <MobileNav section={section} setSection={setSection} onClose={onClose} nav={nav} />
          <DesktopNav section={section} setSection={setSection} onClose={onClose} nav={nav} />
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0" style={{ background: "var(--s-content)" }}>
          <div className="hidden sm:flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--s-border)" }}>
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 pt-1 rounded-lg flex items-center justify-center shrink-0" style={{ color: "var(--s-accent)" }}>
                {titles[section].icon}
              </div>
              <h2 className="text-base font-semibold" style={{ color: "var(--s-text)" }}>{titles[section].label}</h2>
            </div>
            <button onClick={onClose}
              className="w-7 h-7 flex items-center justify-center rounded-lg"
              style={{ color: "var(--s-muted)", transition: "background .1s, color .1s" }}
              onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)", "var(--s-text)")}
              onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-muted)")}>
              <Icon.X />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 sm:min-h-0" style={{ scrollbarWidth: "none" as const }}>
            {section === "appearance" && <AppearanceSection />}
            {section === "account" && <AccountSection />}
            {section === "about" && <AboutSection />}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}