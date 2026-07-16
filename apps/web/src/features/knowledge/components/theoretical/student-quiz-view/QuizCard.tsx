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
    <div className="border border-border-hi">
      <div className="flex cursor-pointer items-start justify-between gap-3 bg-ink-300 px-4 py-3" onClick={onToggleOpen}>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-txt-1">{quiz.title}</p>
            <span
              className={`shrink-0 border px-1.5 py-0.5 text-[11px] ${
                QUIZ_STATUS_CLASSES[quiz.status] ?? "border-border-hi text-txt-4"
              }`}
            >
              {t(`quiz.status${quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}`)}
            </span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-txt-4">
            <span>{t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount })}</span>
            {quiz.durationMinutes && <span>{t("quiz.duration", { minutes: quiz.durationMinutes })}</span>}
            <span>{t("quiz.maxAttempts", { count: quiz.maxAttempts })}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {quiz.status === "open" && (
            <Button
              size="xs"
              variant="primary"
              icon={<ChevronRight size={11} />}
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/dashboard/quiz/${quiz.id}`);
              }}
            >
              {t("quiz.start")}
            </Button>
          )}

          <ChevronDown size={14} className={`text-txt-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </div>
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">{isOpen && <QuizAttemptHistory quizId={quiz.id} />}</div>
      </div>
    </div>
  );
}

export function StudentQuizViewEmpty() {
  const { t } = useTranslation("knowledge");

  return (
    <div className="rounded-lg border border-dashed border-border-hi py-10 text-center">
      <CheckSquare size={24} className="mx-auto mb-2 text-txt-4" />
      <p className="text-sm text-txt-3">{t("quiz.empty")}</p>
    </div>
  );
}

