import { EmptyState, FileText } from "@tapizlabs/ui";
import { MathText } from "../../../shared/MathText";
import type { QuestionDrawDto } from "../../../../models/QuestionBank";

interface DrawnQuestionsListProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  drawn: QuestionDrawDto[];
}

export function DrawnQuestionsList({ t, drawn }: DrawnQuestionsListProps) {
  return (
    <section className="min-h-0 flex-1 overflow-y-auto">
      <h2 className="border-b border-(--tapiz-card-border) px-4 py-3 text-sm font-semibold text-txt-1">{t("examDraw.sections.drawn")} <span className="tabular-nums text-txt-4">{drawn.length}</span></h2>
      {drawn.length === 0 ? (
        <EmptyState size="compact" surface={false} icon={<FileText />} title={t("examDraw.notEnough")} />
      ) : (
        <ol>
          {drawn.map((question, index) => (
            <li key={question.id} className="flex items-start gap-3 border-b border-(--tapiz-card-border) px-4 py-3">
              <span className="w-6 shrink-0 text-right font-mono text-sm font-bold text-txt-4">{index + 1}.</span>
              <div className="min-w-0 flex-1 space-y-1">
                <MathText as="p" text={question.text} className="text-sm text-txt-1" />
                {question.tags && question.tags.length > 0 && (
                  <p className="flex flex-wrap gap-2 text-xs font-semibold text-txt-3">
                    {question.tags.map((tag) => (
                      <span key={tag.id} className="inline-flex items-center gap-1">
                        <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
                        {tag.name}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
