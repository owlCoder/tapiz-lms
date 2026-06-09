import { Check, Server } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Eyebrow } from "../primitives/Eyebrow";
import { LandingButton } from "../primitives/LandingButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";

export function CTA() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const pillars = t("ctaScale.pillars", { returnObjects: true }) as string[];

  return (
    <section className="lp-cta-section lp-cta-scale-section">
      <div className="lp-container">
        <article className="lp-cta-stage lp-cta-scale-stage">
          <div className="lp-cta-stage-icon"><Server size={20} /></div>
          <Eyebrow>{t("ctaScale.eyebrow")}</Eyebrow>
          <h2>{t("ctaScale.title")}</h2>
          <p>{t("ctaScale.description")}</p>
          <div className="lp-cta-scale-points">
            {pillars.map((pillar) => <span key={pillar}><Check size={14} />{pillar}</span>)}
          </div>
          <div className="lp-cta-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href={authTarget.secondaryHref} variant="secondary">{authTarget.secondaryLabel}</LandingButton>
          </div>
        </article>
      </div>
    </section>
  );
}
