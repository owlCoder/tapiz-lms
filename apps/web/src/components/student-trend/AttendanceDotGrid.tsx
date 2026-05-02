// Dot grid showing per-session attendance status, grouped by session type.
interface DotEntry {
  sessionId: number;
  sessionNumber: number;
  wasPresent: boolean;
}

interface Props {
  sessionsByType: Record<string, DotEntry[]>;
}

export function AttendanceDotGrid({ sessionsByType }: Props) {
  const sessionTypes = Object.keys(sessionsByType).sort();
  if (sessionTypes.length === 0) return null;

  return (
    <div className="mb-5">
      <p className="text-xs font-medium text-gray-700 mb-2">Prisustvo po terminima</p>
      <div className="space-y-3">
        {sessionTypes.map((type) => {
          const dots = sessionsByType[type];
          const typePresent = dots.filter((d) => d.wasPresent).length;
          const typePct = dots.length > 0 ? Math.round((typePresent / dots.length) * 100) : 0;
          return (
            <div key={type}>
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] text-primary-600">{type}</p>
                <p className="text-[10px] text-gray-400 font-mono">
                  {typePresent}/{dots.length} · {typePct}%
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {dots.map(({ sessionId, sessionNumber, wasPresent }) => (
                  <div key={sessionId}
                    title={`${type} termin ${sessionNumber}: ${wasPresent ? "Prisutan" : "Odsutan"}`}
                    className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center transition-all cursor-default ${
                      wasPresent
                        ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                        : "bg-red-100 text-red-600 border border-red-200"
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
