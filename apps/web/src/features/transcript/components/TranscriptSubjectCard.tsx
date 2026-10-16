// One subject's row in the transcript: sheet count, attendance %, exam status.
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Badge, DonutMetric, FileText, Table, ChevronRight } from "@tapizlabs/ui";
import type { TranscriptSubjectRow } from "../models";

interface TranscriptSubjectCardProps {
  row: TranscriptSubjectRow;
}

export function TranscriptSubjectCard({ row }: TranscriptSubjectCardProps) {
  const { t } = useTranslation("transcript");

  return (
    <article className="tapiz-card tapiz-card-interactive flex h-full flex-col overflow-hidden">
      <header className="flex min-w-0 items-center gap-3 border-b border-border/45 p-4 sm:p-5">
        <span className="tapiz-icon-tile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
          <FileText size={18} />
        </span>
        <div className="min-w-0">
          <span className="inline-flex rounded-md bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-2xs font-semibold text-txt-2">
            {row.subjectCode}
          </span>
          <h3 className="mt-1 truncate text-base font-semibold text-txt-1">{row.subjectName}</h3>
        </div>
      </header>

      <div className="grid flex-1 gap-3 p-4 sm:grid-cols-[minmax(150px,0.75fr)_minmax(0,1.25fr)] sm:p-5">
        <div className="flex items-center justify-center rounded-2xl border border-border/50 bg-ink-100/55 p-3">
          <DonutMetric
            value={row.attendedAllTime}
            max={Math.max(row.totalSessionsAllTime, 1)}
            size={78}
            caption={t("subjectCard.attendanceLabel")}
          />
        </div>

        <Link
          to="/dashboard/grades"
          className="group flex items-center gap-3 rounded-2xl border border-border/50 bg-ink-100/55 p-4 transition-colors hover:border-primary-300/25 hover:bg-(--tapiz-selected-soft)"
        >
          <span className="tapiz-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <Table size={17} />
          </span>
          <span>
            <span className="block text-xs font-medium text-txt-3">{t("subjectCard.sheetsLabel")}</span>
            <span className="mt-1 block text-xl font-semibold text-txt-1">{row.sheetCount}</span>
          </span>
          <ChevronRight size={15} className="ml-auto text-txt-4 transition-transform group-hover:translate-x-0.5 group-hover:text-txt-1" />
        </Link>
      </div>

      {(row.exams.registered > 0 || row.exams.passed > 0 || row.exams.upcoming > 0) && (
        <div className="flex min-h-12 flex-wrap items-center gap-2 border-t border-border/45 bg-ink-300/20 px-4 py-3 sm:px-5">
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
    </article>
  );
}
