// Aggregate stats row shown above the per-subject transcript sections.
import { useTranslation } from "react-i18next";
import { DonutMetric } from "@tapizlabs/ui";
import type { TranscriptSummary } from "../models";

interface TranscriptSummaryHeaderProps {
  summary: TranscriptSummary;
}

export function TranscriptSummaryHeader({ summary }: TranscriptSummaryHeaderProps) {
  const { t } = useTranslation("transcript");

  return (
    <div className="card flex flex-col sm:flex-row items-center gap-6">
      <DonutMetric
        value={summary.overallAttendedAllTime}
        max={Math.max(summary.overallTotalSessionsAllTime, 1)}
        caption={t("summary.overallAttendance")}
        size={104}
      />
      <div className="flex-1 grid grid-cols-2 gap-3 w-full">
        <div className="bg-ink-100 rounded-xl p-3 space-y-1 border border-border/50">
          <p className="text-xs text-txt-3">{t("summary.subjectsCount")}</p>
          <p className="text-2xl font-display font-semibold text-txt-1">{summary.subjectsCount}</p>
        </div>
        <div className="bg-ink-100 rounded-xl p-3 space-y-1 border border-border/50">
          <p className="text-xs text-txt-3">{t("summary.overallAttendance")}</p>
          <p className="text-2xl font-display font-semibold text-txt-1">
            {summary.overallAttendedAllTime}/{summary.overallTotalSessionsAllTime}
          </p>
        </div>
      </div>
    </div>
  );
}
