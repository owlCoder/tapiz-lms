import type { QuestionTagDto } from "../../../models/QuestionBank";

interface Props {
  questionTags: QuestionTagDto[];
}

/** The tags of one question: the colour is a dot, so the name stays readable in both themes. */
export function QuestionTagSelector({ questionTags }: Props) {
  if (questionTags.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {questionTags.map((tag) => (
        <span key={tag.id} className="inline-flex items-center gap-1 font-semibold text-txt-3">
          <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
          {tag.name}
        </span>
      ))}
    </span>
  );
}
