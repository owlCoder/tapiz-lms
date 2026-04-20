// Overview tab: trend, distribution, cumulative, absence-spike charts.
import { SectionTitle } from "../shared/SectionTitle";
import { TrendChart } from "./charts/TrendChart";
import { DistributionChart } from "./charts/DistributionChart";
import { CumulativeAttendanceChart } from "./charts/CumulativeAttendanceChart";
import { AbsenceSpikesChart } from "./charts/AbsenceSpikesChart";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";

interface Props {
  stats: AttendanceStats;
  matrix: AttendanceMatrix | null;
  absenceThreshold: number;
}

export function AnalyticsOverviewTab({ stats, matrix, absenceThreshold }: Props) {
  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }} className="space-y-5">
      {stats.perSession.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card">
            <SectionTitle>Trend prisustva po terminu</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">
              Trend ukupnog broja evidentiranih prisustva po terminima
            </p>
            <TrendChart stats={stats} />
          </div>
          <div className="card">
            <SectionTitle>Distribucija prisustva studenata</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">
              Broj studenata po procentu prisustva u normi ≤{absenceThreshold} izostanaka
            </p>
            {matrix && <DistributionChart matrix={matrix} />}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <SectionTitle>Kumulativni napredak prisustva</SectionTitle>
          <p className="text-xs text-primary-600 mb-4">
            Ukupno evidentiranih prisustava kroz termine
          </p>
          <CumulativeAttendanceChart stats={stats} />
        </div>
        <div className="card">
          <SectionTitle>Neuobičajeni trend odsustva</SectionTitle>
          <p className="text-xs text-primary-600 mb-4">
            Termini sa neuobičajeno visokim odsustvom (crveni stubići &gt; 20%)
          </p>
          <AbsenceSpikesChart stats={stats} thresholdPercent={20} />
        </div>
      </div>
    </div>
  );
}
