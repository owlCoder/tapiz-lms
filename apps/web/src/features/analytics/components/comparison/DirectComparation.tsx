import { Compare } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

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
  avgA, avgB, enrolledA, enrolledB, sessionsA, sessionsB,
  atRiskA, atRiskB, threshA, threshB, nameA, nameB,
  totalAttendancesA, totalAttendancesB, totalAbsencesA, totalAbsencesB,
}: DirectComparisonProps) {
  const { t } = useNamespace('analytics');

  const shortNameA = nameA.length > 15 ? nameA.slice(0, 15) + "…" : nameA;
  const shortNameB = nameB.length > 15 ? nameB.slice(0, 15) + "…" : nameB;

  const getComparisonLabels = (valA: number, valB: number, higherIsBetter: boolean) => {
    if (valA === valB) return { labelA: "", labelB: "" };
    const aIsBetter = higherIsBetter ? valA > valB : valA < valB;
    if (aIsBetter) {
      return { labelA: higherIsBetter ? t("compare.more") : t("compare.less"), labelB: higherIsBetter ? t("compare.less") : t("compare.more") };
    } else {
      return { labelA: higherIsBetter ? t("compare.less") : t("compare.more"), labelB: higherIsBetter ? t("compare.more") : t("compare.less") };
    }
  };

  const metrics = [
    { key: "attendance", label: t("compare.avgAttendance"), unit: "%", valueA: avgA, valueB: avgB, higherIsBetter: true, danger: false },
    { key: "enrolled", label: t("compare.enrolledStudents"), unit: "", valueA: enrolledA, valueB: enrolledB, higherIsBetter: true, danger: false },
    { key: "sessions", label: t("compare.heldSessions"), unit: "", valueA: sessionsA, valueB: sessionsB, higherIsBetter: true, danger: false },
    { key: "atrisk", label: t("compare.atRiskStudents"), unit: "", valueA: atRiskA, valueB: atRiskB, higherIsBetter: false, danger: true, subtitle: t("compare.thresholds", { a: threshA, b: threshB }) },
    { key: "total_att", label: t("compare.totalPresences"), unit: "", valueA: totalAttendancesA, valueB: totalAttendancesB, higherIsBetter: true, danger: false },
    { key: "avg_abs", label: t("compare.avgAbsences"), unit: "", valueA: totalAbsencesA, valueB: totalAbsencesB, higherIsBetter: false, danger: true },
  ];

  const moreLabel = t("compare.more");

  return (
    <div className="rounded-2xl border border-border/55 bg-ink-200/72 p-5 shadow-[0_16px_42px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-3 mb-5">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
          <Compare size={16} />
        </div>
        <div>
          <h3 className="text-base font-semibold text-txt-1">{t("compare.title")}</h3>
          <p className="mt-0.5 text-xs text-primary-300">{t("compare.subtitle")}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {metrics.map((metric) => {
          const { labelA, labelB } = getComparisonLabels(metric.valueA, metric.valueB, metric.higherIsBetter);

          return (
            <div key={metric.key} className="rounded-xl border border-border/50 bg-ink-100/45 p-3.5 transition-colors hover:border-primary-300/28 hover:bg-ink-300/55">
              <div className="text-center mb-2">
                <div className="text-xs font-semibold text-txt-4">{metric.label}</div>
                {metric.subtitle && <div className="mt-0.5 text-[10px] text-txt-4">{metric.subtitle}</div>}
              </div>

              <div className="flex items-stretch gap-2">
                <div className="flex-1 text-center pr-2">
                  <div className="truncate text-[10px] text-txt-4" title={nameA}>{shortNameA}</div>
                  <div className={`mt-1 text-base font-bold ${metric.danger ? "text-warn" : "text-txt-1"}`}>
                    {metric.valueA}{metric.unit}
                  </div>
                  <div className="text-[10px] font-medium mt-0.5">
                    {labelA && (
                      <span className={`px-1.5 py-0.5 ${labelA === moreLabel ? "rounded-full bg-good/10 text-good" : "rounded-full bg-signal-400/10 text-signal-400"}`}>
                        {labelA}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex self-center rounded bg-primary-300/8 px-1 text-xs font-semibold text-primary-300">
                  {t("compare.vs")}
                </div>

                <div className="flex-1 text-center pl-2">
                  <div className="truncate text-[10px] text-txt-4" title={nameB}>{shortNameB}</div>
                  <div className={`mt-1 text-base font-bold ${metric.danger ? "text-warn" : "text-txt-1"}`}>
                    {metric.valueB}{metric.unit}
                  </div>
                  <div className="text-[10px] font-medium mt-0.5">
                    {labelB && (
                      <span className={`px-1.5 py-0.5 ${labelB === moreLabel ? "rounded-full bg-good/10 text-good" : "rounded-full bg-signal-400/10 text-signal-400"}`}>
                        {labelB}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {metric.valueA === metric.valueB && (
                <div className="mt-1 border-t border-border pt-2 text-center text-[10px] text-txt-4">
                  {t("compare.equal")}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
