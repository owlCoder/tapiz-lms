import { Checkbox, Input, Trash } from "@tapizlabs/ui";
import type { ImportedOptionRowProps } from "./types";
import { ensureValidOptions } from "./utils";

export function ImportedOptionRow({ option, optionIndex, question, onQuestionChange }: ImportedOptionRowProps) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        checked={option.is_correct}
        onChange={() => {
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
      <Input
        value={option.text}
        onChange={(event) => {
          const nextOptions = question.options.map((currentOption, currentIndex) => (
            currentIndex === optionIndex ? { ...currentOption, text: event.target.value } : currentOption
          ));
          onQuestionChange({ ...question, options: nextOptions });
        }}
        className="flex-1"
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

