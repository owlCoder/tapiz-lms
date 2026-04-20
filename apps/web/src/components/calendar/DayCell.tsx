// components/ui/calendar/DayCell.tsx
import { toDateKey } from "../../helpers/dateTimeHelpers";
import { TYPE_COLORS, SessionType } from "../../constants/SessionTypes";

export interface DayCellSession {
  id: string | number;
  sessionNumber: number;
  sessionType: SessionType;
  attended?: boolean;          // optional: for student view
}

export interface DayCellProps {
  date: Date;
  isCurrentMonth: boolean;
  sessions: DayCellSession[];
  onSelect?: (date: Date, sessions: DayCellSession[]) => void;
  attendanceMode?: 'none' | 'item' | 'dot' | 'dot-per-session';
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
  attendanceMode = 'none',
  maxSessionsPreview = 2,
  isToday: forceToday,
  className = '',
  disabled = false,
}: DayCellProps) {
  const hasSessions = sessions.length > 0;
  const isToday = forceToday ?? (toDateKey(date) === toDateKey(new Date()));

  // For 'dot' mode: check if any session is attended
  let hasAnyAttended = false;
  let hasAnySession = false;
  if (attendanceMode === 'dot') {
    hasAnyAttended = sessions.some(s => s.attended === true);
    hasAnySession = sessions.some(s => s.attended !== undefined);
  }

  const handleClick = () => {
    if (!disabled && hasSessions && onSelect) onSelect(date, sessions);
  };

  const visible = sessions.slice(0, maxSessionsPreview);
  const overflow = sessions.length - maxSessionsPreview;

  return (
    <button
      onClick={handleClick}
      disabled={disabled || !hasSessions}
      className={`
        relative min-h-21 p-1.5 rounded-xl text-left transition-all w-full
        ${isCurrentMonth ? 'bg-white' : 'bg-gray-50'}
        ${hasSessions && !disabled ? 'hover:shadow-sm hover:ring-1 hover:ring-primary-200 cursor-pointer' : 'cursor-default'}
        ${isToday ? 'ring-2 ring-primary-400' : ''}
        ${className}
      `}
    >
      <span className={`text-xs font-semibold block mb-1 ${isToday ? 'text-primary-700' : isCurrentMonth ? 'text-gray-600' : 'text-gray-300'}`}>
        {date.getDate()}
      </span>

      {hasSessions && (
        <div className="flex flex-col gap-0.5">
          {visible.map(session => {
            const color = TYPE_COLORS[session.sessionType] ?? "bg-gray-100 text-gray-600";
            const showItemAttendance = attendanceMode === 'item' && session.attended !== undefined;
            return (
              <div key={session.id} className="flex items-center gap-1">
                <span className={`block text-[10px] font-medium px-1 rounded leading-tight truncate flex-1 min-w-0 ${color} ${showItemAttendance && !session.attended ? 'opacity-50 line-through' : ''}`}>
                  T{session.sessionNumber}
                </span>
                {attendanceMode === 'dot-per-session' && session.attended !== undefined && (
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${session.attended ? 'bg-emerald-400' : 'bg-red-300'}`} />
                )}
              </div>
            );
          })}
          {overflow > 0 && <span className="text-[9px] text-gray-400 px-1">+{overflow}</span>}
        </div>
      )}

      {attendanceMode === 'dot' && hasAnySession && (
        <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${hasAnyAttended ? 'bg-emerald-400' : 'bg-red-300'}`} />
      )}
    </button>
  );
}