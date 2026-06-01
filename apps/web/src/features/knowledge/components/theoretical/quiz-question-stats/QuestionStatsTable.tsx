import { useTranslation } from "react-i18next";
import { DifficultyBadge } from "./DifficultyBadge";
import { DiscriminationBadge } from "./DiscriminationBadge";
import { ProgressBar } from "./ProgressBar";
import type { QuestionStatsTableProps } from "./types";

const DESKTOP_GRID = "grid-cols-[1fr_64px_64px_minmax(120px,1fr)_90px_72px]";

export function QuestionStatsTable({ questions }: QuestionStatsTableProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="border border-border-hi overflow-hidden">
      <div className={`hidden md:grid ${DESKTOP_GRID} gap-x-3 text-[10px] font-semibold uppercase tracking-wide px-3 py-2 text-txt-4 bg-ink-300 border-b border-border-hi`}>
        <span>{t("quiz.qstats.colQuestion")}</span>
        <span>{t("quiz.qstats.colCorrect")}</span>
        <span>{t("quiz.qstats.colIncorrect")}</span>
        <span>{t("quiz.qstats.colCorrectPct")}</span>
        <span>{t("quiz.qstats.colDifficulty")}</span>
        <span title={t("quiz.qstats.colDiscriminationTitle")}>{t("quiz.qstats.colDiscrimination")}</span>
      </div>

      {questions.map((question, index) => (
        <div
          key={question.questionId}
          className="border-t border-border-hi first:border-t-0"
        >
          {/* Desktop: single grid row */}
          <div className={`hidden md:grid ${DESKTOP_GRID} px-3 py-2.5 text-xs items-center gap-3`}>
            <span className="truncate text-txt-1" title={question.questionText}>
              {index + 1}. {question.questionText}
            </span>
            <span className="font-mono text-good">{question.correctCount}</span>
            <span className="font-mono text-warn">{question.incorrectCount}</span>
            <ProgressBar value={question.correctPercentage} />
            <DifficultyBadge difficulty={question.difficulty} />
            <DiscriminationBadge value={question.discrimination} label={question.discriminationLabel} />
          </div>

          {/* Mobile: stacked card */}
          <div className="flex flex-col gap-2 px-3 py-3 text-xs md:hidden">
            <span className="text-txt-1" title={question.questionText}>
              {index + 1}. {question.questionText}
            </span>
            <ProgressBar value={question.correctPercentage} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-txt-3">
              <span className="font-mono text-good">{t("quiz.qstats.mobileCorrect", { count: question.correctCount })}</span>
              <span className="font-mono text-warn">{t("quiz.qstats.mobileIncorrect", { count: question.incorrectCount })}</span>
              <DifficultyBadge difficulty={question.difficulty} />
              <span className="flex items-center gap-1">
                {t("quiz.qstats.discrimLabel")}
                <DiscriminationBadge value={question.discrimination} label={question.discriminationLabel} />
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
