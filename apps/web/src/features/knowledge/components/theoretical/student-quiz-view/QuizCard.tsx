import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button } from "@tapizlabs/ui";
import { CheckSquare, ChevronDown, ChevronRight } from "@tapizlabs/ui";
import type { QuizSummaryDto } from "../../../models/Quiz";
import { QuizAttemptHistory } from "./QuizAttemptHistory";

interface QuizCardProps {
  quiz: QuizSummaryDto;
  isOpen: boolean;
  onToggleOpen: () => void;
}

const QUIZ_STATUS_CLASSES: Record<string, string> = {
  open: "border-good/70 bg-good/10 text-good",
  closed: "border-warn/70 bg-warn/10 text-warn",
};

export function QuizCard({ quiz, isOpen, onToggleOpen }: QuizCardProps) {
  const { t } = useTranslation("knowledge");
  const navigate = useNavigate();

  return (
    <div className="group overflow-hidden rounded-2xl border border-border/60 bg-ink-200/90 shadow-sm transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-md">
      <div className="flex items-center gap-2 p-2 sm:gap-3 sm:p-3">
        <button
          type="button"
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-ink-300/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/50"
          onClick={onToggleOpen}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
            <CheckSquare size={17} />
          </span>

          <span className="min-w-0 flex-1">
            <span className="mb-1.5 flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-txt-1">{quiz.title}</span>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${
                  QUIZ_STATUS_CLASSES[quiz.status] ?? "border-border-hi text-txt-4"
                }`}
              >
                {t(`quiz.status${quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}`)}
              </span>
            </span>
            <span className="flex flex-wrap gap-1.5 text-xs text-txt-4">
              <span className="rounded-full bg-ink-300/70 px-2 py-0.5">{t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount })}</span>
              {quiz.durationMinutes ? <span className="rounded-full bg-ink-300/70 px-2 py-0.5">{t("quiz.duration", { minutes: quiz.durationMinutes })}</span> : null}
              <span className="rounded-full bg-ink-300/70 px-2 py-0.5">{t("quiz.maxAttempts", { count: quiz.maxAttempts })}</span>
            </span>
          </span>

          <ChevronDown size={15} className={`shrink-0 text-txt-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </button>

        {quiz.status === "open" ? (
          <Button
            size="xs"
            variant="primary"
            icon={<ChevronRight size={11} />}
            onClick={() => navigate(`/dashboard/quiz/${quiz.id}`)}
          >
            {t("quiz.start")}
          </Button>
        ) : null}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden border-t border-border/50">{isOpen ? <QuizAttemptHistory quizId={quiz.id} /> : null}</div>
      </div>
    </div>
  );
}

export function StudentQuizViewEmpty() {
  const { t } = useTranslation("knowledge");

  return (
    <div className="rounded-xl border border-dashed border-border/70 bg-ink-200/50 py-10 text-center">
      <CheckSquare size={24} className="mx-auto mb-2 text-txt-4" />
      <p className="text-sm text-txt-3">{t("quiz.empty")}</p>
    </div>
  );
}
