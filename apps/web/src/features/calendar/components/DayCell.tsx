// components/ui/calendar/DayCell.tsx
import { toDateKey } from "../../../utils/date";
import { TYPE_DOT_LEGEND, SessionType } from "../../../constants/SessionTypes";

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
        "relative flex aspect-square w-full flex-col items-center justify-start rounded-xl border border-transparent px-0.5 pb-1 pt-2 transition-all duration-150",
        // `disabled` days must not fade: a day with no sessions is still a
        // readable date, and today especially must keep its filled contrast.
        // Only out-of-month days are de-emphasised.
        !isCurrentMonth ? "opacity-40" : "",
        isWeekend && isCurrentMonth && !isToday ? "bg-ink-100/40" : "",
        // Today keeps its own filled treatment on hover: the generic hover
        // background below is a translucent tint that would otherwise wash
        // over the fill and leave the white day number unreadable.
        hasSessions && !disabled
          ? isToday
            ? "cursor-pointer group hover:brightness-110"
            : "cursor-pointer group hover:border-primary-300/25 hover:bg-(--tapiz-selected-soft)"
          : "cursor-default",
        isToday ? "border-primary-500 bg-primary-500 shadow-sm" : "",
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
              ? "text-txt-2"
              : "text-txt-1"
            : "text-txt-3",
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
              : TYPE_DOT_LEGEND[session.sessionType] ?? "bg-gray-400";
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
              className={`text-[0.5rem] font-bold leading-none ${
                isToday ? "text-white/70" : "text-txt-3"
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
            const dotColor = isToday ? "bg-white/75" : TYPE_DOT_LEGEND[session.sessionType] ?? "bg-gray-400";
            return (
              <span
                key={session.id}
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`}
              />
            );
          })}
          {overflow > 0 && (
            <span className={`text-[0.5rem] font-bold leading-none ${isToday ? "text-white/70" : "text-txt-3"}`}>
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
            hasAnyAttended ? "bg-good" : "bg-warn",
            isToday ? "ring-1 ring-white" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      )}
    </button>
  );
}
