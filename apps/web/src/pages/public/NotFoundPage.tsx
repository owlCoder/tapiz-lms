import { useNavigate } from "react-router-dom";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { roleHome } from "../../utils/roleHome";
import { ErrorPageShell } from "./ErrorPageShell";

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { t } = useNamespace("misc");
  const { user, isAuthenticated } = useAuth();

  const home = isAuthenticated ? roleHome(user?.role) : "/";

  return (
    <ErrorPageShell
      code={t("notFound.code")}
      title={t("notFound.title")}
      subtitle={t("notFound.subtitle")}
      tag={t("notFound.tag")}
      actions={
        <>
          <button onClick={() => navigate(-1)} className="btn-secondary flex-1 text-xs py-2.5">
            ← {t("notFound.back")}
          </button>
          <button onClick={() => navigate(home, { replace: true })} className="btn-primary flex-1 text-xs py-2.5">
            {t("notFound.home")} →
          </button>
        </>
      }
    />
  );
}
