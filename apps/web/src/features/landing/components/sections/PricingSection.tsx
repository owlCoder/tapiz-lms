import { Link } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ArrowRight, Check } from "@tapizlabs/ui";
import { usePlanData } from "../../../plan/models/planData";

export function PricingSection() {
  const { t } = useNamespace("landing");
  const translatedPlans = usePlanData();

  return (
    <section id="pricing" className="landing-section px-4 py-16 sm:px-6 sm:py-24">
      <div className="landing-container">
        <div className="mb-14 text-center">
          <span className="landing-eyebrow mb-3">{t("pricing.badge")}</span>
          <h2 className="landing-headline text-[clamp(2rem,4.2vw,3.6rem)]">
            {t("pricing.headline")}
          </h2>
          <p className="landing-copy mx-auto mt-4 max-w-2xl text-base">
            {t("pricing.description")}
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
          {translatedPlans.map((plan) => (
            <div key={plan.name} className={plan.highlighted ? "brutal-card brutal-card-accent relative flex flex-col border-[color:var(--landing-text)]" : "brutal-card relative flex flex-col"}>
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[color:var(--landing-text)] bg-[color:var(--landing-signal)] px-3 py-1 text-[9px] font-black uppercase tracking-widest text-[color:var(--color-ink-000)]">
                  {plan.badge}
                </div>
              )}

              <div className="flex flex-1 flex-col p-7">
                <div className="mb-3 text-[10px] font-black uppercase tracking-widest text-[color:var(--landing-accent)]">
                  {plan.name}
                </div>

                <div className="mb-1">
                  <span className="text-3xl font-black tracking-tight text-[color:var(--landing-text)]">{plan.price}</span>
                </div>
                {plan.period && <div className="mb-4 text-[11px] text-[color:var(--landing-subtle)]">{plan.period}</div>}

                <div className="my-4 border-t border-[color:var(--landing-border)]" />

                <p className="mb-5 text-sm leading-relaxed text-[color:var(--landing-muted)]">{plan.desc}</p>

                <ul className="mb-8 flex flex-1 flex-col gap-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm font-medium text-[color:var(--landing-muted)]">
                      <span className="shrink-0 text-[color:var(--landing-accent)]">
                        <Check size={14} />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>

                <Link to={plan.ctaLink} className={plan.highlighted ? "landing-btn-primary mt-auto" : "landing-btn-secondary mt-auto"}>
                  {plan.cta}
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-[color:var(--landing-subtle)]">{t("pricing.footer")}</p>
      </div>
    </section>
  );
}
