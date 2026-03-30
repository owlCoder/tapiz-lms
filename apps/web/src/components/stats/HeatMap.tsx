import type { AttendanceMatrix } from "../../models/attendance/AttendanceStats";

function heatColor(present: boolean) {
  return present ? "#16a34a" : "#f1f5f9";
}

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export function HeatMap({ matrix }: { matrix: AttendanceMatrix }) {
  const { sessionNumbers, rows, totalSessions } = matrix;

  if (rows.length === 0 || sessionNumbers.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">Nema podataka za prikaz.</p>;
  }

  const CELL = 28, LABEL_W = 160, HEAD_H = 36;
  const svgW = LABEL_W + sessionNumbers.length * CELL + 60;
  const svgH = HEAD_H + rows.length * CELL + 8;

  return (
    <div className="overflow-x-auto">
      <svg width={svgW} height={svgH} style={{ display: "block", minWidth: svgW }}>
        {sessionNumbers.map((sn, ci) => (
          <text key={`h-${sn}`} x={LABEL_W + ci * CELL + CELL / 2} y={HEAD_H - 8}
            textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="monospace">T{sn}</text>
        ))}

        {rows.map((row, ri) => {
          const ratio = pct(row.totalCount, totalSessions);
          const y = HEAD_H + ri * CELL;
          return (
            <g key={row.studentId}>
              <text x={LABEL_W - 8} y={y + CELL / 2 + 4} textAnchor="end" fontSize={10} fill="#475569" fontFamily="system-ui">
                {row.lastName} {row.firstName[0]}.
              </text>
              {sessionNumbers.map((sn, ci) => {
                const present = row.sessions[sn] ?? false;
                const cx = LABEL_W + ci * CELL;
                return (
                  <g key={`${row.studentId}-${sn}`}>
                    <rect x={cx + 2} y={y + 2} width={CELL - 4} height={CELL - 4} rx={4}
                      fill={heatColor(present)} stroke={present ? "#16a34a" : "#e2e8f0"} strokeWidth={0.5} />
                    {present && (
                      <polyline
                        points={`${cx + 8},${y + CELL / 2 + 1} ${cx + CELL / 2 - 1},${y + CELL - 8} ${cx + CELL - 6},${y + 8}`}
                        fill="none" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                    )}
                  </g>
                );
              })}
              <text x={LABEL_W + sessionNumbers.length * CELL + 6} y={y + CELL / 2 + 4} fontSize={10}
                fill={ratio >= 70 ? "#16a34a" : ratio >= 40 ? "#d97706" : "#dc2626"}
                fontWeight="600" fontFamily="monospace">{ratio}%</text>
            </g>
          );
        })}

        {sessionNumbers.map((_, ci) => (
          <line key={`sep-${ci}`} x1={LABEL_W + ci * CELL} y1={HEAD_H}
            x2={LABEL_W + ci * CELL} y2={HEAD_H + rows.length * CELL} stroke="#f1f5f9" strokeWidth={1} />
        ))}
      </svg>
    </div>
  );
}
