// KPI card row for the analytics page.
import { KpiCard } from "../analytics/cards/KpiCard";
import type { AttendanceStats } from "../../../shared/models/AttendanceStats";
import type { AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { pct } from "../../../../utils/math";

interface Props {
  stats: AttendanceStats;
  matrix: AttendanceMatrix | null;
  stableEnrolledCount: number | null;
  absenceThreshold: number;
}

export function AnalyticsKpiRow({ stats, matrix, stableEnrolledCount, absenceThreshold }: Props) {
  const avgAttendance =
    stats.totalSessions > 0 && stats.perStudent.length > 0
      ? pct(
          stats.perStudent.reduce((sum, s) => sum + parseInt(s.count), 0) /
            stats.perStudent.length,
          stats.totalSessions,
        )
      : 0;

  const passing = stats.perStudent.filter(
    (s) => stats.totalSessions - parseInt(s.count) <= absenceThreshold,
  ).length;

  const enrolledValue =
    stableEnrolledCount ??
    matrix?.enrolledCount ??
    (Array.isArray(stats.totalStudents)
      ? Number((stats.totalStudents as unknown as [{ count: string }])[0]?.count ?? 0)
      : stats.totalStudents);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KpiCard
        label="Upisanih studenata"
        value={enrolledValue}
        color="text-primary-700"
        delay={0}
      />
      <KpiCard
        label="Termina održano"
        value={stats.totalSessions}
        color="text-sky-600"
        delay={80}
      />
      <KpiCard
        label="Prosečno prisustvo"
        value={`${avgAttendance}%`}
        sub={`${stats.totalAttendances} ukupno`}
        color={
          avgAttendance >=
          (stats.totalSessions > 0
            ? Math.round((1 - absenceThreshold / stats.totalSessions) * 100)
            : 70)
            ? "text-emerald-600"
            : "text-amber-600"
        }
        delay={160}
      />
      <KpiCard
        label={`U normi (≤${absenceThreshold} izost.)`}
        value={passing}
        sub={`od ${stats.perStudent.length} studenata`}
        color={passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"}
        delay={240}
      />
    </div>
  );
}
