// components/comparison/DirectComparison.tsx
import { BarChart } from "../../components/icons";

interface DirectComparisonProps {
  avgA: number;
  avgB: number;
  enrolledA: number;
  enrolledB: number;
  sessionsA: number;
  sessionsB: number;
  atRiskA: number;
  atRiskB: number;
  threshA: number;
  threshB: number;
  nameA: string;
  nameB: string;
  totalAttendancesA: number;
  totalAttendancesB: number;
  totalAbsencesA: number;
  totalAbsencesB: number;
}

export function DirectComparison({
  avgA,
  avgB,
  enrolledA,
  enrolledB,
  sessionsA,
  sessionsB,
  atRiskA,
  atRiskB,
  threshA,
  threshB,
  nameA,
  nameB,
  totalAttendancesA,
  totalAttendancesB,
  totalAbsencesA,
  totalAbsencesB,
}: DirectComparisonProps) {
  const shortNameA = nameA.length > 15 ? nameA.slice(0, 15) + "…" : nameA;
  const shortNameB = nameB.length > 15 ? nameB.slice(0, 15) + "…" : nameB;

  const getComparisonLabels = (valA: number, valB: number, higherIsBetter: boolean) => {
    if (valA === valB) return { labelA: "", labelB: "" };
    const aIsBetter = higherIsBetter ? valA > valB : valA < valB;
    if (aIsBetter) {
      return { labelA: higherIsBetter ? "Više" : "Manje", labelB: higherIsBetter ? "Manje" : "Više" };
    } else {
      return { labelA: higherIsBetter ? "Manje" : "Više", labelB: higherIsBetter ? "Više" : "Manje" };
    }
  };

  const metrics = [
    {
      key: "attendance",
      label: "Prosečno prisustvo",
      unit: "%",
      valueA: avgA,
      valueB: avgB,
      higherIsBetter: true,
      danger: false,
    },
    {
      key: "enrolled",
      label: "Upisanih studenata",
      unit: "",
      valueA: enrolledA,
      valueB: enrolledB,
      higherIsBetter: true,
      danger: false,
    },
    {
      key: "sessions",
      label: "Održanih termina",
      unit: "",
      valueA: sessionsA,
      valueB: sessionsB,
      higherIsBetter: true,
      danger: false,
    },
    {
      key: "atrisk",
      label: "At-risk studenti",
      unit: "",
      valueA: atRiskA,
      valueB: atRiskB,
      higherIsBetter: false,
      danger: true,
      subtitle: `prag ${threshA} / ${threshB}`,
    },
    {
      key: "total_att",
      label: "Ukupno prisustava",
      unit: "",
      valueA: totalAttendancesA,
      valueB: totalAttendancesB,
      higherIsBetter: true,
      danger: false,
    },
    {
      key: "avg_abs",
      label: "Prosečno izostanaka",
      unit: "",
      valueA: totalAbsencesA,
      valueB: totalAbsencesB,
      higherIsBetter: false,
      danger: true,
    },
  ];

  return (
    <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          <BarChart size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">Direktno poređenje</h3>
          <p className="text-xs text-primary-600 mt-0.5">Uporedni pregled ključnih pokazatelja</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {metrics.map((metric) => {
          const { labelA, labelB } = getComparisonLabels(
            metric.valueA,
            metric.valueB,
            metric.higherIsBetter
          );

          return (
            <div
              key={metric.key}
              className="rounded-xl border border-primary-100 bg-white p-3 transition-all hover:shadow-sm"
            >
              {/* Single metric label at the top */}
              <div className="text-center mb-2">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {metric.label}
                </div>
                {metric.subtitle && (
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {metric.subtitle}
                  </div>
                )}
              </div>

              <div className="flex items-stretch gap-2">
                {/* Left side: Subject A */}
                <div className="flex-1 text-center border-r border-primary-100 pr-2">
                  <div className="text-[10px] text-gray-400 truncate" title={nameA}>
                    {shortNameA}
                  </div>
                  <div className={`text-base font-bold ${metric.danger ? "text-red-600" : "text-gray-900"} mt-1`}>
                    {metric.valueA}{metric.unit}
                  </div>
                  <div className="text-[10px] font-medium mt-0.5">
                    {labelA && (
                      <span className={`px-1.5 py-0.5 rounded-full ${labelA === "Više" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {labelA}
                      </span>
                    )}
                  </div>
                </div>

                {/* VS separator */}
                <div className="flex items-center justify-center text-xs text-gray-400 font-mono bg-primary-50 px-1 rounded self-center">
                  VS
                </div>

                {/* Right side: Subject B */}
                <div className="flex-1 text-center pl-2">
                  <div className="text-[10px] text-gray-400 truncate" title={nameB}>
                    {shortNameB}
                  </div>
                  <div className={`text-base font-bold ${metric.danger ? "text-red-600" : "text-gray-900"} mt-1`}>
                    {metric.valueB}{metric.unit}
                  </div>
                  <div className="text-[10px] font-medium mt-0.5">
                    {labelB && (
                      <span className={`px-1.5 py-0.5 rounded-full ${labelB === "Više" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {labelB}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {metric.valueA === metric.valueB && (
                <div className="text-center text-[10px] text-gray-400 pt-2 mt-1 border-t border-primary-50">
                  izjednačeno
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}