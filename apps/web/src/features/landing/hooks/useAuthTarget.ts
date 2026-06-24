import { useAuth } from "../../auth";
import { useNamespace } from "../../../i18n/useNamespace";

type AuthTarget = {
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export function useAuthTarget(): AuthTarget {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  return {
    primaryHref: isAuthenticated ? dashboardHref : "/register",
    primaryLabel: isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount"),
    secondaryHref: isAuthenticated ? dashboardHref : "/login",
    secondaryLabel: isAuthenticated ? t("navbar.dashboard") : t("hero.haveAccount"),
  };
}
