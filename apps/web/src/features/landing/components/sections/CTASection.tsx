import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";

export function CTASection() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();

  return (
    <section className="lp-cta-section">
      <div className="lp-container">
        <article className="lp-cta-stage">
          <h2>{t("cta.title")}</h2>
          <p>{t("cta.description")}</p>
          <div className="lp-cta-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href={authTarget.secondaryHref} variant="ghost">{authTarget.secondaryLabel}</LandingButton>
          </div>
        </article>
      </div>
    </section>
  );
}
