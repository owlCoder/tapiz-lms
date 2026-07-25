import { useTranslation } from "react-i18next";
import { BaseModal, CheckCircle } from "@tapizlabs/ui";
import { usePlanData } from "../models/planData";
import type { PlanDef } from "../models/planData";

interface Props {
  onClose: () => void;
}

function PlanCard({ plan }: { plan: PlanDef }) {
  const isContact = plan.type === "institution";
  return (
    <div
      className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl border p-5"
      style={{
        borderColor: plan.highlighted ? plan.accent : "var(--color-border)",
        borderTop: `2px solid ${plan.accent}`,
        background: plan.highlighted ? `color-mix(in srgb, ${plan.accent} 5%, var(--color-ink-200))` : "var(--color-ink-200)",
        flex: 1,
        minWidth: 0,
      }}
    >
      {plan.badge && (
        <div
          className="w-fit rounded-lg px-2 py-1 text-xs font-semibold"
          style={{
            color: plan.badgeColor ?? plan.accent,
            background: `color-mix(in srgb, ${plan.badgeColor ?? plan.accent} 12%, transparent)`,
            border: `1px solid color-mix(in srgb, ${plan.badgeColor ?? plan.accent} 30%, transparent)`,
          }}
        >
          {plan.badge}
        </div>
      )}
      <div>
        <div className="text-xs font-semibold text-txt-3">{plan.name}</div>
        <div className="font-display text-2xl font-bold text-txt-1 mt-0.5">{plan.price}</div>
        {plan.period && <div className="mt-0.5 text-xs text-txt-4">{plan.period}</div>}
      </div>
      <p className="text-xs-plus leading-relaxed text-txt-3">{plan.desc}</p>
      <ul className="flex flex-col gap-1.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-xs-plus text-txt-2">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={plan.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mt-px shrink-0">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {f}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-2">
        {isContact ? (
          <a
            href={plan.ctaLink}
            className="block rounded-lg border px-3 py-2 text-center text-xs font-semibold no-underline transition-colors hover:bg-ink-300 hover:text-txt-1"
            style={{ borderColor: plan.accent, color: plan.accent }}
          >
            {plan.cta}
          </a>
        ) : (
          <a
            href={plan.ctaLink}
            className="block rounded-lg border px-3 py-2 text-center text-xs font-semibold no-underline transition-opacity hover:opacity-80"
            style={{ background: plan.accent, borderColor: plan.accent, color: "var(--btn-primary-color)" }}
          >
            {plan.cta}
          </a>
        )}
      </div>
    </div>
  );
}

export function UpgradePlanDialog({ onClose }: Props) {
  const { t } = useTranslation("dashboard");
  const plans = usePlanData();

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("plan.dialog.title")}
      subtitle={t("plan.dialog.subtitle")}
      icon={<CheckCircle size={20} />}
      size="xl"
      xShown
    >
      <div className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row">
          {plans.map((plan) => (
            <PlanCard key={plan.type} plan={plan} />
          ))}
        </div>

        <div className="border-t border-border/55 pt-4 text-center text-xs text-txt-4">
          {t("plan.dialog.contact")}{" "}
          <a href="mailto:admin@example.com" className="text-primary-400 hover:text-primary-300 no-underline transition-colors">admin@example.com</a>
        </div>
      </div>
    </BaseModal>
  );
}
