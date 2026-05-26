import type { QuestionDrawDto } from "../../../models/QuestionBank";

interface DrawnQuestionsListProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  drawn: QuestionDrawDto[];
}

export function DrawnQuestionsList({ t, drawn }: DrawnQuestionsListProps) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-txt-4">
        {t("examDraw.drawnTitle", { count: drawn.length })}
      </p>

      {drawn.length === 0 ? (
        <div className="border border-dashed border-border-hi py-8 text-center">
          <p className="text-sm text-txt-3">{t("examDraw.notEnough")}</p>
        </div>
      ) : (
        drawn.map((question, index) => (
          <div key={question.id} className="flex items-start gap-3 border border-border-hi bg-ink-300 p-4">
            <span className="mt-0.5 w-6 shrink-0 text-right font-mono text-sm font-bold text-primary-300">
              {index + 1}.
            </span>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-txt-1">{question.text}</p>
              {question.tags && question.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {question.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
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
