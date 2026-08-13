import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@tapizlabs/ui";
import { Pagination } from "../../../../../../shared/components/shared/Pagination";
import { DifficultyBadge } from "./DifficultyBadge";
import { DiscriminationBadge } from "./DiscriminationBadge";
import { ProgressBar } from "./ProgressBar";
import { QuestionQualityDetails } from "./QuestionQualityDetails";
import type { QuestionStatEntry } from "../../../../models/Quiz";
import type { QuestionStatsTableProps } from "./types";

const PAGE_SIZE = 5;

export function QuestionStatsTable({ questions, compact = false }: QuestionStatsTableProps) {
  const { t } = useTranslation("knowledge");
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedQuestions = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return questions.slice(start, start + PAGE_SIZE);
  }, [currentPage, questions]);

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="space-y-2">
          {pagedQuestions.map((q, index) => (
            <div key={q.questionId} className="space-y-1.5 rounded-xl border border-border-hi px-3 py-2.5">
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-sm text-txt-1" title={q.questionText}>
                  {(currentPage - 1) * PAGE_SIZE + index + 1}. {q.questionText}
                </span>
                <DifficultyBadge difficulty={q.difficulty} />
              </div>

              <ProgressBar value={q.correctPercentage} />

              <div className="grid grid-cols-3 gap-1.5 text-2xs">
                <div className="rounded-lg border border-border-hi bg-ink-200 px-2 py-1.5">
                  <p className="text-2xs font-semibold text-txt-4">{t("quiz.qstats.colCorrect")}</p>
                  <p className="mt-0.5 text-good">{q.correctCount}</p>
                </div>
                <div className="rounded-lg border border-border-hi bg-ink-200 px-2 py-1.5">
                  <p className="text-2xs font-semibold text-txt-4">{t("quiz.qstats.colIncorrect")}</p>
                  <p className="mt-0.5 text-warn">{q.incorrectCount}</p>
                </div>
                <div className="rounded-lg border border-border-hi bg-ink-200 px-2 py-1.5">
                  <p className="text-2xs font-semibold text-txt-4">{t("quiz.qstats.discrimLabel")}</p>
                  <div className="mt-0.5">
                    <DiscriminationBadge value={q.discrimination} label={q.discriminationLabel} />
                  </div>
                </div>
              </div>
              <div className="border-t border-border/60 pt-2">
                <QuestionQualityDetails question={q} />
              </div>
            </div>
          ))}
        </div>

        {questions.length > PAGE_SIZE && (
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={setPage}
            totalItems={questions.length}
            pageSize={PAGE_SIZE}
          />
        )}
      </div>
    );
  }

  const columns: Column<QuestionStatEntry>[] = [
    {
      id: "question",
      header: t("quiz.qstats.colQuestion"),
      cell: (q) => {
        const index = pagedQuestions.indexOf(q);
        return (
          <span className="truncate text-txt-1" title={q.questionText}>
            {(currentPage - 1) * PAGE_SIZE + index + 1}. {q.questionText}
          </span>
        );
      },
    },
    {
      id: "correct",
      header: t("quiz.qstats.colCorrect"),
      cell: (q) => (
        <span className="text-good">{q.correctCount}</span>
      ),
    },
    {
      id: "incorrect",
      header: t("quiz.qstats.colIncorrect"),
      cell: (q) => (
        <span className="text-warn">{q.incorrectCount}</span>
      ),
    },
    {
      id: "correctPct",
      header: t("quiz.qstats.colCorrectPct"),
      cell: (q) => <ProgressBar value={q.correctPercentage} />,
      className: "min-w-[120px]",
    },
    {
      id: "difficulty",
      header: t("quiz.qstats.colDifficulty"),
      cell: (q) => <DifficultyBadge difficulty={q.difficulty} />,
    },
    {
      id: "discrimination",
      header: t("quiz.qstats.colDiscrimination"),
      cell: (q) => (
        <DiscriminationBadge value={q.discrimination} label={q.discriminationLabel} />
      ),
    },
    {
      id: "quality",
      header: t("quiz.qstats.colQuality"),
      cell: (q) => <QuestionQualityDetails question={q} />,
      className: "min-w-52",
    },
  ];

  return (
    <div className="space-y-3">
      <DataTable<QuestionStatEntry>
        data={pagedQuestions}
        columns={columns}
        rowKey={(q) => String(q.questionId)}
        mobileCard={(q) => {
          const index = pagedQuestions.indexOf(q);
          return (
            <div className="flex flex-col gap-2 border-t border-border-hi px-3 py-3 text-xs first:border-t-0">
              <span className="text-txt-1" title={q.questionText}>
                {(currentPage - 1) * PAGE_SIZE + index + 1}. {q.questionText}
              </span>
              <ProgressBar value={q.correctPercentage} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-txt-3">
                <span className="text-good">
                  {t("quiz.qstats.mobileCorrect", { count: q.correctCount })}
                </span>
                <span className="text-warn">
                  {t("quiz.qstats.mobileIncorrect", { count: q.incorrectCount })}
                </span>
                <DifficultyBadge difficulty={q.difficulty} />
                <span className="flex items-center gap-1">
                  {t("quiz.qstats.discrimLabel")}
                  <DiscriminationBadge value={q.discrimination} label={q.discriminationLabel} />
                </span>
              </div>
              <QuestionQualityDetails question={q} />
            </div>
          );
        }}
      />

      {questions.length > PAGE_SIZE && (
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          onChange={setPage}
          totalItems={questions.length}
          pageSize={PAGE_SIZE}
        />
      )}
    </div>
  );
}
