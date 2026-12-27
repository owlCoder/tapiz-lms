import { useTranslation } from "react-i18next";
import { Button, CheckSquare, ConfirmDialog, EmptyState, Plus, StatusBadge, Trash } from "@tapizlabs/ui";
import { Pagination } from "../../../../../shared/components/shared/Pagination";
import { ListDetail } from "../../../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../../../shared/components/ui/ScreenTitle";
import { SelectList } from "../../../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../../../shared/components/ui/skeleton/PageLoadingState";
import { QuizDetail } from "./QuizDetail";
import { QuizInlineForm } from "./QuizInlineForm";
import { useQuizListManager } from "./quiz-list";
import { QUIZ_STATUS_VARIANT, quizStatusKey } from "./quiz-list/quizStatus";

interface Props {
  subjectId: number;
}

export function QuizWorkspace({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const manager = useQuizListManager({ subjectId, duplicatePrefix: "Kopija - " });
  // On a wide screen the first quiz is open from the start.
  const shown = manager.quizzes.find((quiz) => quiz.id === manager.selectedId) ?? manager.quizzes[0] ?? null;

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("tabs.quizzes")}>
        <Button icon={<Plus size={15} />} onClick={manager.openCreate}>{t("quiz.new")}</Button>
      </ScreenTitle>

      {manager.isLoading ? <PageLoadingState /> : !shown ? (
        <EmptyState icon={<CheckSquare />} title={t("quiz.emptyAssistant")} />
      ) : (
        <ListDetail
          chosen={manager.selectedId !== null}
          list={(
            <SelectList
              items={manager.quizzes.map((quiz) => ({
                id: quiz.id,
                title: quiz.title,
                meta: t("quiz.questions", { count: quiz.drawCount ?? quiz.questionCount }),
                badge: <StatusBadge variant={QUIZ_STATUS_VARIANT[quiz.status]} label={t(quizStatusKey(quiz.status))} />,
              }))}
              selectedId={shown.id}
              onSelect={manager.setSelectedId}
              search={manager.totalPages === 1 ? { placeholder: t("quiz.search"), noMatches: t("quiz.noMatches") } : undefined}
              footer={manager.totalPages > 1
                ? <Pagination page={manager.page} totalPages={manager.totalPages} onChange={manager.setPage} totalItems={manager.totalQuizzes} pageSize={manager.PAGE_SIZE} />
                : undefined}
            />
          )}
          detail={(
            <QuizDetail
              key={shown.id}
              quiz={shown}
              loadingEdit={manager.loadingEditId === shown.id}
              loadingDuplicate={manager.loadingDupId === shown.id}
              onBack={() => manager.setSelectedId(null)}
              onEdit={() => void manager.openEdit(shown)}
              onDuplicate={() => void manager.openDuplicate(shown)}
              onDelete={() => manager.setConfirmDelete(shown)}
            />
          )}
        />
      )}

      {manager.formMode && (
        <QuizInlineForm
          key={`${manager.formMode}-${manager.editingQuiz?.id ?? "new"}`}
          mode={manager.formMode}
          subjectId={subjectId}
          banks={manager.banks}
          form={manager.form}
          setForm={manager.setForm}
          editingQuiz={manager.editingQuiz}
          onCreated={manager.handleCreated}
          onCancel={manager.cancelForm}
        />
      )}

      {manager.confirmDelete && (
        <ConfirmDialog
          title={t("quiz.deleteTitle")}
          description={t("quiz.deleteDesc", { name: manager.confirmDelete.title })}
          confirmLabel={t("quiz.delete")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          loading={manager.deletePending}
          onConfirm={() => manager.confirmDeleteQuiz(manager.confirmDelete!.id)}
          onCancel={() => manager.setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
