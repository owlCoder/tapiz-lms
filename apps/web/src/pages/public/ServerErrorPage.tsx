import { useNavigate } from "react-router-dom";
import { Home, RefreshCw } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { roleHome } from "../../utils/roleHome";
import { ErrorPageShell } from "./ErrorPageShell";

/**
 * Shown on unexpected runtime/server failures. Framed as "a new version is
 * available" instead of a raw 500: after a deploy, stale chunks/contract
 * mismatches are the most common cause, and a reload fixes them.
 */
export default function ServerErrorPage() {
  const navigate = useNavigate();
  const { t } = useNamespace("misc");
  const { user, isAuthenticated } = useAuth();

  const home = isAuthenticated ? roleHome(user?.role) : "/";

  return (
    <ErrorPageShell
      icon={<RefreshCw size={26} />}
      title={t("serverError.title")}
      subtitle={t("serverError.subtitle")}
      tag={t("serverError.tag")}
      actions={
        <>
          <button onClick={() => navigate(home, { replace: true })} className="btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 text-xs py-2.5">
            <Home size={13} /> {t("serverError.home")}
          </button>
          <button onClick={() => window.location.reload()} className="btn-primary flex-1 inline-flex items-center justify-center gap-1.5 text-xs py-2.5">
            <RefreshCw size={13} /> {t("serverError.reload")}
          </button>
        </>
      }
    />
  );
}
