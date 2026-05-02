// KPI strip: no-shows count, % of enrolled, total sessions scoped to filter.
import { Users, Alert, CheckCircle } from "../icons";

interface Props {
  totalEnrolled: number;
  noShowCount: number;
  totalSessions: number;
  filterLabel: string;
}

export function AbsenceStatsBar({ totalEnrolled, noShowCount, totalSessions, filterLabel }: Props) {
  const pct = totalEnrolled > 0 ? Math.round((noShowCount / totalEnrolled) * 100) : 0;
  const safe = totalEnrolled - noShowCount;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div className="card p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
          <Users size={16} className="text-gray-500" />
        </div>
        <div>
          <p className="text-xs text-gray-400">Upisanih</p>
          <p className="text-xl font-bold text-gray-900">{totalEnrolled}</p>
        </div>
      </div>

      <div className="card p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
          <Alert size={16} className="text-red-500" />
        </div>
        <div>
          <p className="text-xs text-gray-400">{filterLabel}</p>
          <p className="text-xl font-bold text-red-600">{noShowCount}</p>
          <p className="text-[10px] text-gray-400">{pct}% od upisanih</p>
        </div>
      </div>

      <div className="card p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
          <CheckCircle size={16} className="text-emerald-500" />
        </div>
        <div>
          <p className="text-xs text-gray-400">Redovni studenti</p>
          <p className="text-xl font-bold text-emerald-600">{safe}</p>
          <p className="text-[10px] text-gray-400">{totalEnrolled > 0 ? 100 - pct : 0}% od upisanih</p>
        </div>
      </div>

      <div className="card p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
          <span className="text-primary-600 font-bold text-sm">#</span>
        </div>
        <div>
          <p className="text-xs text-gray-400">Ukupno termina</p>
          <p className="text-xl font-bold text-gray-900">{totalSessions}</p>
        </div>
      </div>
    </div>
  );
}
