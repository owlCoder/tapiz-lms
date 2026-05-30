import { DifficultyBadge } from "./DifficultyBadge";
import { ProgressBar } from "./ProgressBar";
import type { QuestionStatsTableProps } from "./types";

export function QuestionStatsTable({ questions }: QuestionStatsTableProps) {
  return (
    <div className="border border-border-hi overflow-hidden">
      <div className="hidden md:grid grid-cols-[1fr_70px_70px_140px_90px] gap-x-3 text-[10px] font-semibold uppercase tracking-wide px-3 py-2 text-txt-4 bg-ink-300 border-b border-border-hi">
        <span>Pitanje</span>
        <span>Tačno</span>
        <span>Netačno</span>
        <span>% tačnih</span>
        <span>Težina</span>
      </div>

      {questions.map((question, index) => (
        <div
          key={question.questionId}
          className="grid grid-cols-[1fr_70px_70px_140px_90px] px-3 py-2.5 text-xs items-center gap-3 border-t border-border-hi first:border-t-0"
        >
          <span className="truncate text-txt-1" title={question.questionText}>
            {index + 1}. {question.questionText}
          </span>
          <span className="font-mono text-good">{question.correctCount}</span>
          <span className="font-mono text-warn">{question.incorrectCount}</span>
          <ProgressBar value={question.correctPercentage} />
          <DifficultyBadge difficulty={question.difficulty} />
        </div>
      ))}
    </div>
  );
}
