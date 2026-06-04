// KPI strip: no-shows count, % of enrolled, total sessions scoped to filter.
import { useTranslation } from "react-i18next";
import { Users, Alert, CheckCircle } from "@tapizlabs/ui";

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
  const cards = [
    {
      key: "enrolled",
      label: t("absences.kpiEnrolled"),
      value: totalEnrolled,
      sub: undefined,
      color: "text-primary-700",
      icon: <Users size={16} />,
      iconClass: "text-primary-300",
    },
    {
      key: "filtered",
      label: filterLabel,
      value: noShowCount,
      sub: `${pct}${t("absences.kpiOfEnrolled")}`,
      color: "text-warn",
      icon: <Alert size={16} />,
      iconClass: "text-warn",
    },
    {
      key: "regular",
      label: t("absences.kpiRegular"),
      value: safe,
      sub: `${totalEnrolled > 0 ? 100 - pct : 0}${t("absences.kpiOfEnrolled")}`,
      color: "text-signal-400",
      icon: <CheckCircle size={16} />,
      iconClass: "text-signal-400",
    },
    {
      key: "sessions",
      label: t("absences.kpiSessions"),
      value: totalSessions,
      sub: undefined,
      color: "text-sky-600",
      icon: <span className="font-(--font-mono) text-sm">#</span>,
      iconClass: "text-primary-300",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => (
        <div
          key={card.key}
          className="card card-hover flex items-start gap-4 py-5 [animation:var(--animate-count-up)]"
          style={{ animationDelay: `${index * 80}ms` }}
        >
          <div className={`grid h-10 w-10 shrink-0 place-items-center border border-border-hi bg-ink-300 ${card.iconClass}`}>
            {card.icon}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-txt-4">
              {card.label}
            </p>
            <p className={`mt-2 text-3xl font-bold ${card.color}`}>
              {card.value}
            </p>
            {card.sub ? (
              <p className="mt-1 text-xs text-txt-4">{card.sub}</p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

