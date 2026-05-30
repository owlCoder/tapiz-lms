import { useTranslation } from "react-i18next";
import type { AttemptQuestionDto } from "../../../features/knowledge/models/Quiz";
import * as Icon from "../../../shared/components/icons";

interface AttemptQuestionBodyProps {
  question: AttemptQuestionDto;
  currentQ: number;
  totalQ: number;
  selectedOptions: number[];
  onToggleOption: (questionId: number, optionId: number, type: AttemptQuestionDto["type"]) => void;
}

export function AttemptQuestionBody({
  question,
  currentQ,
  totalQ,
  selectedOptions,
  onToggleOption,
}: AttemptQuestionBodyProps) {
  const { t } = useTranslation("knowledge");

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-txt-4)]">
            {t("attempt.questionOf", {
              current: currentQ + 1,
              total: totalQ,
              points: question.points,
              label: question.points === 1 ? t("attempt.pointSingular") : t("attempt.pointPlural"),
            })}
          </p>
          <p className="font-[var(--font-display)] text-base leading-[1.6] text-[var(--color-txt-1)]">
            {question.text}
          </p>
          <p className="mt-1 text-xs text-[var(--color-txt-4)]">
            {question.type === "single"
              ? t("attempt.hintSingle")
              : question.type === "truefalse"
                ? t("attempt.hintTrueFalse")
                : t("attempt.hintMultiple")}
          </p>
        </div>

        <div className="space-y-2">
          {question.options.map((option) => {
            const selected = selectedOptions.includes(option.id);
            const radioLike = question.type !== "multiple";

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onToggleOption(question.id, option.id, question.type)}
                className={`flex w-full items-center gap-3 border px-4 py-3 text-left transition-colors duration-150 ${
                  selected
                    ? "border-[var(--color-primary-300)] bg-[rgba(94,231,255,0.08)]"
                    : "border-[var(--color-border-hi)] bg-[var(--color-ink-300)]"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                    radioLike ? "rounded-full" : "rounded-sm"
                  } ${
                    selected
                      ? "border-[var(--color-primary-300)] bg-[var(--color-primary-300)]"
                      : "border-[var(--color-border-hi)] bg-transparent"
                  }`}
                >
                  {selected && <Icon.Check size={10} className="text-black" />}
                </span>
                <span className={`text-sm ${selected ? "text-[var(--color-txt-1)]" : "text-[var(--color-txt-2)]"}`}>
                  {option.text}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
