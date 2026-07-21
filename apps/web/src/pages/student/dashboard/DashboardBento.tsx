import React from "react";
import { Activity, BookOpen, CheckCircle, WarningTriangle } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import type { PerTypeData } from "./types";

interface Props {
  subject: Subject | null;
  attendancePct: number | null;
  perTypeDataList: PerTypeData[];
}

/**
 * Compact at-a-glance summary for the selected subject.
 * Sits above the tabbed content so the key status is visible without scrolling.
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
    <div className="grid overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm md:grid-cols-[minmax(0,1.5fr)_minmax(150px,0.75fr)_minmax(150px,0.75fr)]">
      <div className="flex min-w-0 items-center gap-4 border-b border-border bg-ink-300/40 p-5 md:border-b-0 md:border-r">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary-300/20 bg-primary-300/10 text-primary-300">
          <BookOpen size={20} />
        </span>
        <div className="min-w-0">
          <span className="text-[11px] font-semibold text-txt-4">{t("student.sections.subject")}</span>
          <p className="mt-1 truncate text-base font-semibold text-txt-1">{subject?.name ?? "-"}</p>
          {subject ? (
            <span className="mt-1 inline-flex rounded-md border border-border bg-ink-200 px-2 py-0.5 text-[11px] font-medium text-txt-3">
              {subject.code} · {subject.academicYear}
            </span>
          ) : null}
        </div>
      </div>

      <div className="border-b border-border p-5 md:border-b-0 md:border-r">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-txt-3">{t("student.blocks.attendance")}</span>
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
          <span className="text-[11px] font-semibold text-txt-3">{t("student.bento.status")}</span>
          {atRisk > 0 ? <WarningTriangle size={15} className="text-warn" /> : <CheckCircle size={15} className="text-good" />}
        </div>
        {perTypeDataList.length === 0 ? (
          <span className="text-3xl font-semibold leading-none text-txt-3">-</span>
        ) : atRisk > 0 ? (
          <>
            <span className="text-3xl font-semibold leading-none text-warn">{atRisk}</span>
            <span className="mt-1 block text-[11px] font-semibold text-txt-3">{t("student.bento.atRisk")}</span>
          </>
        ) : (
          <>
            <span className="text-3xl font-semibold leading-none text-good">✓</span>
            <span className="mt-1 block text-[11px] font-semibold text-txt-3">{t("student.bento.allGood")}</span>
          </>
        )}
      </div>
    </div>
  );
});
