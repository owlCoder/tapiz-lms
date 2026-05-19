// KPI card row for the analytics page.
import { KpiCard } from "./cards/KpiCard";
import type { AttendanceStats } from "../../../shared/models/AttendanceStats";
import type { AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { pct } from "../../../utils/math";
import { useNamespace } from "../../../i18n/useNamespace";

interface Props {
  stats: AttendanceStats;
  matrix: AttendanceMatrix | null;
  stableEnrolledCount: number | null;
  absenceThreshold: number;
}

export function AnalyticsKpiRow({ stats, matrix, stableEnrolledCount, absenceThreshold }: Props) {
  const { t } = useNamespace('analytics');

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
        label={t("kpi.enrolledStudents")}
        value={enrolledValue}
        color="text-primary-700"
        delay={0}
      />
      <KpiCard
        label={t("kpi.sessionCount")}
        value={stats.totalSessions}
        color="text-sky-600"
        delay={80}
      />
      <KpiCard
        label={t("kpi.avgAttendance")}
        value={`${avgAttendance}%`}
        sub={`${stats.totalAttendances} ${t("kpi.total")}`}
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
        label={t("kpi.inNorm", { threshold: absenceThreshold })}
        value={passing}
        sub={t("kpi.outOf", { count: stats.perStudent.length })}
        color={passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"}
        delay={240}
      />
    </div>
  );
}
