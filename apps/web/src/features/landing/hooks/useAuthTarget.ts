import { useAuth } from "../../auth";
import { useNamespace } from "../../../i18n/useNamespace";
import { roleHome } from "../../../utils/roleHome";

type AuthTarget = {
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export function useAuthTarget(): AuthTarget {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated } = useAuth();
  const dashboardHref = roleHome(user?.role);

  return {
    primaryHref: isAuthenticated ? dashboardHref : "/register",
    primaryLabel: isAuthenticated ? t("hero.goToDashboard") : t("hero.createAccount"),
    secondaryHref: isAuthenticated ? dashboardHref : "/login",
    secondaryLabel: isAuthenticated ? t("navbar.dashboard") : t("hero.haveAccount"),
  };
}
