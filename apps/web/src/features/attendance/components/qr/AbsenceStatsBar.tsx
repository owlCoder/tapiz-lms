// KPI strip: no-shows count, % of enrolled, total sessions scoped to filter.
import { useTranslation } from "react-i18next";
import { Users, Alert, CheckCircle } from "../../../../shared/components/icons";

interface Props {
  totalEnrolled: number;
  noShowCount: number;
  totalSessions: number;
  filterLabel: string;
}

export function AbsenceStatsBar({ totalEnrolled, noShowCount, totalSessions, filterLabel }: Props) {
  const { t } = useTranslation("attendance");
  const pct = totalEnrolled > 0 ? Math.round((noShowCount / totalEnrolled) * 100) : 0;
  const safe = totalEnrolled - noShowCount;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 border border-border bg-border gap-px">
      <div className="bg-ink-200 p-4 flex items-center gap-3">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-txt-3">
          <Users size={16} />
        </div>
        <div>
          <div className="kicker text-txt-4">{t("absences.kpiEnrolled")}</div>
          <div className="font-(--font-mono) text-xl text-txt-1">{totalEnrolled}</div>
        </div>
      </div>

      <div className="bg-ink-200 p-4 flex items-center gap-3">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-warn">
          <Alert size={16} />
        </div>
        <div>
          <div className="kicker text-txt-4">{filterLabel}</div>
          <div className="font-(--font-mono) text-xl text-warn">{noShowCount}</div>
          <div className="font-(--font-mono) text-[10px] text-txt-4">{pct}{t("absences.kpiOfEnrolled")}</div>
        </div>
      </div>

      <div className="bg-ink-200 p-4 flex items-center gap-3">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-signal-400">
          <CheckCircle size={16} />
        </div>
        <div>
          <div className="kicker text-txt-4">{t("absences.kpiRegular")}</div>
          <div className="font-(--font-mono) text-xl text-signal-400">{safe}</div>
          <div className="font-(--font-mono) text-[10px] text-txt-4">{totalEnrolled > 0 ? 100 - pct : 0}{t("absences.kpiOfEnrolled")}</div>
        </div>
      </div>

      <div className="bg-ink-200 p-4 flex items-center gap-3">
        <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
          <span className="font-(--font-mono) text-sm">#</span>
        </div>
        <div>
          <div className="kicker text-txt-4">{t("absences.kpiSessions")}</div>
          <div className="font-(--font-mono) text-xl text-txt-1">{totalSessions}</div>
        </div>
      </div>
    </div>
  );
}
