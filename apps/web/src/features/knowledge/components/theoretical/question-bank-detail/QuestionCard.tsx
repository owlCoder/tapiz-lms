import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Edit, Trash } from "../../../../../shared/components/icons";
import { QuestionTagSelector } from "../QuestionTagSelector";
import type { QuestionTagDto } from "../../../models/QuestionBank";
import type { QuestionWithTags } from "./types";

interface QuestionCardProps {
  question: QuestionWithTags;
  index: number;
  bankId: number;
  bankTags: QuestionTagDto[];
  typeLabel: string;
  pointLabel: string;
  explanationPrefix: string;
  onEdit: (question: QuestionWithTags) => void;
  onDelete: (question: QuestionWithTags) => void;
  editTitle: string;
  deleteTitle: string;
}

export function QuestionCard({
  question,
  index,
  bankId,
  bankTags,
  typeLabel,
  pointLabel,
  explanationPrefix,
  onEdit,
  onDelete,
  editTitle,
  deleteTitle,
}: QuestionCardProps) {
  return (
    <div className="space-y-2 border border-border-hi bg-ink-300 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-mono text-txt-4">
            #{index + 1} - {typeLabel} - {question.points} {pointLabel}
          </p>
          <p className="text-sm text-txt-1">{question.text}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="xs"
            variant="ghost"
            icon={<Edit size={12} />}
            onClick={() => onEdit(question)}
            title={editTitle}
          />
          <Button
            size="xs"
            variant="outline-danger"
            icon={<Trash size={12} />}
            onClick={() => onDelete(question)}
            title={deleteTitle}
          />
        </div>
      </div>

      <div className="space-y-1 pl-2">
        {question.options.map((option) => (
          <div key={option.id} className="flex items-center gap-2">
            <span
              className={`h-3 w-3 shrink-0 border ${
                option.is_correct ? "border-good bg-good" : "border-border-hi"
              } ${question.type === "multiple" ? "rounded-sm" : "rounded-full"}`}
            />
            <span className={`text-xs ${option.is_correct ? "text-good" : "text-txt-3"}`}>{option.text}</span>
          </div>
        ))}
      </div>

      {question.explanation && (
        <p className="pl-2 text-xs italic text-txt-4">
          {explanationPrefix}
          {question.explanation}
        </p>
      )}

      <QuestionTagSelector
        questionId={question.id}
        bankId={bankId}
        bankTags={bankTags}
        questionTags={question.tags ?? []}
      />
    </div>
  );
}
