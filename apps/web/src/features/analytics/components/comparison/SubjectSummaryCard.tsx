import { Users, Calendar, Info } from "@tapizlabs/ui";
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
  const accentBorderClass = isPrimary ? "border-t-primary-300" : "border-t-signal-400";
  const badgeColor = isPrimary
    ? "border-primary-300/16 bg-primary-300/8 text-primary-300"
    : "border-signal-400/30 bg-signal-400/10 text-signal-400";
  const progressColor = isPrimary ? "bg-primary-300" : "bg-signal-400";

  const attendancePct = Math.round(avgAttendance);
  const attendanceColor =
    attendancePct >= 80
      ? "text-good"
      : attendancePct >= 65
        ? "text-signal-400"
        : "text-warn";

  return (
    <div className={`overflow-hidden rounded-2xl border border-border/55 border-t-2 bg-ink-200/72 shadow-[0_16px_42px_rgba(0,0,0,0.05)] ${accentBorderClass}`}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[11px] font-semibold text-txt-4">
              {isPrimary ? t("compare.subjectA") : t("compare.subjectB")}
            </p>
            <p className="mt-1 text-base font-semibold text-txt-1">{subject.name}</p>
            <p className="text-xs text-txt-4">[{subject.code}]</p>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold ${badgeColor}`}>
            {t("compare.threshold", { count: subject.absenceThreshold })}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-border/45 bg-ink-100/40 p-3">
            <Users size={14} className="text-txt-4" />
            <div>
              <p className="text-[10px] text-txt-4">{t("compare.enrolled")}</p>
              <p className="text-sm font-semibold text-txt-1">{enrolled}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-border/45 bg-ink-100/40 p-3">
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
            <Info size={12} className={atRisk > 0 ? "text-warn" : "text-txt-4"} />
            <p className="mt-0.5 text-[10px] text-txt-4">{t("compare.atRiskStudents")}</p>
          </div>
          <p className={`text-sm font-bold ${atRisk > 0 ? "text-warn" : "text-txt-3"}`}>{atRisk}</p>
        </div>
      </div>
    </div>
  );
}
