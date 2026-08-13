import { useTranslation } from "react-i18next";
import { Check, X } from "@tapizlabs/ui";
import { MathText } from "../../../shared/MathText";
import type { AttemptResultDto } from "../../../../models/Quiz";
import { TableEmptyState } from "../../../../../../shared/components/shared/TableEmptyState";

interface AttemptAnswersPanelProps {
  attempt: AttemptResultDto;
}

export function AttemptAnswersPanel({ attempt }: AttemptAnswersPanelProps) {
  const { t } = useTranslation("knowledge");

  if (!attempt.answers || attempt.answers.length === 0) {
    return (
      <TableEmptyState size="compact" glyph="knowledge" message={t("quiz.noAnswers")} />
    );
  }

  return (
    <div className="space-y-2 border-t border-border-hi bg-ink-400 px-4 py-3">
      {attempt.answers.map((answer, index) => {
        const isCorrect = answer.isCorrect;

        return (
          <div
            key={answer.questionId}
            className={`space-y-1 border px-3 py-2.5 ${
              isCorrect ? "border-good/30 border-l-[3px] border-l-good" : "border-warn/30 border-l-[3px] border-l-warn"
            } bg-ink-300`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    isCorrect ? "bg-good" : "bg-warn"
                  }`}
                >
                  {isCorrect ? <Check size={9} className="text-ink-200" /> : <X size={9} className="text-ink-200" />}
                </span>
                <p className="text-xs text-txt-1">
                  {index + 1}. <MathText text={answer.questionText} />
                </p>
              </div>
              <span
                className={`shrink-0 border px-1.5 py-0.5 text-2xs ${
                  isCorrect ? "border-good bg-good/10 text-good" : "border-warn bg-warn/10 text-warn"
                }`}
              >
                {isCorrect
                  ? t("quiz.pointsEarned", { points: answer.earnedPoints })
                  : t("quiz.pointsMissed", { points: answer.points })}
              </span>
            </div>
            {answer.explanation && <p className="pl-6 text-2xs italic text-txt-3">{answer.explanation}</p>}
          </div>
        );
      })}
    </div>
  );
}
