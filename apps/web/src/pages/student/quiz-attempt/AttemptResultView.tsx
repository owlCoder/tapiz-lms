import { useTranslation } from "react-i18next";
import { Button } from "../../../shared/components/ui/forms/Button";
import * as Icon from "../../../shared/components/icons";
import type { QuizAttemptResultProps } from "./types";

export function AttemptResultView({ title, result, onClose }: QuizAttemptResultProps) {
  const { t } = useTranslation("knowledge");
  const passed = result.percentage >= 50;

  return (
    <div className="fixed inset-0 overflow-y-auto bg-[var(--color-ink-100)]">
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
        <div
          className={`space-y-3 border border-[var(--color-border-hi)] bg-[var(--color-ink-200)] p-6 text-center ${
            passed ? "border-t-2 border-t-[var(--color-good)]" : "border-t-2 border-t-[var(--color-warn)]"
          }`}
        >
          <div
            className={`mx-auto inline-flex h-20 w-20 items-center justify-center border-2 text-3xl font-bold font-[var(--font-display)] ${
              passed
                ? "border-[var(--color-good)] text-[var(--color-good)]"
                : "border-[var(--color-warn)] text-[var(--color-warn)]"
            }`}
          >
            {result.percentage}%
          </div>
          <div>
            <h2 className="text-xl font-bold font-[var(--font-display)] text-[var(--color-txt-1)]">
              {title ?? t("attempt.quizResult")}
            </h2>
            <p className="mt-1 text-sm text-[var(--color-txt-3)]">
              {t("attempt.scoreDesc", { score: result.score, max: result.maxScore })}
            </p>
          </div>
        </div>

        {result.answers && result.answers.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-txt-4)]">
              {t("attempt.reviewTitle")}
            </p>
            {result.answers.map((answer, index) => {
              const correct = answer.isCorrect;
              return (
                <div
                  key={answer.questionId}
                  className={`space-y-2 border px-4 py-3 bg-[var(--color-ink-200)] ${
                    correct
                      ? "border-[var(--color-good)] border-l-[3px]"
                      : "border-[var(--color-warn)] border-l-[3px]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          correct ? "bg-[var(--color-good)]" : "bg-[var(--color-warn)]"
                        }`}
                      >
                        {correct ? <Icon.Check size={9} className="text-black" /> : <Icon.X size={9} className="text-black" />}
                      </span>
                      <p className="text-sm text-[var(--color-txt-1)]">
                        {index + 1}. {answer.questionText}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 border px-2 py-0.5 text-xs font-mono ${
                        correct
                          ? "border-[var(--color-good)] bg-[rgba(77,214,163,0.08)] text-[var(--color-good)]"
                          : "border-[var(--color-warn)] bg-[rgba(255,122,77,0.08)] text-[var(--color-warn)]"
                      }`}
                    >
                      {correct ? t("quiz.pointsEarned", { points: answer.earnedPoints }) : t("quiz.pointsMissed", { points: answer.points })}
                    </span>
                  </div>
                  {answer.explanation && (
                    <p className="pl-6 text-xs italic text-[var(--color-txt-3)]">{answer.explanation}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-center">
          <Button icon={<Icon.ChevronLeft size={13} />} onClick={onClose}>
            {t("attempt.close")}
          </Button>
        </div>
      </div>
    </div>
  );
}
