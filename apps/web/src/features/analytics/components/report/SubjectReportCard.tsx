// Card summarizing attendance and at-risk student stats for one subject.
import { useState } from "react";
import { useTheme } from "../../../../shared/hooks/useTheme";
import type { SubjectReport } from "../../../../shared/models/SubjectReport";
import { ChevronDown, Eye, Users } from "@tapizlabs/ui";
import { SessionType } from "../../../../constants/SessionTypes";
import { useNamespace } from "../../../../i18n/useNamespace";
import {
  AtRiskTab,
  OverviewTab,
  useSubjectReportMetrics,
  type Tab,
} from "./report-card";
import {
  segmentedTabBadgeClass,
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../../shared/components/ui/segmentedTabStyles";

interface SubjectReportCardProps {
  report: SubjectReport;
  expanded: boolean;
  onToggle: () => void;
  activeSessionType: SessionType | null;
}

export function SubjectReportCard({
  report,
  expanded,
  onToggle,
  activeSessionType,
}: SubjectReportCardProps) {
  const { t } = useNamespace("analytics");
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const { theme } = useTheme();

  const {
    filteredSessions,
    filteredSessionCount,
    derivedAvgPct,
    scopedAtRisk,
    lowestFiltered,
    atRiskCount,
    thresholdExceeded,
    nearLimit,
  } = useSubjectReportMetrics(report, activeSessionType);

  const sessionCountLabel = activeSessionType
    ? t("reportCard.sessionCountFiltered", { filtered: filteredSessionCount, total: report.totalSessions })
    : t("reportCard.sessionCountAll", { total: report.totalSessions });

  return (
    <div className="card overflow-hidden animate-fade-in-up">
      <button onClick={onToggle} className="group flex w-full items-center justify-between gap-4 text-left">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex shrink-0 items-center justify-center rounded-xl bg-primary-800/90 p-2">
            <span className={`text-xs font-bold ${theme === "dark" ? "text-primary-700" : "text-white"}`}>
              {report.subjectCode}
            </span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-txt-1">
              {report.subjectName} {report.academicYear}
            </p>
            <p className="text-xs text-txt-3">
              {t("reportCard.enrolledCount", { count: report.enrolledCount })} - {sessionCountLabel}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-3 text-center sm:flex">
            <div>
              <p className={`text-base font-bold ${derivedAvgPct >= 50 ? "text-emerald-600" : "text-amber-600"}`}>
                {derivedAvgPct}%
              </p>
              <p className="text-xs text-txt-3">{t("reportCard.avg")}</p>
            </div>
            {atRiskCount > 0 && (
              <div>
                <p className="text-base font-bold text-red-500">{atRiskCount}</p>
                <p className="text-xs text-txt-3">{t("reportCard.edge")}</p>
              </div>
            )}
          </div>
          <ChevronDown size={16} className={`text-txt-3 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded && (
        <div className="mt-5 space-y-5 border-t border-border pt-5">
          <div className={segmentedTabContainerClass}>
            <button
              onClick={() => setActiveTab("overview")}
              className={segmentedTabButtonClass({ active: activeTab === "overview" })}
            >
              <span className={segmentedTabIconClass(activeTab === "overview")}>
                <Eye size={14} />
              </span>
              {t("reportCard.tabOverview")}
            </button>
            <button
              onClick={() => setActiveTab("students")}
              className={segmentedTabButtonClass({ active: activeTab === "students" })}
            >
              <span className={segmentedTabIconClass(activeTab === "students")}>
                <Users size={14} />
              </span>
              {t("reportCard.tabAtRisk")}
              {atRiskCount > 0 && (
                <span
                  className={`ml-1 rounded-full border px-1.5 py-[2px] text-xs font-bold leading-none ${segmentedTabBadgeClass(activeTab === "students")}`}
                >
                  {atRiskCount}
                </span>
              )}
            </button>
          </div>

          {activeSessionType && (
            <div className="flex items-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-3 py-2">
              <span className="text-xs font-medium text-primary-600">
                {t("reportCard.filterBanner", { type: activeSessionType, count: filteredSessionCount })}
              </span>
            </div>
          )}

          {activeTab === "overview" && (
            <OverviewTab
              report={report}
              filteredSessions={filteredSessions}
              lowestFiltered={lowestFiltered}
              derivedAvgPct={derivedAvgPct}
              nearLimit={nearLimit}
              thresholdExceeded={thresholdExceeded}
              activeSessionType={activeSessionType}
            />
          )}

          {activeTab === "students" && (
            <AtRiskTab scopedAtRisk={scopedAtRisk} activeSessionType={activeSessionType} />
          )}
        </div>
      )}
    </div>
  );
}


