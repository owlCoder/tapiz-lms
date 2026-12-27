import { useTranslation } from "react-i18next";
import { ActionMenu, Button, Copy, Edit, Ellipsis, StatusBadge, Trash } from "@tapizlabs/ui";
import { DetailPane } from "../../../../../shared/components/ui/DetailPane";
import { dateLocale } from "../../../../../utils/date";
import type { QuizSummaryDto } from "../../../models/Quiz";
import { QUIZ_STATUS_VARIANT, quizStatusKey } from "./quiz-list/quizStatus";
import { QuizResults } from "./QuizResults";

const when = (value: string | null) =>
  value ? new Date(value).toLocaleString(dateLocale(), { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

interface QuizDetailProps {
  quiz: QuizSummaryDto;
  loadingEdit: boolean;
  loadingDuplicate: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

/** The selected quiz: when it is open, and how students did. */
export function QuizDetail({ quiz, loadingEdit, loadingDuplicate, onBack, onEdit, onDuplicate, onDelete }: QuizDetailProps) {
  const { t } = useTranslation("knowledge");

  return (
    <DetailPane
      title={quiz.title}
      back={{ label: t("banks.backToList"), onBack }}
      meta={(
        <>
          <StatusBadge variant={QUIZ_STATUS_VARIANT[quiz.status]} label={t(quizStatusKey(quiz.status))} />
          <span>{t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount })}</span>
          <span>{t("quiz.maxAttempts", { count: quiz.maxAttempts })}</span>
          {quiz.durationMinutes ? <span>{t("quiz.duration", { minutes: quiz.durationMinutes })}</span> : null}
          <span>{t("quiz.opensAt")}: {when(quiz.opensAt)}</span>
          <span>{t("quiz.closesAt")}: {when(quiz.closesAt)}</span>
        </>
      )}
      actions={(
        <>
          <Button size="sm" icon={<Edit size={15} />} loading={loadingEdit} onClick={onEdit}>{t("quiz.edit")}</Button>
          <ActionMenu
            label={t("quiz.actions")}
            icon={<Ellipsis size={16} />}
            buttonIconOnly
            buttonVariant="ghost"
            items={[
              { key: "duplicate", label: t("quiz.duplicate"), icon: <Copy size={15} />, loading: loadingDuplicate, onSelect: onDuplicate },
              { key: "delete", label: t("quiz.delete"), icon: <Trash size={15} />, danger: true, onSelect: onDelete },
            ]}
          />
        </>
      )}
    >
      <QuizResults quizId={quiz.id} quizStatus={quiz.status} />
    </DetailPane>
  );
}
