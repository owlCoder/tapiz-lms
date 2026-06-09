import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { usePlanData } from "../../../plan/models/planData";
import { SectionHeader } from "../primitives/SectionHeader";
import { LandingButton } from "../primitives/LandingButton";

export function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();

  return (
    <section id="pricing" className="lp-section lp-pricing-section">
      <div className="lp-section-number" aria-hidden="true">03</div>
      <div className="lp-container">
        <SectionHeader eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} align="center" />
        <div className="lp-pricing-grid">
          {plans.map((plan) => (
            <article key={plan.type} className={`lp-price-card ${plan.highlighted ? "is-highlighted" : ""}`}>
              {plan.badge && <span className="lp-price-badge">{plan.badge}</span>}
              <small>{plan.name}</small>
              <h3>{plan.price}</h3>
              {plan.period && <p className="lp-price-period">{plan.period}</p>}
              <p>{plan.desc}</p>
              <ul>
                {plan.features.map((feature) => <li key={feature}><Check size={14} />{feature}</li>)}
              </ul>
              <LandingButton href={plan.ctaLink} variant={plan.highlighted ? "primary" : "secondary"} className="lp-full-button">{plan.cta}</LandingButton>
            </article>
          ))}
        </div>
        <p className="lp-pricing-note">{t("pricing.footer")}</p>
      </div>
    </section>
  );
}
