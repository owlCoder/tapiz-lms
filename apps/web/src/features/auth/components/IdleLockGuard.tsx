// Full-screen lock overlay shown to privileged roles after inactivity (30 minutes by default;
// assistants choose their own period in Settings).
import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button, FormError, Lock, LogOut, NavSecurity, PasswordInput } from "@tapizlabs/ui";
import { useAuth } from "../hooks/useAuth";
import { useIdleLock } from "../hooks/useIdleLock";
import "./IdleLockGuard.css";

export function IdleLockGuard() {
  const { t } = useTranslation("auth");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { enabled, locked, unlock } = useIdleLock();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Reset the form whenever a new lock engages (adjust-state-during-render pattern).
  const [prevLocked, setPrevLocked] = useState(locked);
  if (prevLocked !== locked) {
    setPrevLocked(locked);
    if (locked) {
      setPassword("");
      setError(null);
    }
  }

  if (!enabled || !locked || !user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      await unlock(password);
    } catch {
      setError(t("idleLock.wrongPassword"));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return createPortal(
    <div className="idle-lock-overlay fixed inset-0 z-9999 isolate flex items-center justify-center overflow-hidden bg-ink-000/78 p-4 backdrop-blur-lg">
      <div aria-hidden="true" className="idle-lock-backdrop">
        <span className="idle-lock-backdrop__orb idle-lock-backdrop__orb--left" />
        <span className="idle-lock-backdrop__orb idle-lock-backdrop__orb--right" />
        <span className="idle-lock-backdrop__line idle-lock-backdrop__line--one" />
        <span className="idle-lock-backdrop__line idle-lock-backdrop__line--two" />
      </div>

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="idle-lock-title"
        className="idle-lock-card relative isolate w-full max-w-md overflow-hidden rounded-3xl border border-border/65 bg-ink-200/96 p-6 shadow-[0_28px_90px_rgba(0,0,0,0.38)] sm:p-7"
      >
        <div aria-hidden="true" className="idle-lock-card__atmosphere">
          <span className="idle-lock-card__scan" />
          <span className="idle-lock-card__corner idle-lock-card__corner--top" />
          <span className="idle-lock-card__corner idle-lock-card__corner--bottom" />
        </div>

        <div className="relative z-10">
          <header className="flex flex-col items-center text-center">
            <div className="idle-lock-emblem mb-3.5" aria-hidden="true">
              <span className="idle-lock-emblem__glow" />
              <span className="idle-lock-emblem__orbit idle-lock-emblem__orbit--outer">
                <span className="idle-lock-emblem__node" />
              </span>
              <span className="idle-lock-emblem__orbit idle-lock-emblem__orbit--inner">
                <span className="idle-lock-emblem__node" />
              </span>
              <span className="idle-lock-emblem__core">
                <span className="idle-lock-emblem__icon"><Lock size={24} /></span>
              </span>
              <span className="idle-lock-emblem__pulse" />
            </div>
            <h2 id="idle-lock-title" className="font-display text-lg font-semibold tracking-tight text-txt-1">
              {t("idleLock.title")}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-txt-3">
            {t("idleLock.subtitle", { name: `${user.firstName} ${user.lastName}` })}
            </p>
          </header>

          <form onSubmit={(e) => void handleSubmit(e)} className="idle-lock-form mt-6 space-y-3">
            <PasswordInput
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("idleLock.passwordPlaceholder")}
              revealLabel={t("idleLock.passwordPlaceholder")}
            />
            <FormError message={error ?? undefined} />
            <div className="flex gap-3">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-1/2"
                disabled={!password || busy}
                icon={<NavSecurity size={14} />}
              >
                {busy ? t("idleLock.unlocking") : t("idleLock.unlock")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="w-1/2"
                onClick={handleLogout}
                icon={<LogOut size={14} />}
              >
                {t("idleLock.logout")}
              </Button>
            </div>
          </form>
        </div>
      </section>
    </div>,
    document.body,
  );
}
