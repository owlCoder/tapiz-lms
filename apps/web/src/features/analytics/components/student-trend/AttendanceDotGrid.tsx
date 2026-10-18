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
    <div className="mb-4">
      <div className="kicker text-txt-3 mb-2">{t("dotGrid.kicker")}</div>
      <div className="space-y-3">
        {sessionTypes.map((type) => {
          const dots = sessionsByType[type];
          const typePresent = dots.filter((d) => d.wasPresent).length;
          const typePct = dots.length > 0 ? Math.round((typePresent / dots.length) * 100) : 0;
          return (
            <div key={type}>
              <div className="flex items-center justify-between mb-1">
                <span className="kicker text-primary-300">{t(`attendance:sessionTypes.${type}`, { defaultValue: type })}</span>
                <span className="text-2xs text-txt-4">
                  {typePresent}/{dots.length} · {typePct}%
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {dots.map(({ sessionId, sessionNumber, wasPresent }) => (
                  <div key={sessionId}
                    title={t("dotGrid.title", { type, number: sessionNumber, status: wasPresent ? t("dotGrid.present") : t("dotGrid.absent") })}
                    className={`w-6 h-6 text-2xs flex items-center justify-center cursor-default border ${
                      wasPresent
                        ? "bg-signal-400/10 text-signal-400 border-signal-400/30"
                        : "bg-warn/10 text-warn border-warn/30"
                    }`}>
                    {sessionNumber}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
