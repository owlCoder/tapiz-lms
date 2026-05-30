import { Alert } from "../../../../shared/components/icons";
import type { FormQuestion } from "../../models";
import type { PublicFormAnswer } from "./types";

type PublicFormQuestionFieldProps = {
  answer: PublicFormAnswer | undefined;
  error?: string;
  index: number;
  question: FormQuestion;
  textPlaceholder: string;
  numberPlaceholder: string;
  selectPlaceholder: string;
  onAnswerChange: (questionId: number, value: PublicFormAnswer) => void;
};

export function PublicFormQuestionField({
  answer,
  error,
  index,
  question,
  textPlaceholder,
  numberPlaceholder,
  selectPlaceholder,
  onAnswerChange,
}: PublicFormQuestionFieldProps) {
  const questionId = question.id;
  if (!questionId) return null;

  return (
    <div className="space-y-3 rounded-2xl border border-gray-100 bg-white px-6 py-5 shadow-sm">
      <label className="block">
        <span className="text-sm font-semibold text-gray-800">
          {index + 1}. {question.label}
          {question.required && <span className="ml-1 text-red-500">*</span>}
        </span>
      </label>

      {question.type === "text" && (
        <input
          className="input-field w-full"
          placeholder={textPlaceholder}
          value={(answer as string) ?? ""}
          onChange={(event) => onAnswerChange(questionId, event.target.value)}
        />
      )}

      {question.type === "textarea" && (
        <textarea
          className="input-field w-full resize-none"
          rows={3}
          placeholder={textPlaceholder}
          value={(answer as string) ?? ""}
          onChange={(event) => onAnswerChange(questionId, event.target.value)}
        />
      )}

      {question.type === "number" && (
        <input
          type="number"
          className="input-field w-full"
          placeholder={numberPlaceholder}
          value={(answer as string) ?? ""}
          onChange={(event) => onAnswerChange(questionId, event.target.value)}
        />
      )}

      {question.type === "select" && (
        <select
          className="input-field w-full"
          value={(answer as string) ?? ""}
          onChange={(event) => onAnswerChange(questionId, event.target.value)}
        >
          <option value="">{selectPlaceholder}</option>
          {question.options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      )}

      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500">
          <Alert size={11} /> {error}
        </p>
      )}
    </div>
  );
}
