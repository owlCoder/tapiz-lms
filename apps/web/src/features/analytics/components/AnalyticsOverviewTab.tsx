// Overview tab: trend, distribution, cumulative, absence-spike charts.
import { TrendChart } from "./charts/TrendChart";
import { DistributionChart } from "./charts/DistributionChart";
import { CumulativeAttendanceChart } from "./charts/CumulativeAttendanceChart";
import { AbsenceSpikesChart } from "./charts/AbsenceSpikesChart";
import type { AttendanceStats, AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { Alert, Compare, Grid, History } from "../../../shared/components/icons";

interface Props {
  stats: AttendanceStats;
  matrix: AttendanceMatrix | null;
  absenceThreshold: number;
}

export function AnalyticsOverviewTab({ stats, matrix, absenceThreshold }: Props) {
  // Fixed height for all chart containers (adjust as needed)
  const chartHeight = "h-80"; // 320px

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }} className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Compare size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Trend prisustva po terminu</h3>
              <p className="text-xs text-primary-600 mt-0.5">Trend ukupnog broja evidentiranih prisustva po terminima</p>
            </div>
          </div>
          <div className={chartHeight}>
            <TrendChart stats={stats} />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Grid size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Distribucija prisustva studenata</h3>
              <p className="text-xs text-primary-600 mt-0.5">Broj studenata po procentu prisustva u normi ={absenceThreshold} izostanaka</p>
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
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <History size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Kumulativni napredak prisustva</h3>
              <p className="text-xs text-primary-600 mt-0.5">Ukupno evidentiranih prisustava kroz termine</p>
            </div>
          </div>
          <div className={chartHeight}>
            <CumulativeAttendanceChart stats={stats} />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Alert size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Neuobicajeni trend odsustva</h3>
              <p className="text-xs text-primary-600 mt-0.5">
                Termini sa neuobicajeno visokim odsustvom (crveni stubici &gt; 20%)
              </p>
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