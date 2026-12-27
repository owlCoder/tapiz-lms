import { useTranslation } from "react-i18next";
import { Check, EmptyState, FileText, StatusBadge, X } from "@tapizlabs/ui";
import { MathText } from "../../../shared/MathText";
import type { AttemptResultDto } from "../../../../models/Quiz";

interface AttemptAnswersPanelProps {
  attempt: AttemptResultDto;
}

export function AttemptAnswersPanel({ attempt }: AttemptAnswersPanelProps) {
  const { t } = useTranslation("knowledge");

  if (!attempt.answers || attempt.answers.length === 0) {
    return <EmptyState size="inline" surface={false} icon={<FileText size={16} />} title={t("quiz.noAnswers")} />;
  }

  return (
    <ul className="border-t border-(--tapiz-card-border)">
      {attempt.answers.map((answer, index) => {
        const isCorrect = answer.isCorrect;

        return (
          <li key={answer.questionId} className="flex items-start gap-3 border-b border-(--tapiz-card-border) px-4 py-3 last:border-b-0">
            <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${isCorrect ? "bg-good/12 text-good" : "bg-warn/12 text-warn"}`}>
              {isCorrect ? <Check size={12} /> : <X size={12} />}
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-sm text-txt-1">
                {index + 1}. <MathText text={answer.questionText} />
              </p>
              {answer.explanation && <p className="text-xs text-txt-3">{answer.explanation}</p>}
              <StatusBadge
                variant={isCorrect ? "success" : "danger"}
                label={isCorrect
                  ? t("quiz.pointsEarned", { points: answer.earnedPoints })
                  : t("quiz.pointsMissed", { points: answer.points })}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
