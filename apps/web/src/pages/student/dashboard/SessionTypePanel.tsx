import { Check, Panel, Progress, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { TypeBadge } from "../../../features/attendance";
import { dateLocale } from "../../../utils/date";
import type { PerTypeData } from "./types";

interface Props {
  data: PerTypeData;
}

/** One kind of teaching: how much was attended, what is still allowed and which sessions count. */
export function SessionTypePanel({ data }: Props) {
  const { t } = useNamespace("dashboard");
  const { attendances, totalSessions, attended, pct, missing, absenceThreshold, remainingAbsences, meetsRequirement, streak, examEligibility } = data;
  const recorded = [...attendances].sort((a, b) => a.session.sessionNumber - b.session.sessionNumber);
  const day = new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "numeric" });

  return (
    <Panel
      title={<TypeBadge type={data.type} />}
      action={
        <StatusBadge
          variant={meetsRequirement ? "success" : "warning"}
          label={meetsRequirement
            ? t("student.kpi.requirementMet")
            : remainingAbsences > 0 ? t("student.kpi.remainingAbsences", { count: remainingAbsences }) : t("student.kpi.thresholdExceeded")}
        />
      }
    >
      <div className="space-y-3 border-t border-(--tapiz-card-border) p-4">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-4xl font-bold leading-none tabular-nums text-txt-1">{pct}%</span>
          <span className="text-sm text-txt-3">{t("student.attendance.summary", { attended, total: totalSessions })}</span>
        </p>
        <Progress value={pct} tone={meetsRequirement ? "success" : "warning"} />
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-txt-2">
          <li>{t("student.attendance.missed", { count: missing })}</li>
          <li>{t("student.attendance.allowed", { count: absenceThreshold })}</li>
          {streak > 1 && <li>{t("student.attendance.streak", { count: streak })}</li>}
        </ul>
        {examEligibility && (
          <p className={`text-sm font-semibold ${examEligibility.isEligible && examEligibility.remainingAbsences > 0 ? "text-good" : "text-warn"}`}>
            {!examEligibility.isEligible
              ? t("student.exam.ineligible", { pct: examEligibility.minAttendancePct })
              : examEligibility.remainingAbsences === 0
                ? t("student.exam.lastChance", { pct: examEligibility.minAttendancePct })
                : t("student.exam.canMiss", { count: examEligibility.remainingAbsences, pct: examEligibility.minAttendancePct })}
          </p>
        )}
      </div>
      <div className="border-t border-(--tapiz-card-border) p-4">
        <h3 className="mb-2 text-xs font-semibold text-txt-3">{t("student.attendance.recordedSessions")}</h3>
        {recorded.length === 0 ? (
          <p className="text-sm text-txt-3">{t("student.attendance.noAttendance")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-4 lg:grid-cols-6">
            {recorded.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 py-1 text-sm text-txt-2">
                <Check size={14} className="shrink-0 text-good" aria-hidden />
                <span className="min-w-0 truncate">{t("student.attendance.session", { number: entry.session.sessionNumber })}</span>
                <span className="ml-auto text-xs tabular-nums text-txt-3">{day.format(new Date(entry.recordedAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
