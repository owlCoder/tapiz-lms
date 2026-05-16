import { Users, Calendar, Alert } from "../../../../shared/components/icons";
import { resolveEnrolled, calcAvgAttendance, calcAtRiskCount } from "../../../../utils/comparisonHelpers";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import type { Subject } from "../../../../shared/models/Subject";

export interface SubjectSummaryCardProps {
  subject: Subject;
  stats: AttendanceStats;
  colorTheme: "primary" | "amber";
}

export function SubjectSummaryCard({ subject, stats, colorTheme }: SubjectSummaryCardProps) {
  const enrolled = resolveEnrolled(stats);
  const sessions = stats.totalSessions;
  const avgAttendance = calcAvgAttendance(stats);
  const atRisk = calcAtRiskCount(stats, subject.absenceThreshold);

  const isPrimary = colorTheme === "primary";
  const borderColor = isPrimary ? "border-primary-500" : "border-amber-400";
  const badgeColor = isPrimary ? "bg-primary-50 text-primary-700" : "bg-amber-50 text-amber-700";
  const progressColor = isPrimary ? "bg-primary-600" : "bg-amber-500";

  const attendancePct = Math.round(avgAttendance);
  const attendanceColor =
    attendancePct >= 80
      ? "text-emerald-600"
      : attendancePct >= 65
        ? "text-amber-600"
        : "text-red-500";

  return (
    <div className={`rounded-xl border bg-white shadow-sm overflow-hidden border-l-4 ${borderColor}`}>
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Predmet {isPrimary ? "A" : "B"}
            </p>
            <p className="font-semibold text-gray-900 text-base mt-0.5">{subject.name}</p>
            <p className="text-xs text-gray-400">[{subject.code}]</p>
          </div>
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${badgeColor}`}>
            Prag: {subject.absenceThreshold} izostanka
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
              <Users size={14} className="text-gray-500" />
            </div>
            <div>
              <p className="text-[10px] text-gray-400">Upisani</p>
              <p className="text-sm font-semibold text-gray-800">{enrolled}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
              <Calendar size={14} className="text-gray-500" />
            </div>
            <div>
              <p className="text-[10px] text-gray-400">Termina</p>
              <p className="text-sm font-semibold text-gray-800">{sessions}</p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <p className="text-[10px] text-gray-400">Prosjecno prisustvo</p>
            <p className={`text-sm font-bold ${attendanceColor}`}>{attendancePct}%</p>
          </div>
          <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
            <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${attendancePct}%` }} />
          </div>
        </div>

        <div className="mt-3 flex justify-between items-center">
          <div className="flex items-center gap-1">
            <Alert size={12} className={atRisk > 0 ? "text-red-500" : "text-gray-400"} />
            <p className="mt-0.5 text-[10px] text-gray-500">Rizicnih studenata</p>
          </div>
          <p className={`text-sm font-bold ${atRisk > 0 ? "text-red-600" : "text-gray-500"}`}>{atRisk}</p>
        </div>
      </div>
    </div>
  );
}
