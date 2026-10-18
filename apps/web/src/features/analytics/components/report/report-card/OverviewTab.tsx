import type { SessionType } from "../../../../../constants/SessionTypes";
import { BarChart } from "@tapizlabs/ui";
import { SectionTitle } from "@tapizlabs/ui";
import { EmptyState } from "@tapizlabs/ui";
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
  const { t } = useNamespace(["analytics", "attendance"]);

  const kpis = [
    {
      label: t("reportCard.kpiAvg"),
      value: `${derivedAvgPct}%`,
      color: derivedAvgPct >= 50 ? "text-good" : "text-warning",
    },
    {
      label: t("reportCard.kpiEdge"),
      value: nearLimit,
      color: nearLimit > 0 ? "text-warning" : "text-txt-3",
    },
    {
      label: t("reportCard.kpiExceeded"),
      value: thresholdExceeded,
      color: thresholdExceeded > 0 ? "text-warn" : "text-txt-3",
    },
    {
      label: t("reportCard.kpiTotal"),
      value: report.enrolledCount,
      color: "text-primary-300",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border p-5 text-center shadow-sm transition-colors">
            <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="mt-0.5 text-xs leading-tight text-txt-3">{kpi.label}</p>
          </div>
        ))}
      </div>

      {filteredSessions.length > 0 ? (
        <div>
          <SectionTitle>{t("reportCard.trendTitle")}</SectionTitle>
          <p className="mb-4 text-xs text-txt-4">{t("reportCard.trendDesc")}</p>
          <TrendChart
            report={report}
            trendDatasetLabel={t("reportCard.trendDataset")}
            emptyLabel={t("reportCard.noData")}
          />
        </div>
      ) : (
        <EmptyState glyph="attendance" icon={<BarChart size={22} />} message={t("reportCard.noData")} />
      )}

      {lowestFiltered.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold">
            {t("reportCard.lowestSessions")}
          </p>
          <div className="flex flex-wrap gap-2">
            {lowestFiltered.map((session) => (
              <div
                key={session.sessionNumber + (session.sessionType ?? "")}
                className="flex items-center gap-2 rounded-xl border border-warn/20 bg-warn/10 px-3 py-2"
              >
                <span className="text-xs font-bold text-warn">
                  {t("reportCard.sessionLabel", { number: session.sessionNumber })}
                </span>
                {!activeSessionType && session.sessionType && (
                  <span className="text-xs text-warn/80">{t(`attendance:sessionTypes.${session.sessionType}`, { defaultValue: session.sessionType })}</span>
                )}
                <span className="text-xs text-warn/80">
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
