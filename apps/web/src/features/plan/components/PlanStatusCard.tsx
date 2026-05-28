import { useState } from "react";
import { useTranslation } from "react-i18next";
import { usePlan } from "../hooks/usePlan";
import { PLAN_ACCENTS } from "../models/planConfig";
import { useAuth } from "../../auth/hooks/useAuth";
import { UpgradePlanDialog } from "./UpgradePlanDialog";

function CheckIcon({ color }: { color: string }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function PlanStatusCard() {
  const { t } = useTranslation("dashboard");
  const { plan, isPro, isStarter } = usePlan();
  const { user } = useAuth();
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const accent = PLAN_ACCENTS[plan] ?? "var(--color-primary-300)";
  const planExpiresAt = user?.planExpiresAt ? new Date(user.planExpiresAt) : null;
  const hasPlanExpiry = !!(planExpiresAt && !Number.isNaN(planExpiresAt.getTime()));

  const price    = t(`plan.${plan}.price`);
  const period   = t(`plan.${plan}.period`);
  const desc     = t(`plan.${plan}.desc`);
  const features = t(`plan.${plan}.features`, { returnObjects: true }) as string[];

  return (
    <>
    {showUpgradeDialog && <UpgradePlanDialog onClose={() => setShowUpgradeDialog(false)} />}
    <div
      className="border border-border bg-ink-200 flex flex-col"
      style={{ borderLeft: `3px solid ${accent}` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div
            className="font-mono text-[9px] tracking-[.2em] uppercase px-2 py-0.5 font-bold"
            style={{
              color: accent,
              background: `color-mix(in srgb, ${accent} 12%, transparent)`,
              border: `1px solid color-mix(in srgb, ${accent} 30%, transparent)`,
            }}
          >
            {t(`plan.${plan}.badge`)}
          </div>
          <div className="font-display text-sm font-semibold text-txt-1">{t("plan.statusTitle")}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-good tz-pulse shrink-0" />
          <span className="font-mono text-[10px] text-good tracking-[.06em]">{t("plan.active")}</span>
        </div>
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
        {/* Left — plan info */}
        <div className="px-5 py-4 border-b sm:border-b-0 sm:border-r border-border flex flex-col gap-3">
          <div>
            <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-4 mb-1">{t("plan.planLabel")}</div>
            <div className="font-display text-[22px] font-bold leading-none text-txt-1">{price}</div>
            {period && (
              <div className="font-mono text-[10px] text-txt-4 mt-1">{period}</div>
            )}
          </div>
          <p className="font-mono text-[11px] text-txt-3 leading-relaxed">{desc}</p>
          {isStarter && (
            <button
              onClick={() => setShowUpgradeDialog(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border text-txt-3 hover:text-txt-1 hover:border-primary-300 transition-colors font-mono text-[10px] tracking-[.08em] uppercase self-start"
            >
              {t("plan.upgradeBtn")}
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          )}
          {isPro && (
            <div className="font-mono text-[9.5px] tracking-[.12em] text-txt-4 flex items-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-signal-400">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              {hasPlanExpiry ? `${t("plan.expiryDate", "Istek")}: ${planExpiresAt?.toLocaleDateString()}` : t("plan.expiry")}
            </div>
          )}
        </div>

        {/* Right — features */}
        <div className="px-5 py-4 flex flex-col gap-2">
          <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-4 mb-1">{t("plan.featuresLabel")}</div>
          <ul className="flex flex-col gap-2">
            {Array.isArray(features) && features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-[12px] text-txt-2">
                <span className="shrink-0"><CheckIcon color={accent} /></span>
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
    </>
  );
}
