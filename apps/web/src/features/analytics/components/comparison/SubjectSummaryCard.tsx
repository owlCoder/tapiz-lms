import { Users, Calendar, Alert } from "@tapizlabs/ui";
import { resolveEnrolled, calcAvgAttendance, calcAtRiskCount } from "../../../../utils/comparisonHelpers";
import type { AttendanceStats } from "../../../../shared/models/AttendanceStats";
import type { Subject } from "../../../../shared/models/Subject";
import { useNamespace } from "../../../../i18n/useNamespace";

export interface SubjectSummaryCardProps {
  subject: Subject;
  stats: AttendanceStats;
  colorTheme: "primary" | "amber";
}

export function SubjectSummaryCard({ subject, stats, colorTheme }: SubjectSummaryCardProps) {
  const { t } = useNamespace("analytics");
  const enrolled = resolveEnrolled(stats);
  const sessions = stats.totalSessions;
  const avgAttendance = calcAvgAttendance(stats);
  const atRisk = calcAtRiskCount(stats, subject.absenceThreshold);

  const isPrimary = colorTheme === "primary";
  const accentBorderClass = isPrimary ? "border-t-primary-300" : "border-t-amber-400";
  const badgeColor = isPrimary
    ? "border-[rgba(94,231,255,0.16)] bg-[rgba(94,231,255,0.08)] text-primary-300"
    : "border-amber-400/30 bg-amber-400/10 text-amber-300";
  const progressColor = isPrimary ? "bg-primary-300" : "bg-amber-400";

  const attendancePct = Math.round(avgAttendance);
  const attendanceColor =
    attendancePct >= 80
      ? "text-emerald-600"
      : attendancePct >= 65
        ? "text-amber-600"
        : "text-red-500";

  return (
    <div className={`overflow-hidden border border-border-hi border-t-2 bg-ink-300 ${accentBorderClass}`}>
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-txt-4">
              {isPrimary ? t("compare.subjectA") : t("compare.subjectB")}
            </p>
            <p className="mt-1 text-base font-semibold text-txt-1">{subject.name}</p>
            <p className="text-xs text-txt-4">[{subject.code}]</p>
          </div>
          <span className={`inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-medium ${badgeColor}`}>
            {t("compare.threshold", { count: subject.absenceThreshold })}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-txt-4" />
            <div>
              <p className="text-[10px] text-txt-4">{t("compare.enrolled")}</p>
              <p className="text-sm font-semibold text-txt-1">{enrolled}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-txt-4" />
            <div>
              <p className="text-[10px] text-txt-4">{t("compare.sessions")}</p>
              <p className="text-sm font-semibold text-txt-1">{sessions}</p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <p className="text-[10px] text-txt-4">{t("compare.avgAttendance")}</p>
            <p className={`text-sm font-bold ${attendanceColor}`}>{attendancePct}%</p>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-500">
            <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${attendancePct}%` }} />
          </div>
        </div>

        <div className="mt-3 flex justify-between items-center">
          <div className="flex items-center gap-1">
            <Alert size={12} className={atRisk > 0 ? "text-red-500" : "text-txt-4"} />
            <p className="mt-0.5 text-[10px] text-txt-4">{t("compare.atRiskStudents")}</p>
          </div>
          <p className={`text-sm font-bold ${atRisk > 0 ? "text-red-500" : "text-txt-3"}`}>{atRisk}</p>
        </div>
      </div>
    </div>
  );
}

