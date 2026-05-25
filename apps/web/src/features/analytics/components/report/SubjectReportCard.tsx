// Card summarizing attendance and at-risk student stats for one subject.
import { useState } from "react";
import { useTheme } from "../../../../shared/hooks/useTheme";
import type { SubjectReport } from "../../../../shared/models/SubjectReport";
import { ChevronDown, Eye, Users } from "../../../../shared/components/icons";
import { SessionType } from "../../../../constants/SessionTypes";
import { useNamespace } from "../../../../i18n/useNamespace";
import {
  AtRiskTab,
  OverviewTab,
  useSubjectReportMetrics,
  type Tab,
} from "./report-card";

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
            <p className="truncate text-sm font-semibold text-gray-900">
              {report.subjectName} {report.academicYear}
            </p>
            <p className="text-xs text-gray-400">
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
              <p className="text-xs text-gray-400">{t("reportCard.avg")}</p>
            </div>
            {atRiskCount > 0 && (
              <div>
                <p className="text-base font-bold text-red-500">{atRiskCount}</p>
                <p className="text-xs text-gray-400">{t("reportCard.edge")}</p>
              </div>
            )}
          </div>
          <ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded && (
        <div className="mt-5 space-y-5 border-t border-gray-100 pt-5">
          <div className="flex w-fit gap-1 rounded-xl bg-gray-100 p-1">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                activeTab === "overview"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Eye size={14} />
              {t("reportCard.tabOverview")}
            </button>
            <button
              onClick={() => setActiveTab("students")}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-all ${
                activeTab === "students"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Users size={14} />
              {t("reportCard.tabAtRisk")}
              {atRiskCount > 0 && (
                <span className="ml-1 rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-bold leading-none text-red-600">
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
