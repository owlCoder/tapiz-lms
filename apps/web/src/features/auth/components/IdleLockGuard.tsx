// Full-screen lock overlay shown to privileged roles after 5 minutes of inactivity.
import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button, FormError, Lock, LogOut, NavSecurity, PasswordInput } from "@tapizlabs/ui";
import { useAuth } from "../hooks/useAuth";
import { useIdleLock } from "../hooks/useIdleLock";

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
    <div className="fixed inset-0 z-9999 isolate flex items-center justify-center overflow-hidden bg-ink-000/78 p-4 backdrop-blur-lg">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-primary-300/7 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-signal-400/5 blur-3xl" />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="idle-lock-title"
        className="relative isolate w-full max-w-md overflow-hidden rounded-3xl border border-border/65 bg-ink-200/96 p-7 shadow-[0_28px_90px_rgba(0,0,0,0.38)] sm:p-8"
        style={{ animation: "var(--animate-fade-in-up)" }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
          <Lock className="absolute -right-8 -top-9 h-36 w-36 rotate-12 opacity-[0.065]" />
          <Lock className="absolute -bottom-10 -left-8 h-28 w-28 -rotate-12 opacity-[0.04]" />
          <div className="absolute -right-16 top-4 h-48 w-48 rounded-full bg-primary-300/7 blur-3xl" />
        </div>

        <div className="relative z-10">
          <header className="flex flex-col items-center text-center">
            <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/10 text-primary-300 shadow-sm">
              <Lock size={27} />
            </span>
            <h2 id="idle-lock-title" className="font-display text-xl font-semibold tracking-tight text-txt-1">
              {t("idleLock.title")}
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-txt-3">
            {t("idleLock.subtitle", { name: `${user.firstName} ${user.lastName}` })}
            </p>
          </header>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-3">
            <PasswordInput
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("idleLock.passwordPlaceholder")}
              revealLabel={t("idleLock.passwordPlaceholder")}
              className="h-12 overflow-hidden rounded-xl border-border-hi/70 bg-ink-100/65 shadow-sm"
            />
            <FormError message={error ?? undefined} />
            <Button
              type="submit"
              variant="primary"
              disabled={!password || busy}
              icon={<NavSecurity size={14} />}
              className="h-11 w-full rounded-xl"
            >
              {busy ? t("idleLock.unlocking") : t("idleLock.unlock")}
            </Button>
          </form>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-center text-xs font-semibold text-txt-3 transition-colors hover:bg-ink-300/60 hover:text-txt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/50"
          >
            <LogOut size={14} /> {t("idleLock.logout")}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
