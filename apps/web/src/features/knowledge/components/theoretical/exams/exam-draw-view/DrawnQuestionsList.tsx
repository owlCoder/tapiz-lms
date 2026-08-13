import { MathText } from "../../../shared/MathText";
import type { QuestionDrawDto } from "../../../../models/QuestionBank";
import { TableEmptyState } from "../../../../../../shared/components/shared/TableEmptyState";

interface DrawnQuestionsListProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  drawn: QuestionDrawDto[];
}

export function DrawnQuestionsList({ t, drawn }: DrawnQuestionsListProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm">
      {drawn.length === 0 ? (
        <TableEmptyState size="compact" glyph="knowledge" message={t("examDraw.notEnough")} />
      ) : (
        drawn.map((question, index) => (
          <div key={question.id} className="flex items-start gap-3 rounded-xl border border-border/50 bg-ink-300/35 p-4">
            <span className="mt-0.5 w-6 shrink-0 text-right text-sm font-bold text-primary-300">
              {index + 1}.
            </span>
            <div className="flex-1 space-y-2">
              <MathText as="p" text={question.text} className="text-sm font-medium text-txt-1" />
              {question.tags && question.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {question.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center rounded-full border px-2 py-0.5 text-2xs font-semibold"
                      style={{
                        color: tag.color,
                        borderColor: `${tag.color}66`,
                        backgroundColor: `${tag.color}1A`,
                      }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
