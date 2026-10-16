// Overview tab: trend, distribution, cumulative, absence-spike charts.
import { TrendChart } from "./charts/TrendChart";
import { DistributionChart } from "./charts/DistributionChart";
import { CumulativeAttendanceChart } from "./charts/CumulativeAttendanceChart";
import { AbsenceSpikesChart } from "./charts/AbsenceSpikesChart";
import type { AttendanceStats, AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { Info, Compare, Grid, History } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface Props {
  stats: AttendanceStats;
  matrix: AttendanceMatrix | null;
  absenceThreshold: number;
}

export function AnalyticsOverviewTab({ stats, matrix, absenceThreshold }: Props) {
  const { t } = useNamespace('analytics');
  const chartHeight = "h-80";

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
              <Compare size={16} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-txt-1">{t("charts.trend.title")}</h3>
              <p className="text-xs text-txt-4 mt-0.5">{t("charts.trend.subtitle")}</p>
            </div>
          </div>
          <div className={chartHeight}>
            <TrendChart stats={stats} />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
              <Grid size={16} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-txt-1">{t("charts.distribution.title")}</h3>
              <p className="text-xs text-txt-4 mt-0.5">{t("charts.distribution.subtitle", { threshold: absenceThreshold })}</p>
            </div>
          </div>
          <div className={chartHeight}>
            {matrix && <DistributionChart matrix={matrix} />}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
              <History size={16} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-txt-1">{t("charts.cumulative.title")}</h3>
              <p className="text-xs text-txt-4 mt-0.5">{t("charts.cumulative.subtitle")}</p>
            </div>
          </div>
          <div className={chartHeight}>
            <CumulativeAttendanceChart stats={stats} />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="grid size-8 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
              <Info size={16} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-txt-1">{t("charts.absenceSpikes.title")}</h3>
              <p className="text-xs text-txt-4 mt-0.5">{t("charts.absenceSpikes.subtitle")}</p>
            </div>
          </div>
          <div className={chartHeight}>
            <AbsenceSpikesChart stats={stats} thresholdPercent={20} />
          </div>
        </div>
      </div>
    </div>
  );
}

