import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CreditCard } from "@tapizlabs/ui";
import { usePlan } from "../hooks/usePlan";
import { PLAN_ACCENTS } from "../models/planConfig";
import { usePlanData } from "../models/planData";
import { useAuth } from "../../auth/hooks/useAuth";
import { UpgradePlanDialog } from "./UpgradePlanDialog";

function CheckIcon({ color }: { color: string }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export function PlanStatusCard() {
  const { t } = useTranslation("dashboard");
  const { plan, isStarter, licenseSnapshot } = usePlan();
  const { user } = useAuth();
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const planDefs = usePlanData();
  const accent = PLAN_ACCENTS[plan] ?? "var(--color-primary-300)";
  const resolvedExpiry = licenseSnapshot?.licenseExpiresAt ?? user?.planExpiresAt ?? null;
  const planExpiresAt = resolvedExpiry ? new Date(resolvedExpiry) : null;
  const hasPlanExpiry = !!(planExpiresAt && !Number.isNaN(planExpiresAt.getTime()));
  const graceUntil = licenseSnapshot?.graceUntil ? new Date(licenseSnapshot.graceUntil) : null;
  const hasGraceUntil = !!(graceUntil && !Number.isNaN(graceUntil.getTime()));

  const activePlan = planDefs.find((entry) => entry.type === plan);
  const canSeePrice = user?.role === "faculty_manager" || user?.role === "super_admin";
  const planName = activePlan?.name ?? plan;
  const price = activePlan?.price ?? "";
  const period = activePlan?.period;
  const desc = activePlan?.desc ?? "";
  const features = activePlan?.features ?? [];

  return (
    <>
    {showUpgradeDialog && <UpgradePlanDialog onClose={() => setShowUpgradeDialog(false)} />}
    <div className="flex flex-col overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div
            className="rounded-full text-[11px] px-2.5 py-0.5 font-semibold"
            style={{
              color: accent,
              background: `color-mix(in srgb, ${accent} 12%, transparent)`,
              border: `1px solid color-mix(in srgb, ${accent} 30%, transparent)`,
            }}
          >
            {planName}
          </div>
          <div className="font-display text-sm font-semibold text-txt-1">{t("plan.statusTitle")}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-good tz-pulse shrink-0" />
          <span className="text-[11px] font-semibold text-good">{t("plan.active")}</span>
        </div>
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
        {/* Left - plan info */}
        <div className="relative isolate overflow-hidden px-5 py-4 border-b sm:border-b-0 sm:border-r border-border flex flex-col gap-3">
          {/* Mini decorative doodle bleeding off the bottom-right corner - low-alpha,
              clipped to the pane, behind the content (Android dashboard-card parity). */}
          <CreditCard
            size={96}
            className="pointer-events-none absolute -bottom-4 -right-4 -z-10 -rotate-12 text-primary-300/10"
          />
          <div>
            <div className="text-[11px] font-semibold text-txt-4 mb-1">{t("plan.planLabel")}</div>
            <div className="font-display text-[22px] font-bold leading-none text-txt-1">{planName}</div>
            {canSeePrice && (
              <div className="mt-2">
                <div className="text-[13px] font-medium text-txt-2">{price}</div>
                {period && (
                  <div className="text-[11px] text-txt-4 mt-1">{period}</div>
                )}
              </div>
            )}
          </div>
          <p className="text-[12px] text-txt-3 leading-relaxed">{desc}</p>
          {isStarter && (
            <button
              onClick={() => setShowUpgradeDialog(true)}
              className="inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 border border-border text-txt-3 hover:text-txt-1 hover:border-primary-300 transition-colors text-[11px] font-semibold self-start"
            >
              {t("plan.upgradeBtn")}
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          )}
          {!isStarter && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-txt-2">
                <ClockIcon className="shrink-0 text-signal-400" />
                <span>
                  {hasPlanExpiry ? `${t("plan.expiryDate", "Istek")}: ${planExpiresAt?.toLocaleDateString()}` : t("plan.expiry")}
                </span>
              </div>
              {hasGraceUntil && (
                <div className="flex items-center gap-2 text-[11px] font-semibold text-primary-300">
                  <ClockIcon className="shrink-0" />
                  <span>{t("plan.graceUntil", "Grace until")}: {graceUntil?.toLocaleDateString()}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right - features */}
        <div className="px-5 py-4 flex flex-col gap-2">
          <div className="text-[11px] font-semibold text-txt-4 mb-1">{t("plan.featuresLabel")}</div>
          {Array.isArray(features) && features.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-[12px] text-txt-2">
                  {/* Feature checks follow the active skin (tint chip already does); the
                      hardcoded per-plan accent stays only on the plan badge identity. */}
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-tint-lavender"><CheckIcon color="var(--color-primary-300)" /></span>
                  {f}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] leading-relaxed text-txt-4">{t("plan.allStandardFeatures")}</p>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
