import { Link } from "react-router-dom";
import { ArrowRight, Avatar } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import type { SubjectRowData } from "../models/overviewData";

/** How many students under the condition are shown by their initials. */
const FACES = 3;

/** One subject: average attendance and who is under the condition. */
export function SubjectAttendanceRow({ row }: { row: SubjectRowData }) {
  const { t } = useNamespace("dashboard");

  return (
    <li className="border-t border-(--tapiz-card-border)">
      <Link to={assistantRoutes.attendance} className="flex flex-col gap-2 px-4 py-3 hover:bg-(--tapiz-bg-soft)" title={t("overview.subjects.open", { subject: row.name })}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-semibold text-txt-1">{row.name}</span>
          <span className="font-mono text-lg font-semibold tabular-nums">{row.attendancePct === null ? "–" : `${row.attendancePct}%`}</span>
        </span>
        <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-ink-300">
          <span className="block h-full rounded-full bg-txt-1" style={{ width: `${row.attendancePct ?? 0}%` }} />
        </span>
        <span className="flex items-center gap-2 text-xs">
          {row.atRisk.length > 0 && (
            <span aria-hidden="true" className="flex -space-x-1.5">
              {row.atRisk.slice(0, FACES).map((name) => <Avatar key={name} name={name} size="xs" />)}
            </span>
          )}
          <span className={`min-w-0 flex-1 truncate ${row.atRisk.length > 0 ? "font-semibold text-signal-400" : "text-txt-3"}`}>
            {row.atRisk.length > 0
              ? t("overview.subjects.atRisk", { count: row.atRisk.length })
              : t(row.attendancePct === null ? "overview.subjects.noSessions" : "overview.subjects.noRisk")}
          </span>
          <ArrowRight size={14} className="text-txt-3" />
        </span>
      </Link>
    </li>
  );
}
