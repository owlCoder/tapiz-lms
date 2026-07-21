// Aggregate stats row shown above the per-subject transcript sections.
import { useTranslation } from "react-i18next";
import { DonutMetric, BookOpen, Calendar, Table } from "@tapizlabs/ui";
import type { TranscriptSummary } from "../models";

interface TranscriptSummaryHeaderProps {
  summary: TranscriptSummary;
}

export function TranscriptSummaryHeader({ summary }: TranscriptSummaryHeaderProps) {
  const { t } = useTranslation("transcript");

  const metrics = [
    { icon: <BookOpen size={17} />, label: t("summary.subjectsCount"), value: summary.subjectsCount },
    { icon: <Calendar size={17} />, label: t("summary.sessionsCount"), value: summary.overallTotalSessionsAllTime },
    { icon: <Table size={17} />, label: t("summary.sheetsCount"), value: summary.sheetsCount },
  ];

  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm sm:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-primary-300">
        <Table className="absolute -right-10 -top-12 h-40 w-40 rotate-12 opacity-[0.05]" />
      </div>
      <div className="relative grid items-center gap-4 lg:grid-cols-[220px_repeat(3,minmax(0,1fr))]">
        <div className="flex items-center justify-center rounded-2xl border border-border/50 bg-ink-300/30 p-3 lg:justify-start">
          <DonutMetric
            value={summary.overallAttendedAllTime}
            max={Math.max(summary.overallTotalSessionsAllTime, 1)}
            caption={t("summary.overallAttendance")}
            size={104}
          />
        </div>
        {metrics.map((metric) => (
          <div key={metric.label} className="flex min-h-24 items-center gap-3 rounded-2xl border border-border/50 bg-ink-100/55 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/9 text-primary-300">
              {metric.icon}
            </span>
            <div>
              <p className="text-xs font-medium text-txt-3">{metric.label}</p>
              <p className="mt-1 font-display text-2xl font-semibold text-txt-1">{metric.value}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
