// Full-screen lock overlay shown to privileged roles after 5 minutes of inactivity.
import { FormEvent, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button, FormError, Lock, LogOut, NavSecurity } from "@tapizlabs/ui";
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
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-ink-100/80 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-sm p-6" style={{ animation: "var(--animate-fade-in-up)" }}>
        <div className="mb-4 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-300/10 text-primary-300">
            <Lock size={22} />
          </div>
          <p className="text-base font-semibold text-txt-1">{t("idleLock.title")}</p>
          <p className="mt-1 text-sm text-txt-3">
            {t("idleLock.subtitle", { name: `${user.firstName} ${user.lastName}` })}
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <input
            autoFocus
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("idleLock.passwordPlaceholder")}
            className="input-field w-full"
          />
          <FormError message={error ?? undefined} />
          <Button type="submit" variant="primary" disabled={!password || busy} icon={<NavSecurity size={14} />} className="w-full">
            {busy ? t("idleLock.unlocking") : t("idleLock.unlock")}
          </Button>
        </form>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 flex w-full items-center justify-center gap-1.5 text-center text-xs font-medium text-txt-3 transition-colors hover:text-txt-1"
        >
          <LogOut size={13} /> {t("idleLock.logout")}
        </button>
      </div>
    </div>,
    document.body,
  );
}
