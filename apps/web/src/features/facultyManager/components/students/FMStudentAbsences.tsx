import { useTranslation } from "react-i18next";
import { Progress, WarningTriangle } from "@tapizlabs/ui";
import type { AtRiskStudentKpi } from "@tapizlabs/sdk/faculty-manager";

/** Subjects a student is close to losing over absences. */
export function FMStudentAbsences({ rows }: { rows: AtRiskStudentKpi[] }) {
  const { t } = useTranslation("admin");

  return (
    <section className="border-b border-(--tapiz-card-border) px-4 py-3">
      <h3 className="flex items-center gap-2 text-sm font-bold text-txt-1">
        <WarningTriangle size={14} />
        {t("directory.absences")}
      </h3>
      <ul className="mt-1">
        {rows.map((row) => (
          <li key={row.subjectId} className="space-y-1 py-2">
            <div className="flex justify-between gap-3 text-sm">
              <span className="min-w-0 font-semibold wrap-break-word text-txt-1">{row.subjectName}</span>
              <span className="shrink-0 font-mono font-bold text-txt-2 tabular-nums">{row.absences}/{row.totalSessions}</span>
            </div>
            <Progress value={row.absences} max={row.totalSessions || 1} tone="danger" />
          </li>
        ))}
      </ul>
    </section>
  );
}
