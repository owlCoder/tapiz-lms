import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { usePlanData } from "../../../plan/models/planData";
import { SectionHeader } from "../primitives/SectionHeader";
import { LandingButton } from "../primitives/LandingButton";
import { PlanCalculator } from "./PlanCalculator";

export function PricingSection() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();

  return (
    <section id="pricing" className="lp-section lp-pricing-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("pricing.badge")} title={t("pricing.headline")} description={t("pricing.description")} align="center" />
        <div className="lp-calc-section">
          <SectionHeader
            eyebrow={t("pricing.calculator.badge")}
            title={t("pricing.calculator.headline")}
            description={t("pricing.calculator.description")}
            align="center"
          />
          <PlanCalculator />
        </div>
        <div className="lp-pricing-grid">
          {plans.map((plan) => (
            <article key={plan.type} className={`lp-price-card ${plan.highlighted ? "is-highlighted" : ""}`}>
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
        <p className="lp-pricing-note">{t("pricing.footer")}</p>
      </div>
    </section>
  );
}
