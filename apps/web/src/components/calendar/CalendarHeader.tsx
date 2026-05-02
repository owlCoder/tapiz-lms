// Month navigation header with session count and type legend.
import { ChevronLeft, ChevronRight } from "../icons";
import type { SessionType } from "../../constants/SessionTypes";
import { MONTH_NAMES } from "../../utils/date";

const TYPE_DOT_LEGEND: Record<SessionType, string> = {
  Predavanja: "bg-emerald-500",
  "Računarske vežbe": "bg-primary-500",
  "Auditorne vežbe": "bg-violet-500",
  "Labaratorijske vežbe": "bg-amber-500",
};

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
  year,
  month,
  sessionCount,
  typesThisMonth,
  showAttendance,
  loading,
  isCurrentMonthView,
  onPrev,
  onNext,
  onGoToday,
}: CalendarHeaderProps) {
  return (
    <div className="px-4 pt-4 pb-3 border-b border-gray-200">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-bold text-gray-900 tracking-tight">
            {MONTH_NAMES[month]}
          </h2>
          <span className="text-xs font-medium text-gray-400">{year}</span>
        </div>
        <div className="flex items-center gap-1">
          {!isCurrentMonthView && (
            <button
              onClick={onGoToday}
              className="text-xs font-medium text-primary-600 hover:text-primary-700 px-2 py-1 rounded-lg hover:bg-primary-50 transition-colors mr-1"
            >
              Danas
            </button>
          )}
          <button
            onClick={onPrev}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
          >
            <ChevronLeft size={13} />
          </button>
          <button
            onClick={onNext}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
          >
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      {/* Count + type legend */}
      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
        <span className="text-xs text-gray-400">
          {loading
            ? "Učitavanje..."
            : sessionCount === 0
              ? "Nema termina ovog meseca"
              : `${sessionCount} ${sessionCount === 1 ? "termin" : "termina"}`}
        </span>
        {!loading && typesThisMonth.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {typesThisMonth.map((t) => (
              <span key={t} className="flex items-center gap-1 text-xs text-gray-500">
                <span className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT_LEGEND[t] ?? "bg-gray-400"}`} />
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {showAttendance && (
        <div className="flex items-center gap-4 mt-2">
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Prisutan
          </span>
          <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            Odsutan
          </span>
        </div>
      )}
    </div>
  );
}
