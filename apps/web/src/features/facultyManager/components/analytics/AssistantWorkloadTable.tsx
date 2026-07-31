import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Surface } from "@tapizlabs/ui";
import { useAssistantWorkload } from "../../hooks/useFacultyAnalytics";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

/**
 * How far from the median a row must sit before it is called out. 0.5 means "at least 50% above or
 * below the middle of the faculty", which is loose enough that ordinary variation stays quiet.
 */
const OUTLIER_RATIO = 0.5;

/**
 * Median, not mean: a single assistant carrying six subjects would drag an average upward and make
 * everyone else look under-loaded, which is exactly the wrong reading for a fairness check.
 */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function AssistantWorkloadTable() {
  const { t } = useTranslation("admin");
  const { data = [], isLoading } = useAssistantWorkload();

  /*
   * Session count is the load signal rather than subjects or students: it is the one that maps to
   * hours actually spent in front of a group. Subjects vary wildly in size and students are largely
   * a consequence of which subjects someone was given.
   */
  const stats = useMemo(() => {
    const sessions = data.map((row) => row.sessionCount);
    return { median: median(sessions), max: Math.max(1, ...sessions) };
  }, [data]);

  if (isLoading) {
    return <PageLoadingState />;
  }
  if (data.length === 0) return null;

  // Below three people there is no meaningful "typical" load to compare against, so the fairness
  // column would be noise dressed up as a finding.
  const showBalance = data.length >= 3 && stats.median > 0;

  return (
    <div>
      <div className="mb-2 text-xs font-semibold text-txt-3">
        {t("fm.kpiDashboard.workloadTitle")}
      </div>
      <Surface radius="xl" padding="none" className="overflow-hidden border-border/60 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-ink-300 border-b border-border">
              <tr>
                <th className="py-2 px-3 text-left text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colAssistant")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colSubjects")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colSessions")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colStudents")}</th>
                {showBalance && (
                  <th className="py-2 px-3 text-left text-2xs font-semibold text-txt-4">
                    {t("fm.kpiDashboard.colBalance")}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {data.map((a) => {
                const ratio = stats.median > 0 ? a.sessionCount / stats.median : 1;
                const high = showBalance && ratio >= 1 + OUTLIER_RATIO;
                const low = showBalance && ratio <= 1 - OUTLIER_RATIO;
                return (
                  <tr key={a.assistantId} className="border-b border-border last:border-b-0">
                    <td className="py-2 px-3 text-xs text-txt-1">{a.firstName} {a.lastName}</td>
                    <td className="py-2 px-3 text-right text-xs text-txt-2">{a.subjectCount}</td>
                    <td className="py-2 px-3 text-right text-xs text-txt-2">{a.sessionCount}</td>
                    <td className="py-2 px-3 text-right text-xs text-txt-2">{a.studentCount}</td>
                    {showBalance && (
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          {/* Bar is relative to the busiest person, so the row reads at a glance. */}
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-300">
                            <div
                              className={`h-full rounded-full ${
                                high ? "bg-signal-400" : low ? "bg-txt-4/50" : "bg-primary-300"
                              }`}
                              // Width is a runtime percentage, so it cannot be a Tailwind class.
                              style={{ width: `${Math.round((a.sessionCount / stats.max) * 100)}%` }}
                            />
                          </div>
                          <span
                            className={`text-2xs ${
                              high ? "text-signal-400" : low ? "text-txt-4" : "text-txt-3"
                            }`}
                          >
                            {high
                              ? t("fm.kpiDashboard.balanceHigh")
                              : low
                                ? t("fm.kpiDashboard.balanceLow")
                                : t("fm.kpiDashboard.balanceTypical")}
                          </span>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>
      {showBalance && (
        <p className="mt-2 text-2xs text-txt-4">
          {t("fm.kpiDashboard.balanceCaption", { count: Math.round(stats.median) })}
        </p>
      )}
    </div>
  );
}
