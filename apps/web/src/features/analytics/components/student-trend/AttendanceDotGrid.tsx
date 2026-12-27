// Dot grid showing per-session attendance status, grouped by session type.
import { useNamespace } from "../../../../i18n/useNamespace";

interface DotEntry {
  sessionId: number;
  sessionNumber: number;
  wasPresent: boolean;
}

interface Props {
  sessionsByType: Record<string, DotEntry[]>;
}

export function AttendanceDotGrid({ sessionsByType }: Props) {
  const { t } = useNamespace(['analytics', 'attendance']);
  const sessionTypes = Object.keys(sessionsByType).sort();
  if (sessionTypes.length === 0) return null;

  return (
    <div className="space-y-2">
      {sessionTypes.map((type) => {
        const dots = sessionsByType[type];
        const present = dots.filter((d) => d.wasPresent).length;
        return (
          <div key={type}>
            <p className="mb-1 flex justify-between gap-3 text-xs">
              <span className="truncate font-semibold text-txt-2">{t(`attendance:sessionTypes.${type}`, { defaultValue: type })}</span>
              <span className="shrink-0 font-mono tabular-nums text-txt-3">{present}/{dots.length}</span>
            </p>
            <ul className="flex flex-wrap gap-1">
              {dots.map(({ sessionId, sessionNumber, wasPresent }) => (
                <li
                  key={sessionId}
                  title={t("dotGrid.title", { type, number: sessionNumber, status: wasPresent ? t("dotGrid.present") : t("dotGrid.absent") })}
                  className={`grid size-7 place-items-center rounded-md font-mono text-2xs font-bold ${wasPresent ? "bg-(--tapiz-bg-surface-muted) text-txt-1" : "border border-warn/40 text-warn"}`}
                >
                  {sessionNumber}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
