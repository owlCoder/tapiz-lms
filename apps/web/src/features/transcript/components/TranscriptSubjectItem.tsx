import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Badge, ChevronRight } from "@tapizlabs/ui";
import type { TranscriptSubjectRow } from "../models";

/** One line of the record: the subject, its exams, the way to its points and the attendance. */
export function TranscriptSubjectItem({ row }: { row: TranscriptSubjectRow }) {
  const { t } = useTranslation("transcript");
  const pct = row.totalSessionsAllTime > 0 ? Math.round((row.attendedAllTime / row.totalSessionsAllTime) * 100) : null;

  return (
    <li className="flex items-start gap-3 py-3.5">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold wrap-break-word text-txt-1">{row.subjectName}</p>
        <p className="text-xs text-txt-3">
          <span className="font-mono">{row.subjectCode}</span>
          {pct !== null && ` · ${t("subjectCard.attendance", { attended: row.attendedAllTime, total: row.totalSessionsAllTime, pct })}`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {row.exams.past > 0 && <Badge variant="muted">{t("subjectCard.examStatus.past", { count: row.exams.past })}</Badge>}
          {row.exams.upcoming > 0 && <Badge variant="info">{t("subjectCard.examStatus.upcoming", { count: row.exams.upcoming })}</Badge>}
          <Link to="/dashboard/grades" className="inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-txt-1 underline-offset-2 hover:underline">
            {t("subjectCard.sheets", { count: row.sheetCount })}
            <ChevronRight size={14} aria-hidden />
          </Link>
        </div>
      </div>
      {pct !== null && <span className="shrink-0 font-mono text-xl font-bold tabular-nums text-txt-1">{pct}%</span>}
    </li>
  );
}
