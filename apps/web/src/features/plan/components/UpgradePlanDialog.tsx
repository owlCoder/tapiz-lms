import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { X } from "../../../shared/components/icons";
import { usePlanData } from "../models/planData";
import type { PlanDef } from "../models/planData";

interface Props {
  onClose: () => void;
}

function PlanCard({ plan }: { plan: PlanDef }) {
  const isContact = plan.type === "institution";
  return (
    <div
      className="flex flex-col gap-3 p-5 border"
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
          className="font-mono text-[9px] tracking-[.2em] uppercase px-2 py-0.5 font-bold w-fit"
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
        <div className="font-mono text-[10px] tracking-[.15em] uppercase text-txt-4">{plan.name}</div>
        <div className="font-display text-2xl font-bold text-txt-1 mt-0.5">{plan.price}</div>
        {plan.period && <div className="font-mono text-[10px] text-txt-4 mt-0.5">{plan.period}</div>}
      </div>
      <p className="font-mono text-[11px] text-txt-3 leading-relaxed">{plan.desc}</p>
      <ul className="flex flex-col gap-1.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-[12px] text-txt-2">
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
            className="block text-center border font-mono text-[11px] tracking-[.08em] uppercase px-3 py-2 no-underline hover:text-txt-1 transition-colors"
            style={{ borderColor: plan.accent, color: plan.accent }}
          >
            {plan.cta}
          </a>
        ) : (
          <a
            href={plan.ctaLink}
            className="block text-center border font-mono text-[11px] tracking-[.08em] uppercase px-3 py-2 no-underline hover:opacity-80 transition-opacity"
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

  return createPortal(
    <div
      className="fixed inset-0 z-300 flex items-center justify-center px-4"
      style={{ background: "rgba(5,6,8,0.5)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl"
        style={{
          background: "var(--color-ink-100)",
          border: "1px solid var(--color-border-hi)",
          animation: "var(--animate-scale-in)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <div className="font-display text-base font-semibold text-txt-1">{t("plan.dialog.title")}</div>
            <div className="font-mono text-[11px] text-txt-4 mt-0.5">{t("plan.dialog.subtitle")}</div>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-7 h-7 text-txt-4 hover:text-txt-1 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Plans grid */}
        <div className="flex flex-col sm:flex-row gap-4 p-6">
          {plans.map((plan) => (
            <PlanCard key={plan.type} plan={plan} />
          ))}
        </div>

        <div className="px-6 pb-4 font-mono text-[10px] text-txt-4 text-center">
          {t("plan.dialog.contact")}{" "}
          <a href="mailto:admin@example.com" className="text-primary-400 hover:text-primary-300 no-underline">admin@example.com</a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
