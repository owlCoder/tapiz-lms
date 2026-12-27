import { useTranslation } from "react-i18next";
import { Panel, StatusBadge, Users } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useAssistantWorkload } from "../../hooks/useFacultyAnalytics";
import { median } from "./median";

/** How far from the median someone must be to be called out: half again above or below. */
const OUTLIER_RATIO = 0.5;

export function WorkloadPanel() {
  const { t } = useTranslation("admin");
  const { data = [], isLoading } = useAssistantWorkload();

  if (isLoading) return <PageLoadingState size="compact" />;
  if (data.length === 0) return null;

  // Sessions are the load signal: they map to hours spent in front of a group.
  const typical = median(data.map((row) => row.sessionCount));
  // Below three people there is no typical load to compare against.
  const compare = data.length >= 3 && typical > 0;

  return (
    <Panel title={t("fm.kpiDashboard.workloadTitle")} icon={<Users size={16} />} count={data.length}>
      <ul>
        {data.map((row) => {
          const ratio = typical > 0 ? row.sessionCount / typical : 1;
          const high = compare && ratio >= 1 + OUTLIER_RATIO;
          const low = compare && ratio <= 1 - OUTLIER_RATIO;
          return (
            <li key={row.assistantId} className="flex items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-txt-1">{row.firstName} {row.lastName}</span>
                <span className="block text-xs text-txt-3">
                  {t("fm.kpiDashboard.subjectCount", { count: row.subjectCount })} · {t("fm.kpiDashboard.sessionCount", { count: row.sessionCount })} · {t("fm.kpiDashboard.studentCount", { count: row.studentCount })}
                </span>
              </span>
              {(high || low) && (
                <StatusBadge variant={high ? "warning" : "default"} label={t(high ? "fm.kpiDashboard.balanceHigh" : "fm.kpiDashboard.balanceLow")} />
              )}
            </li>
          );
        })}
      </ul>
      {compare && (
        <p className="border-t border-(--tapiz-card-border) px-4 py-2 text-xs text-txt-3">{t("fm.kpiDashboard.balanceCaption", { count: Math.round(typical) })}</p>
      )}
    </Panel>
  );
}
