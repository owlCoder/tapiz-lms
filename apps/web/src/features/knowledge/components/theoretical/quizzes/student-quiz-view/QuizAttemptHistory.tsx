import { useState } from "react";
import { PageLoadingState } from "../../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../../shared/queryKeys";
import { quizService } from "@tapizlabs/sdk/knowledge";
import { ChevronRight, Trophy } from "@tapizlabs/ui";
import { AttemptAnswersPanel } from "./AttemptAnswersPanel";
import { formatQuizDate, formatScorePercent } from "./utils";

interface QuizAttemptHistoryProps {
  quizId: number;
}

export function QuizAttemptHistory({ quizId }: QuizAttemptHistoryProps) {
  const { t } = useTranslation("knowledge");
  const [expandedAttemptId, setExpandedAttemptId] = useState<number | null>(null);

  const { data: attempts = [], isLoading } = useQuery({
    queryKey: qk.quizMyAttempts(quizId),
    queryFn: () => quizService.getMyAttempts(quizId).then((response) => response.data),
  });

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (attempts.length === 0) {
    return <p className="px-4 py-3 text-xs text-txt-4">{t("quiz.noAttempts")}</p>;
  }

  const bestAttempt = attempts.reduce((best, attempt) =>
    attempt.percentage > best.percentage ? attempt : best,
  attempts[0]);

  return (
    <div>
      <div className="flex items-center gap-3 border-t border-border/70 bg-ink-300/40 px-4 py-2.5">
        <Trophy size={13} className="shrink-0 text-primary-300" />
        <span className="text-xs font-semibold text-txt-3">{t("quiz.bestScore")}</span>
        <span className={`text-xs font-bold ${bestAttempt.percentage >= 50 ? "text-good" : "text-warn"}`}>
          {bestAttempt.score}/{bestAttempt.maxScore} ({formatScorePercent(bestAttempt.score, bestAttempt.maxScore)})
        </span>
        <span className="ml-auto text-xs text-txt-4">{t("quiz.attempts", { count: attempts.length })}</span>
      </div>

      {attempts.map((attempt, index) => {
        const isExpanded = expandedAttemptId === attempt.attemptId;
        const hasAnswers = Boolean(attempt.answers);

        return (
          <div key={attempt.attemptId}>
            <button
              type="button"
              disabled={!hasAnswers}
              aria-expanded={hasAnswers ? isExpanded : undefined}
              className={`flex min-h-10 w-full items-center gap-3 border-t border-border/70 px-4 py-2 text-left text-xs ${
                hasAnswers ? "cursor-pointer" : ""
              }`}
              onClick={() => setExpandedAttemptId(isExpanded ? null : attempt.attemptId)}
            >
              <span className="shrink-0 text-txt-4">#{index + 1}</span>
              <span className={`font-bold ${attempt.percentage >= 50 ? "text-good" : "text-warn"}`}>
                {attempt.score}/{attempt.maxScore} ({formatScorePercent(attempt.score, attempt.maxScore)})
              </span>
              <span className="flex-1 text-txt-4">{formatQuizDate(attempt.submittedAt)}</span>
              {hasAnswers && (
                <ChevronRight
                  size={12}
                  className={`shrink-0 text-txt-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                />
              )}
            </button>

            {hasAnswers && (
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                  isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <AttemptAnswersPanel attempt={attempt} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
