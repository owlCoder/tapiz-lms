import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Progress } from "@tapizlabs/ui";
import { Pagination } from "../../../../../../shared/components/shared/Pagination";
import { DifficultyBadge } from "./DifficultyBadge";
import { DiscriminationBadge } from "./DiscriminationBadge";
import { QuestionQualityDetails } from "./QuestionQualityDetails";
import type { QuestionStatsTableProps } from "./types";

const PAGE_SIZE = 5;

export function QuestionStatsTable({ questions }: QuestionStatsTableProps) {
  const { t } = useTranslation("knowledge");
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(questions.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedQuestions = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return questions.slice(start, start + PAGE_SIZE);
  }, [currentPage, questions]);

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {pagedQuestions.map((question, index) => (
          <li key={question.questionId} className="space-y-2 rounded-xl border border-border p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-sm font-semibold text-txt-1">
                {(currentPage - 1) * PAGE_SIZE + index + 1}. {question.questionText}
              </p>
              <DifficultyBadge difficulty={question.difficulty} />
            </div>

            <div className="flex items-center gap-2">
              <Progress
                className="flex-1"
                value={question.correctPercentage}
                max={100}
                tone={question.correctPercentage >= 70 ? "success" : question.correctPercentage >= 40 ? "warning" : "danger"}
              />
              <span className="w-10 shrink-0 text-right text-xs text-txt-3">{question.correctPercentage}%</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-txt-3">
              <span>{t("quiz.qstats.mobileCorrect", { count: question.correctCount })}</span>
              <span>{t("quiz.qstats.mobileIncorrect", { count: question.incorrectCount })}</span>
              <span className="flex items-center gap-1.5">
                {t("quiz.qstats.discrimLabel")}
                <DiscriminationBadge value={question.discrimination} label={question.discriminationLabel} />
              </span>
            </div>

            <QuestionQualityDetails question={question} />
          </li>
        ))}
      </ul>

      {questions.length > PAGE_SIZE && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} totalItems={questions.length} pageSize={PAGE_SIZE} />
      )}
    </div>
  );
}
