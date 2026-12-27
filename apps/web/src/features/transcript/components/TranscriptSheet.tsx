import { useTranslation } from "react-i18next";
import { dateLocale } from "../../../utils/date";
import type { TranscriptSubjectRow, TranscriptSummary } from "../models";
import { TranscriptSubjectItem } from "./TranscriptSubjectItem";

interface TranscriptSheetProps {
  studentName: string;
  rows: TranscriptSubjectRow[];
  summary: TranscriptSummary;
}

/** The record as it will read on paper: whose it is, each subject, and the totals. */
export function TranscriptSheet({ studentName, rows, summary }: TranscriptSheetProps) {
  const { t } = useTranslation("transcript");
  const attendance = summary.overallTotalSessionsAllTime > 0
    ? `${Math.round((summary.overallAttendedAllTime / summary.overallTotalSessionsAllTime) * 100)}%`
    : "-";
  const totals = [
    { label: t("summary.overallAttendance"), value: attendance },
    { label: t("summary.sessionsCount"), value: summary.overallTotalSessionsAllTime },
    { label: t("summary.subjectsCount"), value: summary.subjectsCount },
    { label: t("summary.sheetsCount"), value: summary.sheetsCount },
  ];

  return (
    <article className="mx-auto w-full max-w-3xl overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <header className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-txt-1 px-4 pt-5 pb-3 sm:px-8 sm:pt-8">
        <h2 className="min-w-0 text-xl font-bold wrap-break-word text-txt-1">{studentName}</h2>
        <p className="font-mono text-xs tabular-nums text-txt-3">{new Date().toLocaleDateString(dateLocale())}</p>
      </header>
      <ul className="divide-y divide-(--tapiz-card-border) px-4 sm:px-8">
        {rows.map((row) => <TranscriptSubjectItem key={row.subjectId} row={row} />)}
      </ul>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t-2 border-txt-1 px-4 py-4 sm:grid-cols-4 sm:px-8 sm:pb-8">
        {totals.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-xs text-txt-3">{item.label}</dt>
            <dd className="font-mono text-xl font-bold tabular-nums text-txt-1">{item.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
