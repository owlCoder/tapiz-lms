import { ActionMenu } from "@tapizlabs/ui";
import { BarChart, CheckSquare, Copy, Edit, Trash } from "@tapizlabs/ui";
import type { QuizSummaryDto } from "../../../models/Quiz";
import { dateLocale } from "../../../../../utils/date";
import { CARD_EDGE_GLYPH_CLASSNAME, CONTENT_CARD_CLASSNAME } from "../../../../../shared/components/ui/listRowStyles";

const QUIZ_STATUS_CLASSES: Record<QuizSummaryDto["status"], string> = {
  draft: "border-txt-4/60 bg-txt-4/10 text-txt-4",
  open: "border-good/60 bg-good/10 text-good",
  closed: "border-warn/60 bg-warn/10 text-warn",
};

function formatQuizDate(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface QuizListItemProps {
  quiz: QuizSummaryDto;
  index: number;
  t: (key: string, options?: Record<string, unknown>) => string;
  loadingEdit: boolean;
  loadingDuplicate: boolean;
  onViewResults: (id: number) => void;
  onEdit: (quiz: QuizSummaryDto) => void;
  onDuplicate: (quiz: QuizSummaryDto) => void;
  onDelete: (quiz: QuizSummaryDto) => void;
}

export function QuizListItem({
  quiz,
  index,
  t,
  loadingEdit,
  loadingDuplicate,
  onViewResults,
  onEdit,
  onDuplicate,
  onDelete,
}: QuizListItemProps) {
  return (
    <div className={CONTENT_CARD_CLASSNAME}>
      <CheckSquare aria-hidden="true" className={CARD_EDGE_GLYPH_CLASSNAME} />
      <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
          <span className="text-xs font-semibold text-primary-300">
            Q{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <button className="min-w-0 text-left" onClick={() => onViewResults(quiz.id)}>
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate text-base font-semibold text-txt-1 group-hover:text-primary-300">{quiz.title}</span>
              <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[11px] ${QUIZ_STATUS_CLASSES[quiz.status]}`}>
                {t(`quiz.status${quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}`)}
              </span>
            </span>
          </button>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount })}
            </span>
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("quiz.maxAttempts", { count: quiz.maxAttempts })}
            </span>
            {quiz.durationMinutes && (
              <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
                {t("quiz.duration", { minutes: quiz.durationMinutes })}
              </span>
            )}
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("quiz.opensAt")}: {formatQuizDate(quiz.opensAt)}
            </span>
            <span className="rounded-full border border-border bg-ink-200 px-2 py-0.5 text-[11px] text-txt-3">
              {t("quiz.closesAt")}: {formatQuizDate(quiz.closesAt)}
            </span>
          </div>
        </div>

        <div className="lg:shrink-0 lg:self-center">
          <ActionMenu
            label={t("quiz.actions")}
            icon={<Edit size={12} />}
            fullWidth
            buttonClassName="w-full sm:w-auto"
            items={[
              {
                key: "results",
                label: t("quiz.results"),
                icon: <BarChart size={14} />,
                onSelect: () => onViewResults(quiz.id),
              },
              {
                key: "edit",
                label: t("quiz.edit"),
                icon: <Edit size={14} />,
                loading: loadingEdit,
                onSelect: () => onEdit(quiz),
              },
              {
                key: "duplicate",
                label: t("quiz.duplicate"),
                icon: <Copy size={14} />,
                loading: loadingDuplicate,
                onSelect: () => onDuplicate(quiz),
              },
              {
                key: "delete",
                label: t("quiz.delete"),
                icon: <Trash size={14} />,
                danger: true,
                onSelect: () => onDelete(quiz),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

