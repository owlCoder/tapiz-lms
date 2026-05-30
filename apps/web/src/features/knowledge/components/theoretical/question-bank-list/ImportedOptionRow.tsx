import { Trash } from "../../../../../shared/components/icons";
import type { ImportedOptionRowProps } from "./types";
import { ensureValidOptions } from "./utils";

export function ImportedOptionRow({ option, optionIndex, question, onQuestionChange }: ImportedOptionRowProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={`h-4 w-4 border ${option.is_correct ? "border-good bg-good" : "border-border-hi"}`}
        onClick={() => {
          const nextOptions = question.options.map((currentOption, currentIndex) => {
            if (question.type === "single") {
              return { ...currentOption, is_correct: currentIndex === optionIndex };
            }
            if (currentIndex === optionIndex) {
              return { ...currentOption, is_correct: !currentOption.is_correct };
            }
            return currentOption;
          });
          onQuestionChange({ ...question, options: nextOptions });
        }}
      />
      <input
        value={option.text}
        onChange={(event) => {
          const nextOptions = question.options.map((currentOption, currentIndex) => (
            currentIndex === optionIndex ? { ...currentOption, text: event.target.value } : currentOption
          ));
          onQuestionChange({ ...question, options: nextOptions });
        }}
        className="flex-1 border border-border-hi bg-ink-300 px-2 py-1.5 text-xs text-txt-1 outline-none"
      />
      {question.type !== "truefalse" && question.options.length > 2 && (
        <button
          type="button"
          onClick={() => {
            const nextOptions = question.options.filter((_, currentIndex) => currentIndex !== optionIndex);
            onQuestionChange({ ...question, options: ensureValidOptions(question.type, nextOptions) });
          }}
          className="text-warn"
        >
          <Trash size={12} />
        </button>
      )}
    </div>
  );
}
