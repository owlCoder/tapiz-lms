import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ChevronDown, ChevronUp, EmptyState, Panel, Progress, UserCheck, WarningTriangle } from "@tapizlabs/ui";
import type { AtRiskStudentKpi } from "@tapizlabs/sdk/faculty-manager";

const SHOWN = 5;

/** Students close to losing a subject over absences. The list has one row per student and subject. */
export function AtRiskPanel({ rows }: { rows: AtRiskStudentKpi[] }) {
  const { t } = useTranslation("admin");
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, SHOWN);

  return (
    <Panel title={t("fm.kpiDashboard.atRiskStudentsTitle")} icon={<WarningTriangle size={16} />} count={new Set(rows.map((row) => row.studentId)).size}>
      {rows.length === 0 ? (
        <div className="border-t border-(--tapiz-card-border)">
          <EmptyState size="compact" surface={false} icon={<UserCheck size={20} />} title={t("fm.kpiDashboard.noAtRisk")} />
        </div>
      ) : (
        <>
          <ul>
            {shown.map((row) => (
              <li key={`${row.studentId}-${row.subjectId}`} className="flex items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-txt-1">{row.studentName}</span>
                  <span className="block truncate text-xs text-txt-3">{row.subjectName}</span>
                </span>
                <Progress className="hidden w-20 shrink-0 sm:block" value={row.absences} max={row.totalSessions || 1} tone="danger" />
                <span className="shrink-0 text-right text-xs text-txt-3">
                  <span className="block font-mono text-sm font-bold tabular-nums text-txt-1">{row.absences}/{row.totalSessions}</span>
                  {t("fm.kpiDashboard.absencesSuffix")}
                </span>
              </li>
            ))}
          </ul>
          {rows.length > SHOWN && (
            <div className="border-t border-(--tapiz-card-border) p-2">
              <Button variant="ghost" size="sm" fullWidth icon={all ? <ChevronUp size={14} /> : <ChevronDown size={14} />} onClick={() => setAll(!all)}>
                {all ? t("fm.kpiDashboard.showFewer") : t("fm.kpiDashboard.showAll", { count: rows.length })}
              </Button>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
