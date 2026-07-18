// One subject's row in the transcript: sheet count, attendance %, exam status.
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Badge, DonutMetric } from "@tapizlabs/ui";
import type { TranscriptSubjectRow } from "../models";

interface TranscriptSubjectCardProps {
  row: TranscriptSubjectRow;
}

export function TranscriptSubjectCard({ row }: TranscriptSubjectCardProps) {
  const { t } = useTranslation("transcript");

  return (
    <div className="card space-y-3 border-l-4 border-l-primary-300 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-2 min-w-0">
        <span className="shrink-0 text-xs bg-primary-300/15 text-primary-300/80 px-2 py-0.5 rounded font-semibold">
          {row.subjectCode}
        </span>
        <span className="text-sm font-semibold text-txt-1 truncate">{row.subjectName}</span>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <DonutMetric
          value={row.attendedAllTime}
          max={Math.max(row.totalSessionsAllTime, 1)}
          size={72}
          caption={t("subjectCard.attendanceLabel")}
        />

        <div className="bg-ink-100 rounded-xl p-3 space-y-1 border border-border/50">
          <p className="text-xs text-txt-3">{t("subjectCard.sheetsLabel")}</p>
          {row.sheetCount > 0 ? (
            <Link to="/dashboard/grades" className="text-lg font-semibold text-primary-300 hover:underline">
              {row.sheetCount}
            </Link>
          ) : (
            <p className="text-lg font-semibold text-txt-1">0</p>
          )}
        </div>
      </div>

      {(row.exams.registered > 0 || row.exams.passed > 0 || row.exams.upcoming > 0) && (
        <div className="flex flex-wrap gap-2">
          {row.exams.passed > 0 && (
            <Badge variant="success">{t("subjectCard.examStatus.passed", { count: row.exams.passed })}</Badge>
          )}
          {row.exams.upcoming > 0 && (
            <Badge variant="info">{t("subjectCard.examStatus.upcoming", { count: row.exams.upcoming })}</Badge>
          )}
          {row.exams.registered > 0 && (
            <Badge variant="muted">{t("subjectCard.examStatus.registered", { count: row.exams.registered })}</Badge>
          )}
        </div>
      )}
    </div>
  );
}
