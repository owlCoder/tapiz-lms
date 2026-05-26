import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../shared/queryKeys";
import { quizService } from "../../../services/knowledgeService";
import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";
import { Check, CheckSquare, X } from "../../../../../shared/components/icons";

interface AttemptAnswerPanelProps {
  attemptId: number;
  onClose: () => void;
}

export function AttemptAnswerPanel({ attemptId, onClose }: AttemptAnswerPanelProps) {
  const { t } = useTranslation("knowledge");
  const { data, isLoading } = useQuery({
    queryKey: qk.quizAttemptResultAssistant(attemptId),
    queryFn: () => quizService.getAttemptResultForAssistant(attemptId).then((response) => response.data),
  });

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-200">
      <div className="flex items-center justify-between border-b border-border-hi px-4 py-2.5">
        <div className="flex items-center gap-2">
          <CheckSquare size={13} className="text-primary-300" />
          <span className="text-xs font-semibold text-txt-2">
            {t("quiz.colReview")}
            {data && (
              <span className={`ml-2 font-mono font-normal ${data.percentage >= 50 ? "text-good" : "text-warn"}`}>
                {data.score}/{data.maxScore} bod. ({data.percentage}%)
              </span>
            )}
          </span>
        </div>
        <button onClick={onClose} className="text-txt-4">
          <X size={13} />
        </button>
      </div>

      {isLoading && (
        <div className="animate-pulse space-y-2 p-4">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      )}

      {data && (!data.answers || data.answers.length === 0) && (
        <p className="py-4 text-center text-xs text-txt-4">{t("quiz.answersUnavailable")}</p>
      )}

      {data?.answers && (
        <div className="space-y-2 p-3">
          {data.answers.map((answer, index) => {
            const isCorrect = answer.isCorrect;
            return (
              <div
                key={answer.questionId}
                className={`space-y-1 border px-3 py-2 ${
                  isCorrect ? "border-good/30 border-l-[3px] border-l-good" : "border-warn/30 border-l-[3px] border-l-warn"
                } bg-ink-300`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${isCorrect ? "bg-good" : "bg-warn"}`}>
                      {isCorrect ? <Check size={9} className="text-black" /> : <X size={9} className="text-black" />}
                    </span>
                    <p className="text-xs text-txt-1">
                      {index + 1}. {answer.questionText}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 border px-1.5 py-0.5 font-mono text-[10px] ${
                      isCorrect ? "border-good bg-good/10 text-good" : "border-warn bg-warn/10 text-warn"
                    }`}
                  >
                    {isCorrect ? `+${answer.earnedPoints}` : `0/${answer.points}`} bod.
                  </span>
                </div>
                {answer.explanation && <p className="pl-6 text-[11px] italic text-txt-3">{answer.explanation}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
