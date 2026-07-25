import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LmsAuthBackdrop } from "../LmsAuthBackdrop";

export default function LoginLeftPanel() {
  const { t } = useNamespace('auth');

  const chips = t("login.leftPanel.chips", { returnObjects: true }) as string[];
  const workflow = t("login.leftPanel.workflow", { returnObjects: true }) as Array<{ title: string; description: string }>;

  return (
    <div className="auth-aside hidden lg:flex lg:w-[46%] flex-col justify-between">
      <LmsAuthBackdrop />
      {/* Brand */}
      <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
        <EcosystemLogoMark variant="lms" size={38} tone="mono" className="text-txt-1" />
        <div>
          <div className="font-display text-[1.1875rem] font-bold tracking-tight text-txt-1">
            Tapiz LMS
          </div>
          <div className="mt-0.5 font-mono text-2xs font-semibold uppercase tracking-wider text-primary-300">
            A TAPIZ LABS PRODUCT
          </div>
        </div>
      </div>

      {/* Center pitch */}
      <div className="auth-login-pitch relative z-10 flex flex-1 flex-col justify-center px-10 pb-8 animate-scale-in animate-delay-100">
        <div className="auth-kicker mb-4 font-mono text-3xs font-bold uppercase tracking-[0.16em]">
          {t("login.leftPanel.kicker")}
        </div>
        <h1 className="m-0 mb-5 max-w-120 font-display text-[clamp(2.55rem,4vw,3.8rem)] font-bold leading-[0.93] tracking-[-0.055em] text-txt-1">
          {t("login.leftPanel.line1")}<br />
          {t("login.leftPanel.line2")}<br />
          <span className="auth-accent">{t("login.leftPanel.line3")}</span>
          {t("login.leftPanel.line4") && <><br />{t("login.leftPanel.line4")}</>}
        </h1>
        <p className="auth-subtitle mb-7 max-w-110 text-xs-plus leading-[1.65]">
          {t("login.leftPanel.subtitle")}
        </p>

        <div className="auth-lms-workflow grid max-w-120 grid-cols-3">
          {(Array.isArray(workflow) ? workflow : []).map((item, i) => (
            <div key={item.title} className="auth-lms-workflow-step">
              <span>{String(i + 1).padStart(2, "0")}</span>
              <div>
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(Array.isArray(chips) ? chips : []).map((f, i) => (
            <span key={i} className="auth-chip">{f}</span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="auth-aside-footer relative z-10 flex items-center justify-between px-10 py-3 animate-fade-in-up animate-delay-300">
        <span className="auth-footer-identity">
          <EcosystemLogoMark variant="lms" size={25} tone="mono" />
          <span><strong>Tapiz LMS</strong><small>{t("login.leftPanel.copyright")}</small></span>
        </span>
      </div>
    </div>
  );
}
