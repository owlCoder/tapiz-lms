import { useTranslation } from "react-i18next";
import type { AttemptQuestionDto } from "../../../features/knowledge";
import { MathText } from "../../../features/knowledge";
import * as Icon from "@tapizlabs/ui";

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
    <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold text-txt-4">
            {t("attempt.questionOf", {
              current: currentQ + 1,
              total: totalQ,
              points: question.points,
              label: question.points === 1 ? t("attempt.pointSingular") : t("attempt.pointPlural"),
            })}
          </p>
          <MathText
            as="p"
            text={question.text}
            className="font-display text-base leading-relaxed text-txt-1"
          />
          <p className="mt-1 text-xs text-txt-4">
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
                aria-pressed={selected}
                onClick={() => onToggleOption(question.id, option.id, question.type)}
                className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors duration-150 ${
                  selected
                    ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)"
                    : "border-(--tapiz-card-border) bg-(--tapiz-card-bg)"
                }`}
              >
                <span
                  className={`flex size-5 shrink-0 items-center justify-center border-2 ${
                    radioLike ? "rounded-full" : "rounded-sm"
                  } ${
                    selected
                      ? "border-(--tapiz-selected) bg-(--tapiz-selected)"
                      : "border-(--tapiz-control-border) bg-transparent"
                  }`}
                >
                  {selected && <Icon.Check size={12} className="text-(--tapiz-selected-fg)" />}
                </span>
                <MathText
                  text={option.text}
                  className={`text-sm ${selected ? "text-txt-1" : "text-txt-2"}`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}


