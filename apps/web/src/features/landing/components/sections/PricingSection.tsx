import type { CSSProperties } from "react";
import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { usePlanData } from "../../../plan/models/planData";
import { useRevealOnView } from "../../hooks/useRevealOnView";
import { SectionHeader } from "../primitives/SectionHeader";
import { LandingButton } from "../primitives/LandingButton";
import { HandDrawnMark } from "../primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";

export function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();
  const { ref, isVisible } = useRevealOnView<HTMLDivElement>();

  return (
    <section id="pricing" className="lp-section lp-pricing-section">
      <HandDrawnMark variant="underline" className="lp-section-mark lp-pricing-mark" rotation={5} />
      <ThematicBgGlyphs sectionClass="lp-pricing" />
      <div className="lp-container">
        <SectionHeader eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} align="center" />
        <div ref={ref} className={`lp-pricing-grid${isVisible ? " lp-reveal-visible" : ""}`}>
          {plans.map((plan, index) => (
            <article
              key={plan.type}
              className={`lp-price-card lp-reveal-stagger ${plan.highlighted ? "is-highlighted" : ""}`}
              style={{ "--reveal-index": index } as CSSProperties}
            >
              {plan.badge && <span className="lp-price-badge">{plan.badge}</span>}
              <span className="lp-price-name">{plan.name}</span>
              <h3>{plan.price}</h3>
              {plan.period && <p className="lp-price-period">{plan.period}</p>}
              <p className="lp-price-desc">{plan.desc}</p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={14} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              <LandingButton href={plan.ctaLink} variant={plan.highlighted ? "primary" : "secondary"} className="lp-full-button">
                {plan.cta}
              </LandingButton>
            </article>
          ))}
        </div>
        <p className="lp-pricing-note">* {t("pricing.footer")}</p>
      </div>
    </section>
  );
}
