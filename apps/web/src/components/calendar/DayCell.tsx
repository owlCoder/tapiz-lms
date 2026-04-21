// components/ui/calendar/DayCell.tsx
import { toDateKey } from "../../helpers/dateTimeHelpers";
import { TYPE_COLORS, SessionType } from "../../constants/SessionTypes";

export interface DayCellSession {
  id: string | number;
  sessionNumber: number;
  sessionType: SessionType;
  attended?: boolean;
}

export interface DayCellProps {
  date: Date;
  isCurrentMonth: boolean;
  sessions: DayCellSession[];
  onSelect?: (date: Date, sessions: DayCellSession[]) => void;
  attendanceMode?: "none" | "item" | "dot" | "dot-per-session";
  maxSessionsPreview?: number;
  isToday?: boolean;
  className?: string;
  disabled?: boolean;
}

// Solid dot colors per session type
const TYPE_DOT: Record<SessionType, string> = {
  Predavanja: "bg-emerald-500",
  "Računarske vežbe": "bg-primary-500",
  "Auditorne vežbe": "bg-violet-500",
  "Labaratorijske vežbe": "bg-amber-500",
};

// Suppress unused import warning — TYPE_COLORS still exported from SessionTypes
void TYPE_COLORS;

export function DayCell({
  date,
  isCurrentMonth,
  sessions,
  onSelect,
  attendanceMode = "none",
  maxSessionsPreview = 3,
  isToday: forceToday,
  className = "",
  disabled = false,
}: DayCellProps) {
  const hasSessions = sessions.length > 0;
  const isToday = forceToday ?? (toDateKey(date) === toDateKey(new Date()));
  const isWeekend = date.getDay() === 0 || date.getDay() === 6;

  let hasAnyAttended = false;
  let hasAnySession = false;
  if (attendanceMode === "dot") {
    hasAnyAttended = sessions.some((s) => s.attended === true);
    hasAnySession = sessions.some((s) => s.attended !== undefined);
  }

  const handleClick = () => {
    if (!disabled && hasSessions && onSelect) onSelect(date, sessions);
  };

  const visibleDots = sessions.slice(0, maxSessionsPreview);
  const overflow = sessions.length - maxSessionsPreview;

  return (
    <button
      onClick={handleClick}
      disabled={disabled || !hasSessions}
      className={[
        "relative flex flex-col items-center justify-start pt-1.5 pb-1 px-0.5",
        "rounded-xl w-full aspect-square transition-all duration-150",
        !isCurrentMonth ? "opacity-25" : "",
        isWeekend && isCurrentMonth && !isToday ? "bg-primary-50" : "",
        hasSessions && !disabled ? "hover:bg-primary-100 cursor-pointer group" : "cursor-default",
        isToday ? "bg-primary-600 shadow-lg shadow-primary-300/30" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Day number */}
      <span
        className={[
          "text-xs font-semibold leading-none mb-1.5",
          isToday
            ? "text-white"
            : isCurrentMonth
            ? isWeekend
              ? "text-gray-500"
              : "text-gray-700"
            : "text-gray-400",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {date.getDate()}
      </span>

      {/* Session type dots */}
      {hasSessions && attendanceMode !== "dot" && (
        <div className="flex items-center gap-0.5 flex-wrap justify-center max-w-full">
          {visibleDots.map((session) => {
            const dotColor = isToday
              ? "bg-white/75"
              : TYPE_DOT[session.sessionType] ?? "bg-gray-400";
            const dimmed =
              (attendanceMode === "item" || attendanceMode === "dot-per-session") &&
              session.attended === false;
            return (
              <span
                key={session.id}
                className={[
                  "w-1.5 h-1.5 rounded-full shrink-0 transition-transform group-hover:scale-125",
                  dotColor,
                  dimmed ? "opacity-30" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            );
          })}
          {overflow > 0 && (
            <span
              className={`text-[8px] font-bold leading-none ${
                isToday ? "text-white/70" : "text-gray-400"
              }`}
            >
              +{overflow}
            </span>
          )}
        </div>
      )}

      {/* dot mode: single attendance indicator */}
      {attendanceMode === "dot" && hasSessions && (
        <div className="flex items-center gap-0.5 flex-wrap justify-center max-w-full">
          {visibleDots.map((session) => {
            const dotColor = isToday ? "bg-white/75" : TYPE_DOT[session.sessionType] ?? "bg-gray-400";
            return (
              <span
                key={session.id}
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}
              />
            );
          })}
          {overflow > 0 && (
            <span className={`text-[8px] font-bold leading-none ${isToday ? "text-white/70" : "text-gray-400"}`}>
              +{overflow}
            </span>
          )}
        </div>
      )}

      {/* Attendance status dot */}
      {attendanceMode === "dot" && hasAnySession && (
        <span
          className={[
            "absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full",
            hasAnyAttended ? "bg-emerald-400" : "bg-red-400",
            isToday ? "ring-1 ring-white" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      )}
    </button>
  );
}