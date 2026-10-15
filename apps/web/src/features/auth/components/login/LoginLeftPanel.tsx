import { useNamespace } from "../../../../i18n/useNamespace";
import { AuthAsideShell, AuthFlowScene, type AuthFlowStep } from "../aside";

export default function LoginLeftPanel() {
  const { t } = useNamespace("auth");
  const steps = t("login.leftPanel.workflow", { returnObjects: true }) as AuthFlowStep[];

  return (
    <AuthAsideShell copyright={t("login.leftPanel.copyright")}>
      <span className="auth-aside-v2-eyebrow auth-aside-v2-reveal">{t("login.leftPanel.kicker")}</span>

      <h1 className="auth-aside-v2-headline auth-aside-v2-reveal">
        {t("login.leftPanel.line1")}{" "}
        <em>{t("login.leftPanel.line2")}</em>
        <span className="auth-aside-v2-headline-sub">{t("login.leftPanel.line3")}</span>
      </h1>

      <p className="auth-aside-v2-lede auth-aside-v2-reveal">{t("login.leftPanel.subtitle")}</p>

      {Array.isArray(steps) && steps.length > 0 && <AuthFlowScene steps={steps} />}
    </AuthAsideShell>
  );
}
