import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { quizService } from "../../services/knowledgeService";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import type { QuestionStatEntry } from "../../models/Quiz";

interface Props {
  quizId: number;
}

const DIFFICULTY_COLORS: Record<QuestionStatEntry["difficulty"], string> = {
  easy:   "var(--color-good)",
  medium: "var(--color-warn)",
  hard:   "var(--color-danger, #f87171)",
};

const DIFFICULTY_LABELS: Record<QuestionStatEntry["difficulty"], string> = {
  easy:   "Lako",
  medium: "Srednje",
  hard:   "Teško",
};

function DifficultyBadge({ difficulty }: { difficulty: QuestionStatEntry["difficulty"] }) {
  const color = DIFFICULTY_COLORS[difficulty];
  return (
    <span
      className="text-[10px] font-mono px-1.5 py-0.5 shrink-0"
      style={{ color, border: `1px solid ${color}`, background: `${color}14` }}
    >
      {DIFFICULTY_LABELS[difficulty]}
    </span>
  );
}

function ProgressBar({ value }: { value: number }) {
  const color = value >= 70 ? "var(--color-good)" : value >= 40 ? "var(--color-warn)" : "var(--color-danger, #f87171)";
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--color-border-hi)" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="text-[10px] font-mono w-8 text-right shrink-0" style={{ color: "var(--color-txt-3)" }}>
        {value}%
      </span>
    </div>
  );
}

export function QuizQuestionStats({ quizId }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: qk.quizQuestionStats(quizId),
    queryFn: () => quizService.getQuestionStats(quizId).then(r => r.data),
  });

  if (isLoading) {
    return (
      <div className="space-y-2 animate-pulse">
        {[0, 1, 2, 4].map(i => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    );
  }

  if (!data) return null;

  if (data.totalAttempts === 0 || data.questions.length === 0) {
    return (
      <p className="text-sm text-center py-8" style={{ color: "var(--color-txt-4)" }}>
        Nema dovoljno podataka (potrebne su završene predaje).
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>
        Na osnovu <span className="font-semibold" style={{ color: "var(--color-txt-2)" }}>{data.totalAttempts}</span> završenih predaja
      </p>

      <div style={{ border: "1px solid var(--color-border-hi)", overflow: "hidden" }}>
        <div
          className="hidden md:grid text-[10px] font-semibold uppercase tracking-wide px-3 py-2"
          style={{
            gridTemplateColumns: "1fr 70px 70px 140px 90px",
            gap: "0 12px",
            color: "var(--color-txt-4)",
            background: "var(--color-ink-300)",
            borderBottom: "1px solid var(--color-border-hi)",
          }}
        >
          <span>Pitanje</span>
          <span>Tačno</span>
          <span>Netačno</span>
          <span>% tačnih</span>
          <span>Težina</span>
        </div>

        {data.questions.map((q, i) => (
          <div
            key={q.questionId}
            className="grid px-3 py-2.5 text-xs items-center gap-3"
            style={{
              gridTemplateColumns: "1fr 70px 70px 140px 90px",
              borderTop: i > 0 ? "1px solid var(--color-border-hi)" : undefined,
            }}
          >
            <span className="truncate" style={{ color: "var(--color-txt-1)" }} title={q.questionText}>
              {i + 1}. {q.questionText}
            </span>
            <span className="font-mono" style={{ color: "var(--color-good)" }}>{q.correctCount}</span>
            <span className="font-mono" style={{ color: "var(--color-warn)" }}>{q.incorrectCount}</span>
            <ProgressBar value={q.correctPercentage} />
            <DifficultyBadge difficulty={q.difficulty} />
          </div>
        ))}
      </div>
    </div>
  );
}
