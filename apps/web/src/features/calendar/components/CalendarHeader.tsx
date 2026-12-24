import { useNamespace } from '../../../i18n/useNamespace';
import { ChevronLeft, ChevronRight } from "@tapizlabs/ui";
import { TYPE_DOT_LEGEND, type SessionType } from "../../../constants/SessionTypes";
import { dateLocale } from "../../../utils/date";

interface CalendarHeaderProps {
  year: number;
  month: number;
  sessionCount: number;
  typesThisMonth: SessionType[];
  showAttendance: boolean;
  loading: boolean;
  isCurrentMonthView: boolean;
  onPrev: () => void;
  onNext: () => void;
  onGoToday: () => void;
}

export function CalendarHeader({
  year, month, sessionCount, typesThisMonth, showAttendance,
  loading, isCurrentMonthView, onPrev, onNext, onGoToday,
}: CalendarHeaderProps) {
  const { t } = useNamespace(['calendar', 'attendance']);

  const sessionLabel = loading
    ? t("shared.loading")
    : sessionCount === 0
      ? t("shared.noSessions")
      : `${sessionCount} ${sessionCount === 1 ? t("shared.session") : t("shared.sessions")}`;

  return (
    <div className="border-b border-border/50 px-4 pb-4 pt-5 sm:px-5">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-txt-1 first-letter:uppercase">
            {new Date(year, month, 1).toLocaleDateString(dateLocale(), { month: "long" })}
          </h2>
          <span className="text-sm font-medium text-txt-3">{year}</span>
        </div>
        <div className="flex items-center gap-1">
          {!isCurrentMonthView && (
            <button
              onClick={onGoToday}
              className="mr-1 rounded-lg px-2 py-1 text-xs font-medium text-txt-2 transition-colors hover:bg-(--tapiz-bg-surface-muted) hover:text-txt-1"
            >
              {t("shared.today")}
            </button>
          )}
          <button onClick={onPrev} aria-label={t("shared.previousMonth")} className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/55 bg-ink-100/45 text-txt-2 transition-colors hover:border-border-hi hover:text-txt-1">
            <ChevronLeft size={15} />
          </button>
          <button onClick={onNext} aria-label={t("shared.nextMonth")} className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/55 bg-ink-100/45 text-txt-2 transition-colors hover:border-border-hi hover:text-txt-1">
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className="rounded-full border border-border/50 bg-ink-100/45 px-2.5 py-1 text-xs text-txt-3">{sessionLabel}</span>
        {!loading && typesThisMonth.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {typesThisMonth.map((type) => (
              <span key={type} className="flex items-center gap-1 text-xs text-txt-2">
                <span className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT_LEGEND[type] ?? "bg-txt-4"}`} />
                {t(`attendance:sessionTypes.${type}`, { defaultValue: type })}
              </span>
            ))}
          </div>
        )}
      </div>

      {showAttendance && (
        <div className="mt-3 flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-xs text-txt-2">
            <span className="w-1.5 h-1.5 rounded-full bg-good" />
            {t("shared.present")}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-txt-2">
            <span className="w-1.5 h-1.5 rounded-full bg-warn" />
            {t("shared.absent")}
          </span>
        </div>
      )}
    </div>
  );
}
