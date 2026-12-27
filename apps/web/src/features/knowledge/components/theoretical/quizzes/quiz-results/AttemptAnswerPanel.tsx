import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../../../../shared/components/ui/skeleton/PageLoadingState";
import { useQuery } from "@tanstack/react-query";
import { qk } from "../../../../../../shared/queryKeys";
import { quizService } from "@tapizlabs/sdk/knowledge";
import { Check, X } from "@tapizlabs/ui";
import { MathText } from "../../../shared/MathText";

interface AttemptAnswerPanelProps {
  attemptId: number;
}

export function AttemptAnswerPanel({ attemptId }: AttemptAnswerPanelProps) {
  const { t } = useTranslation("knowledge");
  const { data, isLoading } = useQuery({
    queryKey: qk.quizAttemptResultAssistant(attemptId),
    queryFn: () => quizService.getAttemptResultForAssistant(attemptId).then((response) => response.data),
  });

  if (isLoading) return <PageLoadingState />;
  if (!data) return null;
  if (!data.answers || data.answers.length === 0) {
    return <p className="py-3 text-center text-sm text-txt-4">{t("quiz.answersUnavailable")}</p>;
  }

  return (
    <ul className="space-y-2">
      {data.answers.map((answer, index) => (
        <li key={answer.questionId} className={`space-y-1 rounded-lg px-3 py-2 ${answer.isCorrect ? "bg-good/10" : "bg-warn/10"}`}>
          <div className="flex items-start gap-2">
            {answer.isCorrect
              ? <Check size={15} className="mt-0.5 shrink-0 text-good" />
              : <X size={15} className="mt-0.5 shrink-0 text-warn" />}
            <p className="min-w-0 flex-1 text-sm text-txt-1">
              {index + 1}. <MathText text={answer.questionText} />
            </p>
            <span className="shrink-0 font-mono text-xs font-semibold text-txt-2">
              {answer.isCorrect ? answer.earnedPoints : 0} / {answer.points}
            </span>
          </div>
          {answer.explanation && <p className="pl-6 text-xs text-txt-3">{answer.explanation}</p>}
        </li>
      ))}
    </ul>
  );
}
