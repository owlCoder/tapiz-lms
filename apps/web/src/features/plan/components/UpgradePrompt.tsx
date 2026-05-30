import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { FeatureKey } from "../models/planConfig";
import { UpgradePlanDialog } from "./UpgradePlanDialog";

export function UpgradePrompt({ feature: _f }: { feature: FeatureKey }) {
  void _f;
  const { t } = useTranslation("dashboard");
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="border border-border bg-ink-200 px-6 py-10 flex flex-col items-center gap-4 text-center">
        <div className="grid size-10 shrink-0 place-items-center border border-border-hi bg-ink-300 text-txt-4">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <div>
          <div className="font-mono text-[11px] tracking-[.16em] text-txt-2 font-medium uppercase">{t("plan.upgradePrompt.title")}</div>
          <div className="mt-1.5 font-mono text-[11px] text-txt-4">{t("plan.upgradePrompt.subtitle")}</div>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="bg-primary-400 font-mono text-[11px] tracking-[.08em] uppercase px-4 py-2 text-ink-100 hover:bg-primary-300 transition-colors"
        >
          {t("plan.upgradePrompt.cta")}
        </button>
      </div>
      {open && <UpgradePlanDialog onClose={() => setOpen(false)} />}
    </>
  );
}
