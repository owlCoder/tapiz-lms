import { StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { SubjectReport } from "../../../../shared/models/SubjectReport";

/** One subject in the report: its average and the students who need a word. */
export function ReportSubject({ report }: { report: SubjectReport }) {
  const { t } = useNamespace("analytics");

  return (
    <section className="overflow-hidden rounded-xl border border-(--tapiz-card-border)">
      <header className="flex items-center gap-3 bg-(--tapiz-bg-surface-muted) px-3 py-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-txt-1">{report.subjectName}</h3>
          <p className="truncate text-xs text-txt-3">{t("reportCard.sessionCountAll", { total: report.totalSessions })} · {t("reportCard.enrolledCount", { count: report.enrolledCount })}</p>
        </div>
        <p className={`shrink-0 font-mono text-lg font-bold tabular-nums ${report.avgAttendancePct >= 50 ? "text-good" : "text-signal-400"}`}>{report.avgAttendancePct}%</p>
      </header>
      {report.studentsAtRisk.length === 0 ? (
        <p className="border-t border-(--tapiz-card-border) px-3 py-2 text-xs text-txt-3">{t("reportCard.allOkAll")}</p>
      ) : (
        <ul>
          {report.studentsAtRisk.map((student) => (
            <li key={student.studentId} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-(--tapiz-card-border) px-3 py-1.5">
              <p className="min-w-0 flex-1 basis-40 truncate text-sm text-txt-1">{student.lastName} {student.firstName}</p>
              <p className="font-mono text-xs tabular-nums text-txt-3">{student.attended}/{student.totalSessions}</p>
              {student.remainingAllowed < 0
                ? <StatusBadge variant="danger" label={t("reportCard.exceeded")} />
                : <StatusBadge variant="warning" label={t("reportCard.remaining", { count: student.remainingAllowed })} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
