import { useNavigate } from "react-router-dom";
import { Button, Home, RefreshCw } from "@tapizlabs/ui";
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
          <Button variant="secondary" className="flex-1" icon={<Home size={14} />} onClick={() => navigate(home, { replace: true })}>
            {t("serverError.home")}
          </Button>
          <Button variant="primary" className="flex-1" icon={<RefreshCw size={14} />} onClick={() => window.location.reload()}>
            {t("serverError.reload")}
          </Button>
        </>
      }
    />
  );
}
