// Mobile card layout for a single student attendance row.
import { Row } from "../../../../shared/types/StatsRow";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";
import { useNamespace } from "../../../../i18n/useNamespace";

export function StudentStatsMobile({
  rows,
  totalSessions,
}: {
  rows: Row[];
  totalSessions: number;
}) {
  const { t } = useNamespace("analytics");

  return (
    <div className="block md:hidden">
      {rows.map((student, index) => {
        const ok = student.status === "Ispunio";
        const warn = student.status === "Rizik";

        const ratioColor = ok
          ? "var(--color-primary-300)"
          : warn
          ? "var(--color-signal-400)"
          : "var(--color-warn)";

        const cardBg =
          index % 2 === 0 ? "bg-ink-100" : "bg-ink-100";

        return (
          <div
            key={index}
            className={`${cardBg} border-b border-border p-4 space-y-3 hover:bg-ink-100/70 transition-all`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="px-1.5 py-0.5 bg-(--tapiz-bg-surface-muted) text-txt-2 rounded text-xs -ml-1 font-semibold">
                  {student.smer} {student.indexNumber}/{student.enrollmentYear}
                </span>

                <div className="font-medium text-txt-1 mt-1">
                  {student.lastName} {student.firstName}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
              <div>
                <div className="text-txt-3">{t("table.attendance")}</div>
                <div className="text-txt-2">
                  {student.count}/{totalSessions}
                </div>
              </div>

              <div>
                <div className="text-txt-3">{t("table.percentLabel")}</div>
                <div
                  className="font-semibold"
                  style={{ color: ratioColor }}
                >
                  {student.ratio}%
                </div>
              </div>

              <div>
                <div className="text-txt-3">{t("table.status")}</div>
                <StatusBadge status={student.status} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
