import { useNavigate } from "react-router-dom";
import { Button, ArrowLeft, Home } from "@tapizlabs/ui";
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
          <Button variant="secondary" className="flex-1" icon={<ArrowLeft size={14} />} onClick={() => navigate(-1)}>
            {t("notFound.back")}
          </Button>
          <Button variant="primary" className="flex-1" icon={<Home size={14} />} onClick={() => navigate(home, { replace: true })}>
            {t("notFound.home")}
          </Button>
        </>
      }
    />
  );
}
