import type { SessionType } from "../../../../../constants/SessionTypes";
import { Info } from "../../../../../shared/components/icons";
import { SectionTitle } from "../../../../../shared/components/shared/SectionTitle";
import { EmptyState } from "../../../../../shared/components/shared/EmptyState";
import type { SubjectReport } from "../../../../../shared/models/SubjectReport";
import { useNamespace } from "../../../../../i18n/useNamespace";
import { TrendChart } from "./TrendChart";
import type { LowestSession } from "./types";

interface OverviewTabProps {
  report: SubjectReport;
  filteredSessions: SubjectReport["sessionAttendance"];
  lowestFiltered: LowestSession[];
  derivedAvgPct: number;
  nearLimit: number;
  thresholdExceeded: number;
  activeSessionType: SessionType | null;
}

export function OverviewTab({
  report,
  filteredSessions,
  lowestFiltered,
  derivedAvgPct,
  nearLimit,
  thresholdExceeded,
  activeSessionType,
}: OverviewTabProps) {
  const { t } = useNamespace("analytics");

  const kpis = [
    {
      label: t("reportCard.kpiAvg"),
      value: `${derivedAvgPct}%`,
      color: derivedAvgPct >= 50 ? "text-emerald-600" : "text-amber-600",
    },
    {
      label: t("reportCard.kpiEdge"),
      value: nearLimit,
      color: nearLimit > 0 ? "text-amber-600" : "text-gray-400",
    },
    {
      label: t("reportCard.kpiExceeded"),
      value: thresholdExceeded,
      color: thresholdExceeded > 0 ? "text-red-500" : "text-gray-400",
    },
    {
      label: t("reportCard.kpiTotal"),
      value: report.enrolledCount,
      color: "text-primary-700",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border p-5 text-center shadow-sm transition-colors">
            <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="mt-0.5 text-xs leading-tight text-gray-400">{kpi.label}</p>
          </div>
        ))}
      </div>

      {filteredSessions.length > 0 ? (
        <div>
          <SectionTitle>{t("reportCard.trendTitle")}</SectionTitle>
          <p className="mb-4 text-xs text-primary-600">{t("reportCard.trendDesc")}</p>
          <TrendChart report={report} trendDatasetLabel={t("reportCard.trendDataset")} />
        </div>
      ) : (
        <EmptyState icon={<Info size={28} className="text-gray-500" />} message={t("reportCard.noData")} />
      )}

      {lowestFiltered.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wider uppercase">
            {t("reportCard.lowestSessions")}
          </p>
          <div className="flex flex-wrap gap-2">
            {lowestFiltered.map((session) => (
              <div
                key={session.sessionNumber + (session.sessionType ?? "")}
                className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2"
              >
                <span className="text-xs font-bold text-red-600">
                  {t("reportCard.sessionLabel", { number: session.sessionNumber })}
                </span>
                {!activeSessionType && session.sessionType && (
                  <span className="text-xs text-red-300">{session.sessionType}</span>
                )}
                <span className="text-xs text-red-400">
                  {t("reportCard.sessionCount", {
                    count: session.count,
                    total: report.enrolledCount,
                    pct: session.pct,
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
