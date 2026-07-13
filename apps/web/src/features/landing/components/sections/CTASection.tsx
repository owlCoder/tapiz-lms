import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { Eyebrow } from "../primitives/Eyebrow";
import { useAuthTarget } from "../../hooks/useAuthTarget";

export function CTASection() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const bullets = t("cta.bullets", { returnObjects: true }) as string[];

  return (
    <section className="lp-cta-section">
      <div className="lp-container">
        <article className="lp-cta-stage">
          <Eyebrow>{t("cta.eyebrow")}</Eyebrow>
          <h2>{t("cta.title")}</h2>
          <p>{t("cta.description")}</p>
          <div className="lp-cta-actions">
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
            <LandingButton href={authTarget.secondaryHref} variant="secondary">{authTarget.secondaryLabel}</LandingButton>
          </div>
          <ul className="lp-cta-bullets">
            {bullets.map((bullet) => (
              <li key={bullet}>
                <Check size={14} aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
