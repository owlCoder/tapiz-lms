import { useNavigate } from "react-router-dom";
import { Button, ArrowLeft, Home } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { roleHome } from "../../utils/roleHome";
import { ErrorPageShell } from "./ErrorPageShell";

export default function ForbiddenPage() {
  const navigate = useNavigate();
  const { t } = useNamespace("misc");
  const { user, isAuthenticated } = useAuth();

  const home = isAuthenticated ? roleHome(user?.role) : "/";

  return (
    <ErrorPageShell
      code={t("forbidden.code")}
      title={t("forbidden.title")}
      subtitle={t("forbidden.subtitle")}
      tag={t("forbidden.tag")}
      actions={
        <>
          <Button variant="secondary" className="flex-1" icon={<ArrowLeft size={14} />} onClick={() => navigate(-1)}>
            {t("forbidden.back")}
          </Button>
          <Button variant="primary" className="flex-1" icon={<Home size={14} />} onClick={() => navigate(home, { replace: true })}>
            {t("forbidden.home")}
          </Button>
        </>
      }
    />
  );
}
