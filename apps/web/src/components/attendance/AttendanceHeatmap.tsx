// components/attendance/StudentAttendanceHeatmap.tsx
import { useMemo } from "react";
import type { MyAttendance } from "../../models/attendance/Attendance";

interface Props {
  attendances: MyAttendance[];
  totalSessions: number;
}

export function StudentAttendanceHeatmap({ attendances, totalSessions }: Props) {
  const attendedSet = useMemo(
    () => new Set(attendances.map(a => a.session.sessionNumber)),
    [attendances]
  );

  const cells = Array.from({ length: totalSessions }, (_, i) => i + 1);

  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider mb-3">
        Mapa prisustva po terminu
      </h4>
      <div className="flex flex-wrap gap-1.5">
        {cells.map((n) => {
          const present = attendedSet.has(n);
          return (
            <div
              key={n}
              title={`Termin ${n} — ${present ? "Prisutan" : "Izostao"}`}
              className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold transition-all duration-200 hover:scale-125 hover:z-10 cursor-default ${
                present
                  ? "bg-primary-600/90 text-white shadow-sm"
                  : "bg-gray-100 text-gray-400"
              }`}
              style={{ animation: "var(--animate-bounce-in)", animationDelay: `${n * 25}ms` }}
            >
              {n}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-3">
        <div className="flex items-center gap-1.5 text-xs">
          <div className="w-3 h-3 rounded bg-primary-700" /> Prisutan
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <div className="w-3 h-3 rounded bg-gray-100 border border-gray-200" /> Izostao
        </div>
      </div>
    </div>
  );
}