import { Link } from "react-router-dom";
import { useNamespace } from '../../../../i18n/useNamespace';
import { PLANS } from "../../../plan/planData";

function CheckIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function PricingSection() {
  const { t } = useNamespace('landing');

  const translatedPlans = PLANS.map((plan) => {
    const key = plan.type as "starter" | "pro" | "institution";
    const pt = t(`landing.pricing.plans.${key}`, { returnObjects: true }) as {
      name: string; price: string; period?: string; badge?: string; description: string; features: string[]; cta: string;
    };
    return { ...plan, name: pt.name, price: pt.price, period: pt.period, badge: pt.badge, desc: pt.description, features: pt.features, cta: pt.cta };
  });

  return (
    <section id="pricing" style={{ background: "var(--color-ink-100)" }} className="pb-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">

        <div className="text-center mb-14">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#534AB7", background: "rgba(83,74,183,0.1)", border: "1px solid rgba(83,74,183,0.25)" }}
          >
            {t("landing.pricing.badge")}
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            {t("landing.pricing.headline")}
          </h2>
          <p className="text-sm mt-3 max-w-sm mx-auto" style={{ color: "var(--color-txt-3)" }}>
            {t("landing.pricing.description")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {translatedPlans.map((plan) => (
            <div
              key={plan.name}
              className="flex flex-col relative"
              style={{
                background: plan.highlighted
                  ? `color-mix(in srgb, var(--color-primary-300) 6%, var(--color-ink-200))`
                  : "var(--color-ink-200)",
                border: plan.highlighted
                  ? "1px solid color-mix(in srgb, var(--color-primary-300) 35%, transparent)"
                  : "1px solid var(--color-border)",
              }}
            >
              {plan.badge && (
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 text-[9px] font-black tracking-widest whitespace-nowrap"
                  style={{ background: plan.badgeColor ?? plan.accent, color: "#fff" }}
                >
                  {plan.badge}
                </div>
              )}

              <div className="p-7 flex flex-col flex-1">
                {/* Plan name */}
                <div
                  className="text-[10px] font-bold tracking-widest mb-3"
                  style={{ color: plan.accent }}
                >
                  {plan.name.toUpperCase()}
                </div>

                {/* Price */}
                <div className="mb-1">
                  <span
                    className="text-3xl font-black tracking-tight"
                    style={{ color: "var(--color-txt-1)" }}
                  >
                    {plan.price}
                  </span>
                </div>
                {plan.period && (
                  <div className="text-[11px] mb-4" style={{ color: "var(--color-txt-4)" }}>
                    {plan.period}
                  </div>
                )}

                {/* Divider */}
                <div className="my-4" style={{ borderTop: "1px solid var(--color-border)" }} />

                {/* Desc */}
                <p className="text-sm mb-5 leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                  {plan.desc}
                </p>

                {/* Features */}
                <ul className="flex flex-col gap-2.5 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm" style={{ color: "var(--color-txt-2)" }}>
                      <span className="shrink-0"><CheckIcon color={plan.highlighted ? "var(--color-primary-300)" : plan.accent} /></span>
                      {f}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <Link
                  to={plan.ctaLink}
                  className="mt-auto flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-bold transition-all duration-200"
                  style={
                    plan.highlighted
                      ? {
                          background: "var(--color-primary-300)",
                          color: "#000",
                          border: "1px solid var(--color-primary-300)",
                        }
                      : {
                          background: "transparent",
                          color: plan.accent,
                          border: `1px solid ${plan.accent}50`,
                        }
                  }
                  onMouseEnter={(e) => {
                    if (!plan.highlighted) {
                      (e.currentTarget as HTMLAnchorElement).style.background = `${plan.accent}12`;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!plan.highlighted) {
                      (e.currentTarget as HTMLAnchorElement).style.background = "transparent";
                    }
                  }}
                >
                  {plan.cta}
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>
            </div>
          ))}
        </div>

        <p className="text-center text-xs mt-8" style={{ color: "var(--color-txt-4)" }}>
          {t("landing.pricing.footer")}
        </p>
      </div>
    </section>
  );
}
