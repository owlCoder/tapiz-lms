import { useMemo, useState } from "react";
import { Surface } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockAttendanceTrend } from "../../models/mockAttendanceTrend";

const VIEW_W = 320;
const VIEW_H = 110;
const MIN_PCT = 60;

export function AttendanceTrendDemo() {
  const { t } = useNamespace("productTour");
  const [subjects] = useState(() => buildMockAttendanceTrend(t));
  const [activeId, setActiveId] = useState(subjects[0].id);

  const active = subjects.find((subject) => subject.id === activeId) ?? subjects[0];

  const { path, area, last, delta } = useMemo(() => {
    const points = active.points;
    const stepX = VIEW_W / (points.length - 1);
    const toY = (pct: number) => VIEW_H - ((pct - MIN_PCT) / (100 - MIN_PCT)) * VIEW_H;
    const coords = points.map((point, index) => `${index * stepX},${toY(point.attendancePct)}`);

    return {
      path: `M ${coords.join(" L ")}`,
      area: `M 0,${VIEW_H} L ${coords.join(" L ")} L ${VIEW_W},${VIEW_H} Z`,
      last: points[points.length - 1].attendancePct,
      delta: points[points.length - 1].attendancePct - points[0].attendancePct,
    };
  }, [active]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {subjects.map((subject) => (
          <button
            key={subject.id}
            type="button"
            onClick={() => setActiveId(subject.id)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              subject.id === activeId
                ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-primary-300"
                : "border-border/55 bg-ink-200/70 text-txt-3 hover:bg-ink-100/40"
            }`}
          >
            {subject.name}
          </button>
        ))}
      </div>

      <Surface radius="lg" padding="lg" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-txt-1">{t("demoLabels.trendTitle")}</p>
            <p className="text-xs text-txt-4">{t("demoLabels.trendRange", { weeks: active.points.length })}</p>
          </div>
          <div className="text-right">
            <strong className="block text-2xl text-txt-1">{last}%</strong>
            <span className={`text-xs font-semibold ${delta >= 0 ? "text-good" : "text-warn"}`}>
              {delta >= 0 ? "+" : ""}{delta} {t("demoLabels.trendSinceStart")}
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="none"
          className="h-32 w-full"
          role="img"
          aria-label={t("demoLabels.trendChartAria", { subject: active.name })}
        >
          <defs>
            <linearGradient id="lp-tour-trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-primary-300)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--color-primary-300)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#lp-tour-trend-fill)" />
          <path d={path} fill="none" stroke="var(--color-primary-300)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        </svg>

        <div className="flex justify-between text-2xs text-txt-4">
          {active.points.map((point) => (
            <span key={point.week}>{t("demoLabels.trendWeek", { week: point.week })}</span>
          ))}
        </div>
      </Surface>
    </div>
  );
}
