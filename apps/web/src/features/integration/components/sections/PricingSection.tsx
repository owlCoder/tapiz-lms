import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { StatGrid } from "../primitives/StatGrid";
import { IntegrationCta } from "../primitives/IntegrationCta";

type Plan = { name: string; price: string; period: string; description: string; features: string[]; badge?: string };
type Stat = { value: string; label: string };
type ProcurementStep = { title: string; body: string };

export function PricingSection() {
  const { t } = useNamespace("integration");
  const plans: Plan[] = [
    t("pricing.plans.starter", { returnObjects: true }) as Plan,
    t("pricing.plans.pro", { returnObjects: true }) as Plan,
    t("pricing.plans.campus", { returnObjects: true }) as Plan,
  ];
  const contextStats = t("pricing.contextStats", { returnObjects: true }) as Stat[];
  const procurementSteps = t("pricing.procurementSteps", { returnObjects: true }) as ProcurementStep[];

  return (
    <article className="lp-integration-panel">
      <SectionHeader eyebrow={t("pricing.pill")} title={t("pricing.title")} description={t("pricing.description")} align="center" />

      <div className="lp-pricing-grid">
        {plans.map((plan) => (
          <article key={plan.name} className={`lp-price-card ${plan.badge ? "is-highlighted" : ""}`}>
            {plan.badge && <span className="lp-price-badge">{plan.badge}</span>}
            <span className="lp-price-name">{plan.name}</span>
            <h3>{plan.price}</h3>
            <p className="lp-price-period">{plan.period}</p>
            <p className="lp-price-desc">{plan.description}</p>
            <ul>
              {plan.features.map((feature) => (
                <li key={feature}>
                  <Check size={14} aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="lp-integration-footnote">{t("pricing.footer")}</p>

      <h2>{t("pricing.contextTitle")}</h2>
      <StatGrid stats={contextStats} />
      <p className="lp-integration-footnote">{t("pricing.contextFootnote")}</p>

      <h2>{t("pricing.procurementTitle")}</h2>
      <p className="lp-integration-footnote">{t("pricing.procurementIntro")}</p>
      <ol className="lp-integration-steps">
        {procurementSteps.map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong> — {step.body}
          </li>
        ))}
      </ol>
      <p className="lp-integration-footnote">{t("pricing.procurementFootnote")}</p>

      <IntegrationCta
        title={t("pricing.cta.title")}
        description={t("pricing.cta.description")}
        buttonLabel={t("pricing.cta.buttonLabel")}
        href={t("pricing.cta.href")}
      />
    </article>
  );
}
