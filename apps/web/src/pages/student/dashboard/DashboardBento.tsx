import React from "react";
import { Activity, CheckCircle, WarningTriangle } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { PerTypeData } from "./types";

interface Props {
  attendancePct: number | null;
  perTypeDataList: PerTypeData[];
}

/**
 * Compact at-a-glance summary for the selected subject.
 * Sits above the tabbed content so the key status is visible without scrolling. The subject
 * itself is not repeated here: the subject picker directly above already shows it.
 */
export const DashboardBento = React.memo(function DashboardBento({
  attendancePct,
  perTypeDataList,
}: Props) {
  const { t } = useNamespace("dashboard");

  const atRisk = perTypeDataList.filter((d) => !d.meetsRequirement).length;
  const pct = attendancePct ?? 0;
  const barColor = pct >= 80 ? "bg-primary-300" : pct >= 50 ? "bg-signal-400" : "bg-warn";

  return (
    <div className="grid overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm md:grid-cols-2">
      <div className="border-b border-border p-5 md:border-b-0 md:border-r">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-txt-3">{t("student.blocks.attendance")}</span>
          <Activity size={15} className="text-primary-300" />
        </div>
        <span className="text-3xl font-semibold leading-none text-txt-1">
          {attendancePct !== null ? `${attendancePct}%` : "-"}
        </span>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink-400">
          <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-txt-3">{t("student.bento.status")}</span>
          {atRisk > 0 ? <WarningTriangle size={15} className="text-warn" /> : <CheckCircle size={15} className="text-good" />}
        </div>
        {perTypeDataList.length === 0 ? (
          <span className="text-3xl font-semibold leading-none text-txt-3">-</span>
        ) : atRisk > 0 ? (
          <>
            <span className="text-3xl font-semibold leading-none text-warn">{atRisk}</span>
            <span className="mt-1 block text-xs font-semibold text-txt-3">{t("student.bento.atRisk")}</span>
          </>
        ) : (
          <>
            <span className="text-3xl font-semibold leading-none text-good">✓</span>
            <span className="mt-1 block text-xs font-semibold text-txt-3">{t("student.bento.allGood")}</span>
          </>
        )}
      </div>
    </div>
  );
});
