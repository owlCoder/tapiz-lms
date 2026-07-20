import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { Eyebrow } from "../primitives/Eyebrow";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { useRevealOnView } from "../../hooks/useRevealOnView";

export function CTASection() {
  const { t } = useNamespace("landing");
  const authTarget = useAuthTarget();
  const bullets = t("cta.bullets", { returnObjects: true }) as string[];
  const isAuthenticated = authTarget.primaryHref === authTarget.secondaryHref;
  const secondaryAction = isAuthenticated
    ? { href: "/integration", label: t("hero.ctaIntegration") }
    : { href: authTarget.secondaryHref, label: authTarget.secondaryLabel };
  const { ref, isVisible } = useRevealOnView<HTMLElement>();

  return (
    <section className="lp-cta-section">
      <div className="lp-container">
        <article ref={ref} className={`lp-cta-stage lp-reveal${isVisible ? " lp-reveal-visible" : ""}`}>
          <div className="lp-cta-copy">
            <Eyebrow>{t("cta.eyebrow")}</Eyebrow>
            <h2>{t("cta.title")}</h2>
            <p>{t("cta.description")}</p>
          </div>
          <div className="lp-cta-convert">
            <div className="lp-cta-actions">
              <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
              <LandingButton href={secondaryAction.href} variant="ghost">{secondaryAction.label}</LandingButton>
            </div>
            <ul className="lp-cta-bullets">
              {bullets.map((bullet) => (
                <li key={bullet}>
                  <Check size={16} aria-hidden="true" />
                  {bullet}
                </li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    </section>
  );
}
