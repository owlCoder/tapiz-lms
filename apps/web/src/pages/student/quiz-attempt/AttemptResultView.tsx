import { useTranslation } from "react-i18next";
import { Button, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { QuizAttemptResultProps } from "./types";

export function AttemptResultView({ title, result, onClose }: QuizAttemptResultProps) {
  const { t } = useTranslation("knowledge");
  const passed = result.percentage >= 50;

  return (
    <div className="fixed inset-0 overflow-y-auto bg-ink-100">
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
        <Surface radius="xl" padding="lg" className="space-y-3 text-center">
          <div
            className={`mx-auto inline-flex h-20 w-20 items-center justify-center rounded-full border-2 text-2xl font-bold font-display ${
              passed
                ? "border-good text-good"
                : "border-warn text-warn"
            }`}
          >
            {result.percentage}%
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-txt-1">
              {title ?? t("attempt.quizResult")}
            </h2>
            <p className="mt-1 text-sm text-txt-3">
              {t("attempt.scoreDesc", { score: result.score, max: result.maxScore })}
            </p>
          </div>
        </Surface>

        {result.answers && result.answers.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-txt-4">
              {t("attempt.reviewTitle")}
            </p>
            {result.answers.map((answer, index) => {
              const correct = answer.isCorrect;
              return (
                <Surface
                  key={answer.questionId}
                  radius="lg"
                  padding="none"
                  className={`space-y-2 border-l-2 px-4 py-3 ${
                    correct ? "border-l-good" : "border-l-warn"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          correct ? "bg-good" : "bg-warn"
                        }`}
                      >
                        {correct ? <Icon.Check size={9} className="text-ink-200" /> : <Icon.X size={9} className="text-ink-200" />}
                      </span>
                      <p className="text-sm text-txt-1">
                        {index + 1}. {answer.questionText}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg border px-2 py-0.5 text-xs ${
                        correct
                          ? "border-good/25 bg-good/8 text-good"
                          : "border-warn/25 bg-warn/8 text-warn"
                      }`}
                    >
                      {correct ? t("quiz.pointsEarned", { points: answer.earnedPoints }) : t("quiz.pointsMissed", { points: answer.points })}
                    </span>
                  </div>
                  {answer.explanation && (
                    <p className="pl-6 text-xs italic text-txt-3">{answer.explanation}</p>
                  )}
                </Surface>
              );
            })}
          </div>
        )}

        <div className="flex justify-center">
          <Button fullWidth size="lg" className="sm:w-auto" icon={<Icon.ChevronLeft size={15} />} onClick={onClose}>
            {t("attempt.close")}
          </Button>
        </div>
      </div>
    </div>
  );
}

