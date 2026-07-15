// Fallback for the app-level ErrorBoundary: frames a runtime crash as "a new
// version is available" (post-deploy stale chunks are the most common cause).
// Deliberately router/auth-free — after a crash those contexts may be gone,
// so navigation goes through window.location.
import { useTranslation } from "react-i18next";
import { Home, RefreshCw } from "@tapizlabs/ui";
import { ErrorPageShell } from "../pages/public/ErrorPageShell";

export function AppErrorFallback() {
  const { t } = useTranslation("misc");

  return (
    <ErrorPageShell
      icon={<RefreshCw size={26} />}
      title={t("serverError.title", "Dostupna je nova verzija")}
      subtitle={t("serverError.subtitle", "Tapiz LMS je ažuriran u pozadini. Osvežite stranicu da biste učitali najnoviju verziju.")}
      tag={t("serverError.tag", "Update_available")}
      actions={
        <>
          <button onClick={() => { window.location.href = "/"; }} className="btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 text-xs py-2.5">
            <Home size={13} /> {t("serverError.home", "Početna")}
          </button>
          <button onClick={() => window.location.reload()} className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 text-xs py-2.5">
            <RefreshCw size={13} /> {t("serverError.reload", "Osveži stranicu")}
          </button>
        </>
      }
    />
  );
}
