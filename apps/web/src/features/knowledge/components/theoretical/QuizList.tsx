import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { BarChart, CheckSquare, Plus, Trash } from "@tapizlabs/ui";
import { QuizResults } from "./QuizResults";
import { SkeletonQuizList } from "./SkeletonQuizList";
import { QuizInlineForm } from "./QuizInlineForm";
import { QuizListItem, useQuizListManager } from "./quiz-list";

interface Props {
  subjectId: number;
}

const PANEL_CLOSE_DELAY_MS = 220;

export function QuizList({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const manager = useQuizListManager({ subjectId, duplicatePrefix: "Kopija - " });
  const [isResultsPanelOpen, setIsResultsPanelOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedResultsQuiz = manager.viewResultsId
    ? manager.quizzes.find((item) => item.id === manager.viewResultsId) ?? null
    : null;

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const closeResultsPanel = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    setIsResultsPanelOpen(false);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      manager.setViewResultsId(null);
    }, PANEL_CLOSE_DELAY_MS);
  };

  if (manager.isLoading) return <SkeletonQuizList />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        {!manager.formMode && (
          <Button size="sm" icon={<Plus size={15} />} onClick={manager.openCreate}>
            {t("quiz.new")}
          </Button>
        )}
      </div>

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

      {manager.quizzes.length === 0 && !manager.formMode ? (
        <div className="py-10 text-center rounded-lg border border-dashed border-border-hi">
          <CheckSquare size={24} className="mx-auto mb-2 text-txt-4" />
          <p className="text-sm text-txt-3">{t("quiz.emptyAssistant")}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {manager.quizzes.map((quiz, index) => (
              <QuizListItem
                key={quiz.id}
                quiz={quiz}
                index={(manager.page - 1) * manager.PAGE_SIZE + index + 1}
                t={t}
                loadingEdit={manager.loadingEditId === quiz.id}
                loadingDuplicate={manager.loadingDupId === quiz.id}
                onViewResults={(id) => {
                  if (closeTimerRef.current) {
                    clearTimeout(closeTimerRef.current);
                    closeTimerRef.current = null;
                  }
                  manager.setViewResultsId(id);
                  setIsResultsPanelOpen(true);
                }}
                onEdit={manager.openEdit}
                onDuplicate={manager.openDuplicate}
                onDelete={manager.setConfirmDelete}
              />
            ))}
          </div>
          <Pagination page={manager.page} totalPages={manager.totalPages} onChange={manager.setPage} totalItems={manager.totalQuizzes} pageSize={manager.PAGE_SIZE} />
        </>
      )}

      {manager.confirmDelete && (
        <ConfirmDialog
          title={t("quiz.deleteTitle")}
          description={t("quiz.deleteDesc", { name: manager.confirmDelete.title })}
          confirmLabel={t("quiz.delete")}
          danger
          icon={<Trash size={16} />}
          loading={manager.deletePending}
          onConfirm={() => manager.confirmDeleteQuiz(manager.confirmDelete!.id)}
          onCancel={() => manager.setConfirmDelete(null)}
        />
      )}

      {selectedResultsQuiz && (
        <SidePanel
          isOpen={isResultsPanelOpen}
          onClose={closeResultsPanel}
          title={selectedResultsQuiz.title}
          icon={<BarChart size={18} className="text-primary-300" />}
          closeLabel={t("quiz.cancel")}
        >
          <QuizResults
            quizId={selectedResultsQuiz.id}
            quizTitle={selectedResultsQuiz.title}
            quizStatus={selectedResultsQuiz.status}
            inPanel
          />
        </SidePanel>
      )}
    </div>
  );
}
