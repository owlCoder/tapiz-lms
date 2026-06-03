import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "../../../../../shared/components/ui/table";
import { DifficultyBadge } from "./DifficultyBadge";
import { DiscriminationBadge } from "./DiscriminationBadge";
import { ProgressBar } from "./ProgressBar";
import type { QuestionStatEntry } from "../../../models/Quiz";
import type { QuestionStatsTableProps } from "./types";

export function QuestionStatsTable({ questions }: QuestionStatsTableProps) {
  const { t } = useTranslation("knowledge");

  const columns: Column<QuestionStatEntry>[] = [
    {
      id: "question",
      header: t("quiz.qstats.colQuestion"),
      cell: (q) => {
        const index = questions.indexOf(q);
        return (
          <span className="truncate text-txt-1" title={q.questionText}>
            {index + 1}. {q.questionText}
          </span>
        );
      },
    },
    {
      id: "correct",
      header: t("quiz.qstats.colCorrect"),
      cell: (q) => (
        <span className="font-mono text-good">{q.correctCount}</span>
      ),
    },
    {
      id: "incorrect",
      header: t("quiz.qstats.colIncorrect"),
      cell: (q) => (
        <span className="font-mono text-warn">{q.incorrectCount}</span>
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
      id: "suspect",
      header: "Quality",
      cell: (q) => q.suspectFlag ? (
        <span
          className="inline-block px-1.5 py-0.5 rounded text-[11px] font-medium"
          style={{ background: "#f59e0b22", color: "#f59e0b" }}
          title="Sumnjiva formulacija pitanja"
        >
          ⚠ suspect
        </span>
      ) : null,
    },
  ];

  return (
    <DataTable<QuestionStatEntry>
      data={questions}
      columns={columns}
      rowKey={(q) => String(q.questionId)}
      mobileCard={(q) => {
        const index = questions.indexOf(q);
        return (
          <div className="flex flex-col gap-2 border-t border-border-hi px-3 py-3 text-xs first:border-t-0">
            <span className="text-txt-1" title={q.questionText}>
              {index + 1}. {q.questionText}
            </span>
            <ProgressBar value={q.correctPercentage} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-txt-3">
              <span className="font-mono text-good">
                {t("quiz.qstats.mobileCorrect", { count: q.correctCount })}
              </span>
              <span className="font-mono text-warn">
                {t("quiz.qstats.mobileIncorrect", { count: q.incorrectCount })}
              </span>
              <DifficultyBadge difficulty={q.difficulty} />
              <span className="flex items-center gap-1">
                {t("quiz.qstats.discrimLabel")}
                <DiscriminationBadge value={q.discrimination} label={q.discriminationLabel} />
              </span>
            </div>
          </div>
        );
      }}
    />
  );
}
