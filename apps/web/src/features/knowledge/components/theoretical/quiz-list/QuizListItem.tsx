import { Button } from "../../../../../shared/components/ui/forms/Button";
import { BarChart, Copy, Edit, Trash } from "../../../../../shared/components/icons";
import type { QuizSummaryDto } from "../../../models/Quiz";

const QUIZ_STATUS_CLASSES: Record<QuizSummaryDto["status"], string> = {
  draft: "border-txt-4/60 bg-txt-4/10 text-txt-4",
  open: "border-good/60 bg-good/10 text-good",
  closed: "border-warn/60 bg-warn/10 text-warn",
};

function formatQuizDate(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString("sr-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface QuizListItemProps {
  quiz: QuizSummaryDto;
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
  t,
  loadingEdit,
  loadingDuplicate,
  onViewResults,
  onEdit,
  onDuplicate,
  onDelete,
}: QuizListItemProps) {
  return (
    <div className="flex items-center gap-3 border border-border-hi border-t-2 border-t-primary-300 bg-ink-300 px-4 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
        <BarChart size={15} className="text-primary-300" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-txt-1">{quiz.title}</p>
          <span className={`border px-1.5 py-0.5 font-mono text-[10px] ${QUIZ_STATUS_CLASSES[quiz.status]}`}>
            {t(`quiz.status${quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}`)}
          </span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-txt-4">
          <span>{t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount })}</span>
          <span>{t("quiz.maxAttempts", { count: quiz.maxAttempts })}</span>
          {quiz.durationMinutes && <span>{t("quiz.duration", { minutes: quiz.durationMinutes })}</span>}
          <span>{t("quiz.opensAt")}: {formatQuizDate(quiz.opensAt)}</span>
          <span>{t("quiz.closesAt")}: {formatQuizDate(quiz.closesAt)}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          size="xs"
          variant="ghost"
          icon={<BarChart size={12} />}
          onClick={() => onViewResults(quiz.id)}
          title={t("quiz.results")}
        />
        <Button
          size="xs"
          variant="ghost"
          icon={<Edit size={12} />}
          loading={loadingEdit}
          onClick={() => onEdit(quiz)}
          title={t("quiz.edit")}
        />
        <Button
          size="xs"
          variant="ghost"
          icon={<Copy size={12} />}
          loading={loadingDuplicate}
          onClick={() => onDuplicate(quiz)}
          title={t("quiz.duplicate")}
        />
        <Button
          size="xs"
          variant="outline-danger"
          icon={<Trash size={12} />}
          onClick={() => onDelete(quiz)}
          title={t("quiz.delete")}
        />
      </div>
    </div>
  );
}
