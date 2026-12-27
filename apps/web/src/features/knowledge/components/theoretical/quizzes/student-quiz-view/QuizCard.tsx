import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button, CheckSquare, ChevronDown, ChevronRight, ChevronUp, EmptyState, StatusBadge } from "@tapizlabs/ui";
import type { QuizSummaryDto } from "../../../../models/Quiz";
import { QuizAttemptHistory } from "./QuizAttemptHistory";

interface QuizCardProps {
  quiz: QuizSummaryDto;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export function QuizCard({ quiz, isOpen, onToggleOpen }: QuizCardProps) {
  const { t } = useTranslation("knowledge");
  const navigate = useNavigate();
  const Chevron = isOpen ? ChevronUp : ChevronDown;
  const facts = [
    t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount }),
    quiz.durationMinutes ? t("quiz.duration", { minutes: quiz.durationMinutes }) : null,
    t("quiz.maxAttempts", { count: quiz.maxAttempts }),
  ].filter(Boolean);

  return (
    <div className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <button type="button" aria-expanded={isOpen} onClick={onToggleOpen} className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-txt-1">{quiz.title}</span>
          <span className="mt-0.5 block text-xs text-txt-3">{facts.join(" · ")}</span>
          <span className="mt-2 block">
            <StatusBadge
              variant={quiz.status === "open" ? "success" : "inactive"}
              label={t(`quiz.status${quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}`)}
            />
          </span>
        </span>
        <Chevron size={16} aria-hidden className="mt-0.5 shrink-0 text-txt-4" />
      </button>

      {quiz.status === "open" && (
        <div className="px-4 pb-3 sm:flex sm:justify-end">
          <Button size="sm" variant="primary" fullWidth className="sm:w-auto" icon={<ChevronRight size={14} />} onClick={() => navigate(`/dashboard/quiz/${quiz.id}`)}>
            {t("quiz.start")}
          </Button>
        </div>
      )}

      {isOpen && (
        <div className="border-t border-(--tapiz-card-border)">
          <QuizAttemptHistory quizId={quiz.id} />
        </div>
      )}
    </div>
  );
}

export function StudentQuizViewEmpty() {
  const { t } = useTranslation("knowledge");

  return <EmptyState icon={<CheckSquare size={22} />} title={t("quiz.empty")} description={t("quiz.emptyHint")} />;
}
