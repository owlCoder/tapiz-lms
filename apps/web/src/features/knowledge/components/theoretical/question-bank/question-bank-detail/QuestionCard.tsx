import { Button } from "@tapizlabs/ui";
import { Check, Edit, Trash } from "@tapizlabs/ui";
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
    <li className="space-y-2 rounded-xl border border-border p-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-txt-4">
            <span>#{index + 1} · {typeLabel} · {question.points} {pointLabel}</span>
            <QuestionTagSelector questionTags={question.tags ?? []} />
          </p>
          <MathText as="p" text={question.text} className="text-sm font-semibold text-txt-1" />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="sm" icon={<Edit size={15} />} onClick={() => onEdit(question)} title={editTitle} aria-label={editTitle} />
          <Button variant="ghost" size="sm" icon={<Trash size={15} />} onClick={() => onDelete(question)} title={deleteTitle} aria-label={deleteTitle} />
        </div>
      </div>

      <ul className="space-y-1">
        {question.options.map((option) => (
          <li key={option.id} className={`flex items-center gap-2 rounded-lg px-3 py-1.5 ${option.is_correct ? "bg-good/10" : "bg-(--tapiz-bg-surface-muted)"}`}>
            {option.is_correct
              ? <Check size={15} className="shrink-0 text-good" />
              : <span aria-hidden="true" className="mx-0.5 size-2.5 shrink-0 rounded-full border border-border-hi" />}
            <MathText text={option.text} className={`text-sm ${option.is_correct ? "font-semibold text-txt-1" : "text-txt-3"}`} />
          </li>
        ))}
      </ul>

      {question.explanation && (
        <p className="text-xs text-txt-3">
          {explanationPrefix}
          {question.explanation}
        </p>
      )}
    </li>
  );
}
