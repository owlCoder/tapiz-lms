import { useTranslation } from "react-i18next";
import { numVal, effectivePassThreshold } from "../../../utils/scoreSheet";
import { SheetFull } from "../../../shared/models/SheetFull";

export function StatsPanel({ sheet }: { sheet: SheetFull }) {
  const { t } = useTranslation("scoresheet");
  const numCols = sheet.columns.filter((c) => c.type !== "text");
  if (numCols.length === 0)
    return (
      <div className="text-center text-gray-400 py-6 text-sm">
        {t("stats.noNumericCols")}
      </div>
    );

  const formatNumber = (value: number): string => {
    const rounded = Math.round(value * 100) / 100;
    return rounded % 1 === 0 ? rounded.toString() : rounded.toFixed(2);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {numCols.map((col) => {

        const vals = sheet.rows
          .map((r) => numVal(r.computedCells[col.id]))
          .filter((v): v is number => v !== null && !isNaN(v));

        if (!vals.length) return null;

        const sum = vals.reduce((a, b) => a + b, 0);
        const avg = sum / vals.length;
        const max = Math.max(...vals);
        const min = Math.min(...vals);
        // Effective pass threshold: explicit passThreshold, else 51% of maxPoints.
        const passThreshold = effectivePassThreshold(col);
        const pass =
          passThreshold != null
            ? vals.filter((v) => v >= passThreshold).length
            : null;
        const pct =
          col.maxPoints != null && !isNaN(avg)
            ? Math.round((avg / col.maxPoints) * 100)
            : null;

        const buckets = [0, 0, 0, 0];
        if (col.maxPoints) {
          vals.forEach((v) => {
            const p = v / col.maxPoints!;
            if (p < 0.25) buckets[0]++;
            else if (p < 0.5) buckets[1]++;
            else if (p < 0.75) buckets[2]++;
            else buckets[3]++;
          });
        }
        const maxB = Math.max(...buckets, 1);

        return (
          <div key={col.id} className="card p-4">
            <div className="flex items-center justify-between mb-3">
              {/* Header with icon, title, and subtitle */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50 text-sm">
                  {col.type === "number" ? <>123</> : col.type === "formula" ? <>f<sub>X</sub></> : <>T</>}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900">
                    {col.name}
                  </h3>
                  <p className="text-xs text-primary-600 mt-0.5">
                    {t("stats.maxPoints")}: {col.maxPoints ?? t("stats.noMax")}
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <p className="text-lg font-bold text-primary-700">
                  {isNaN(avg) ? "0" : formatNumber(avg)}
                </p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">
                  {t("stats.avg")}
                </p>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <p className="text-lg font-bold" style={{ color: "var(--color-good, #4ade80)" }}>{formatNumber(max)}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">
                  {t("stats.max")}
                </p>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded-lg">
                <p className="text-lg font-bold" style={{ color: "var(--color-warn, #fb923c)" }}>{formatNumber(min)}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide">
                  {t("stats.min")}
                </p>
              </div>
              {pass !== null && (
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <p className="text-lg font-bold text-sky-600">
                    {pass}/{vals.length}
                  </p>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide">
                    {t("stats.passed", { threshold: formatNumber(passThreshold!) })}
                  </p>
                </div>
              )}
            </div>
            {pct !== null && (
              <div className="mb-3">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>{t("averagePerformance")}</span>
                  <span>{pct}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${pct >= 70 ? "bg-green-500/70" : pct >= 50 ? "bg-amber-500/70" : "bg-red-500/70"
                      }`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            )}
            {col.maxPoints != null && (
              <div>
                <p className="text-[10px] text-txt-4 uppercase tracking-wide font-mono font-semibold mb-3">
                  {t("stats.distribution")}
                </p>
                <div className="flex items-end gap-2 h-20">
                  {buckets.map((b, i) => {
                    const rangeKeys = ["stats.range0","stats.range1","stats.range2","stats.range3"] as const;
                    const colors = [
                      "var(--color-danger, #f87171)",
                      "var(--color-warn, #fb923c)",
                      "#a3c4a0",
                      "var(--color-good, #4ade80)",
                    ];
                    const barH = Math.round((b / maxB) * 56) + 4;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                        <span className="text-[11px] font-semibold text-txt-2 tabular-nums">{b}</span>
                        <div
                          className="w-full rounded-t transition-all duration-300"
                          style={{ height: `${barH}px`, backgroundColor: colors[i] }}
                        />
                        <span className="text-[9px] text-txt-4 truncate w-full text-center">
                          {t(rangeKeys[i])}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
