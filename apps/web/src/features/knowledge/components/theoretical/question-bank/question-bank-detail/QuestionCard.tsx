import { Button } from "@tapizlabs/ui";
import { Edit, Trash } from "@tapizlabs/ui";
import { QuestionTagSelector } from "../QuestionTagSelector";
// Direct path, not the feature barrel: this is a sibling module inside the same feature, and
// importing through `features/knowledge` would make the barrel depend on its own children.
import { MathText } from "../../../shared/MathText";
import type { QuestionWithTags } from "./types";

interface QuestionCardProps {
  question: QuestionWithTags;
  index: number;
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
  typeLabel,
  pointLabel,
  explanationPrefix,
  onEdit,
  onDelete,
  editTitle,
  deleteTitle,
}: QuestionCardProps) {
  return (
    <div className="rounded-xl border border-border/60 bg-ink-200 px-4 py-3 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-border-hi bg-ink-300 px-1.5 py-0.5 text-2xs text-txt-4">
              #{index + 1}
            </span>
            <span className="rounded-lg border border-border-hi bg-ink-300 px-1.5 py-0.5 text-3xs text-txt-3">
              {typeLabel}
            </span>
            <span className="rounded-lg border border-border-hi bg-ink-300 px-1.5 py-0.5 text-3xs text-txt-3">
              {question.points} {pointLabel}
            </span>
            <QuestionTagSelector questionTags={question.tags ?? []} />
          </div>
          <MathText as="p" text={question.text} className="text-base font-medium text-txt-1" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="xs"
            variant="secondary"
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

      <div className="space-y-2">
        {question.options.map((option) => (
          <div
            key={option.id}
            className={`flex items-start gap-2 border px-3 py-2 ${
              option.is_correct
                ? "border-good/30 bg-good/10"
                : "border-border-hi bg-ink-300"
            }`}
          >
            <span
              className={`mt-0.5 h-3 w-3 shrink-0 border ${
                option.is_correct ? "border-good bg-good" : "border-border-hi"
              } ${question.type === "multiple" ? "rounded-sm" : "rounded-full"}`}
            />
            <MathText text={option.text} className={`text-sm ${option.is_correct ? "text-good" : "text-txt-3"}`} />
          </div>
        ))}
      </div>

      {question.explanation && (
        <div className="rounded-lg border border-border bg-ink-200 px-3 py-2">
          <p className="text-xs italic text-txt-4">
            {explanationPrefix}
            {question.explanation}
          </p>
        </div>
      )}

    </div>
  );
}
