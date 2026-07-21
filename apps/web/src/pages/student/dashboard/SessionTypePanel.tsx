import { memo, useMemo } from "react";
import { Doughnut } from "react-chartjs-2";
import "../../../lib/chartSetup";
import { useNamespace } from "../../../i18n/useNamespace";
import { RadialProgress } from "../../../features/attendance";
import { getCssVar } from "../../../utils/theme";
import { ThresholdBadge } from "./ThresholdBadge";
import { ExamEligibilityBadge } from "./ExamEligibilityBadge";
import type { PerTypeData } from "./types";
import { dateLocale } from "../../../utils/date";

interface Props {
  data: PerTypeData;
}

export const SessionTypePanel = memo(function SessionTypePanel({ data }: Props) {
  const { t } = useNamespace("dashboard");
  const {
    attendances, totalSessions, attended, pct, missing,
    absenceThreshold, remainingAbsences, meetsRequirement, streak, doughnutData,
    examEligibility,
  } = data;

  const dotEntries = useMemo(() =>
    [...attendances]
      .sort((a, b) => a.session.sessionNumber - b.session.sessionNumber)
      .map(a => ({ id: a.id, sessionNumber: a.session.sessionNumber, recordedAt: a.recordedAt })),
    [attendances],
  );

  const statCards = [
    { label: t("student.kpi.attendanceRate"), value: `${pct}%`,  sub: `${attended}/${totalSessions} ${t("student.kpi.sessions")}`, color: "text-primary-400" },
    { label: t("student.kpi.present"),        value: attended,    sub: t("student.kpi.sessions"),                                  color: "text-good" },
    { label: t("student.kpi.absent"),         value: missing,     sub: t("student.kpi.sessions"),                                  color: "text-warn" },
    { label: t("student.kpi.streak"),         value: streak,      sub: t("student.kpi.consecutive"),                               color: "text-signal-400" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((k, i) => (
          <div
            key={k.label}
            className="rounded-2xl border border-border/60 bg-ink-200/90 py-5 text-center shadow-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary-300/20 hover:shadow-md animate-count-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
            <p className="text-xs font-semibold mt-1.5 text-txt-3">{k.label}</p>
            <p className="text-xs mt-0.5 text-txt-4">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-border/60 bg-ink-200/90 shadow-sm animate-fade-in-up [animation-delay:60ms]">
          <div className="border-b border-border/50 px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-txt-3">{t("student.attendance.attendanceCard")}</span>
            <div className="flex items-center gap-1.5">
              <ThresholdBadge meetsRequirement={meetsRequirement} remainingAbsences={remainingAbsences} />
              {examEligibility && <ExamEligibilityBadge eligibility={examEligibility} />}
            </div>
          </div>
          <div className="p-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative shrink-0">
              <RadialProgress pct={pct} size={120} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-txt-1">{pct}%</span>
                <span className="text-xs text-txt-4">{t("student.attendance.attendanceCard")}</span>
              </div>
            </div>
            <div className="flex-1 w-full space-y-3">
              <div className="w-full rounded-full bg-ink-400 h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: meetsRequirement
                      ? "var(--color-good)"
                      : missing > absenceThreshold + 2 ? "var(--color-warn)" : "var(--color-signal-400)",
                    transition: "width 1.2s ease",
                  }}
                />
              </div>
              <div className="flex justify-between text-xs text-txt-4">
                <span>{t("student.attendance.absent0")}</span>
                <span className="text-warn">{t("student.attendance.threshold", { count: absenceThreshold })}</span>
                <span>{totalSessions} {t("student.kpi.sessions")}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-border/60 bg-ink-200/90 shadow-sm animate-fade-in-up animate-delay-100">
          <div className="border-b border-border/50 px-4 py-3">
            <span className="text-xs font-semibold text-txt-3">{t("student.attendance.presentAbsent")}</span>
          </div>
          <div className="flex-1 p-4 flex flex-col items-center justify-center">
            <div className="w-40 h-40 sm:w-44 sm:h-44">
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: true,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: { boxWidth: 10, font: { size: 11 }, color: getCssVar("--color-txt-3") },
                    },
                  },
                  cutout: "75%",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-ink-200/90 shadow-sm animate-fade-in-up [animation-delay:140ms]">
        <div className="border-b border-border/50 px-4 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-txt-3">{t("student.attendance.recordedSessions")}</span>
          {attended > 0 && (
            <span className="rounded-md text-xs font-medium text-primary-400 border border-primary-400/30 px-1.5 py-0.5">
              {attended}
            </span>
          )}
        </div>
        <div className="p-4">
          {dotEntries.length === 0 ? (
            <p className="text-sm text-center py-4 text-txt-4">
              {t("student.attendance.noAttendance")}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {dotEntries.map(e => (
                <div
                  key={e.id}
                  title={
                    new Date(e.recordedAt).toLocaleDateString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric" })
                    + " "
                    + new Date(e.recordedAt).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })
                  }
                  className="w-7 h-7 rounded-lg text-[12px] flex items-center justify-center border border-good/30 bg-good/10 text-good cursor-default hover:border-good/60 transition-colors"
                >
                  {e.sessionNumber}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
