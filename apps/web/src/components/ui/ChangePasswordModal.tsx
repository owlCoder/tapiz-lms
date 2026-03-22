import { useState } from "react";
import { createPortal } from "react-dom";
import { Spinner } from "./Spinner";
import { useTheme } from "../../contexts/ThemeContext";

interface ChangePasswordModalProps {
  onClose: () => void;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}

export function ChangePasswordModal({ onClose, onSubmit }: ChangePasswordModalProps) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword]         = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [success, setSuccess]   = useState(false);

  const handleSubmit = async () => {
    setError(null);
    if (newPassword.length < 6)          { setError("Nova lozinka mora imati najmanje 6 karaktera"); return; }
    if (newPassword !== confirmPassword)  { setError("Lozinke se ne poklapaju"); return; }
    setLoading(true);
    try {
      await onSubmit(currentPassword, newPassword);
      setSuccess(true);
      setTimeout(onClose, 1500);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Greška pri promeni lozinke");
    } finally { setLoading(false); }
  };

  const surface  = dark ? "#1f2937" : "#ffffff";
  const border   = dark ? "#374151" : "#e5e7eb";
  const textMain = dark ? "#f9fafb" : "#111827";
  const textSub  = dark ? "#9ca3af" : "#6b7280";
  const inputBg  = dark ? "#111827" : "#ffffff";
  const labelC   = dark ? "#d1d5db" : "#4b5563";
  const accentBg = dark ? "#0d1e32" : "#eff6ff";
  const accentC  = dark ? "#60a5fa" : "#175e8d";

  const inputStyle: React.CSSProperties = {
    display: "block", width: "100%", padding: "0.5rem 0.75rem",
    borderRadius: "0.5rem", fontSize: "0.875rem", outline: "none",
    background: inputBg, border: `1px solid ${border}`, color: textMain,
    transition: "border-color 0.15s, box-shadow 0.15s",
  };

  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}>
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative rounded-2xl p-6 w-full max-w-sm"
        style={{
          background: surface,
          border: `1px solid ${border}`,
          boxShadow: dark
            ? "0 20px 50px -10px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05)"
            : "0 20px 50px -10px rgba(0,0,0,0.2)",
          animation: "var(--animate-scale-in)",
        }}>

        {/* Icon */}
        <div className="flex items-center justify-center w-12 h-12 rounded-xl mb-4 mx-auto"
          style={{ background: accentBg }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={accentC} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>

        <h3 className="text-base font-semibold text-center mb-1" style={{ color: textMain }}>Promena lozinke</h3>
        <p className="text-xs text-center mb-5" style={{ color: textSub }}>Unesite trenutnu i novu lozinku</p>

        {success ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <p className="text-sm font-medium" style={{ color: "#22c55e" }}>Lozinka je uspešno promenjena!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {[
              { label: "Trenutna lozinka", val: currentPassword, set: setCurrentPassword, ph: "••••••••" },
              { label: "Nova lozinka",     val: newPassword,     set: setNewPassword,     ph: "Minimum 6 karaktera" },
              { label: "Potvrdi novu lozinku", val: confirmPassword, set: setConfirmPassword, ph: "••••••••" },
            ].map((field, i) => (
              <div key={i}>
                <label className="block text-xs font-medium mb-1" style={{ color: labelC }}>{field.label}</label>
                <input
                  type="password"
                  style={inputStyle}
                  placeholder={field.ph}
                  value={field.val}
                  onChange={e => field.set(e.target.value)}
                  disabled={loading}
                  onFocus={e  => { e.currentTarget.style.borderColor = accentC; e.currentTarget.style.boxShadow = `0 0 0 3px ${dark ? "rgba(59,130,246,0.2)" : "rgba(23,94,141,0.15)"}`; }}
                  onBlur={e   => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; }}
                  onKeyDown={i === 2 ? e => e.key === "Enter" && handleSubmit() : undefined}
                />
              </div>
            ))}

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                style={{ background: dark ? "#1e0a0a" : "#fef2f2", color: dark ? "#f87171" : "#dc2626", border: `1px solid ${dark ? "#4b1c1c" : "#fecaca"}` }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                {error}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button onClick={onClose} disabled={loading}
                className="flex-1 py-2 text-sm font-medium rounded-lg transition-colors"
                style={{ border: `1px solid ${border}`, color: textSub, background: "transparent" }}
                onMouseEnter={e => (e.currentTarget.style.background = dark ? "#374151" : "#f3f4f6")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                Odustani
              </button>
              <button onClick={handleSubmit} disabled={loading}
                className="flex-1 py-2 text-sm font-semibold rounded-lg text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: dark ? "#3b82f6" : "#175e8d" }}
                onMouseEnter={e => { if (!loading) (e.currentTarget.style.background = dark ? "#2563eb" : "#1e4d74"); }}
                onMouseLeave={e => { (e.currentTarget.style.background = dark ? "#3b82f6" : "#175e8d"); }}>
                {loading ? <><Spinner size={14} /> Čuvanje...</> : "Sačuvaj"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
