import React from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import type { PerTypeData } from "./types";

interface Props {
  subject: Subject | null;
  attendancePct: number | null;
  perTypeDataList: PerTypeData[];
}

/**
 * Compact at-a-glance summary for the selected subject, in the dashboard's terminal/brutalist
 * style. Sits above the tabbed content so the key status is visible without scrolling.
 */
export const DashboardBento = React.memo(function DashboardBento({
  subject,
  attendancePct,
  perTypeDataList,
}: Props) {
  const { t } = useNamespace("dashboard");

  const atRisk = perTypeDataList.filter((d) => !d.meetsRequirement).length;
  const pct = attendancePct ?? 0;
  const barColor = pct >= 80 ? "bg-primary-300" : pct >= 50 ? "bg-signal-400" : "bg-warn";

  return (
    <div className="grid grid-cols-1 border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 shadow-[0_1px_0_rgba(0,0,0,0.03)] sm:grid-cols-3">
      {/* Subject */}
      <div className="flex flex-col gap-1 border-b border-border bg-ink-300/45 p-4 sm:border-b-0 sm:border-r">
        <span className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("student.sections.subject")}</span>
        <span className="truncate text-sm font-semibold text-txt-1">{subject?.name ?? "—"}</span>
        {subject && (
          <span className="font-mono text-[9px] tracking-widest text-txt-3">
            {subject.code} · {subject.academicYear}
          </span>
        )}
      </div>

      {/* Attendance */}
      <div className="flex flex-col gap-1 border-b border-border p-4 sm:border-b-0 sm:border-r">
        <span className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("student.blocks.attendance")}</span>
        <span className="font-mono text-[22px] font-semibold leading-none text-primary-300">
          {attendancePct !== null ? `${attendancePct}%` : "-"}
        </span>
        <div className="mt-1 h-1 w-full bg-border">
          <div className={`h-1 transition-all duration-700 ${barColor}`} style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
      </div>

      {/* Status */}
      <div className="flex flex-col gap-1 bg-ink-300/25 p-4">
        <span className="font-mono text-[9.5px] tracking-[.18em] text-txt-3">{t("student.bento.status")}</span>
        {perTypeDataList.length === 0 ? (
          <span className="font-mono text-sm text-txt-3">—</span>
        ) : atRisk > 0 ? (
          <>
            <span className="font-mono text-[22px] font-semibold leading-none text-warn">{atRisk}</span>
            <span className="font-mono text-[9px] tracking-widest text-txt-3">{t("student.bento.atRisk")}</span>
          </>
        ) : (
          <>
            <span className="font-mono text-[22px] font-semibold leading-none text-good">✓</span>
            <span className="font-mono text-[9px] tracking-widest text-txt-3">{t("student.bento.allGood")}</span>
          </>
        )}
      </div>
    </div>
  );
});
