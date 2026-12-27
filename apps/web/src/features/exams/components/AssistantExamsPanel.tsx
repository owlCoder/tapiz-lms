import { useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { ExamTerm } from "@tapizlabs/sdk/exams";
import { Button, Calendar, ConfirmDialog, EmptyState, Plus, StatusBadge, Trash } from "@tapizlabs/ui";
import { ListDetail } from "../../../shared/components/ui/ListDetail";
import { SelectList } from "../../../shared/components/ui/SelectList";
import { formatDateTime } from "../../../utils/date";
import { useToast } from "../../../shared/hooks/useToast";
import { useDeleteExamTerm, useExamTerms } from "../hooks/useExams";
import { ExamTermForm } from "./ExamTermForm";
import { ExamTermDetail } from "./ExamTermDetail";

interface AssistantExamsPanelProps {
  subjectId: number;
  subjectName: string;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function AssistantExamsPanel({ subjectId, subjectName, createOpen, onCreateOpenChange }: AssistantExamsPanelProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();

  const [internalShowForm, setInternalShowForm] = useState(false);
  const [editTerm, setEditTerm] = useState<ExamTerm | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ExamTerm | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: terms = [], isLoading } = useExamTerms(subjectId);
  const { mutate: deleteTerm, isPending: deleting } = useDeleteExamTerm(subjectId);
  const showForm = createOpen ?? internalShowForm;
  const setShowForm = onCreateOpenChange ?? setInternalShowForm;

  // On a wide screen the first term is open from the start.
  const shown = terms.find((term) => term.id === selectedId) ?? terms[0] ?? null;

  const handleDeleteConfirm = () => {
    if (!confirmDelete) return;
    deleteTerm(confirmDelete.id, {
      onSuccess: () => {
        showToast(t("exams.deleteSuccess"), true);
        setConfirmDelete(null);
        setSelectedId(null);
      },
      onError: () => {
        showToast(t("exams.deleteError"), false);
        setConfirmDelete(null);
      },
    });
  };

  return (
    <div className="space-y-4">
      <ExamTermForm
        subjectId={subjectId}
        term={editTerm}
        isOpen={showForm || editTerm !== null}
        onDone={(ok) => {
          const wasEdit = editTerm !== null;
          setShowForm(false);
          setEditTerm(null);
          if (ok) showToast(wasEdit ? t("exams.updateSuccess") : t("exams.createSuccess"), true);
        }}
      />

      {isLoading ? (
        <PageLoadingState />
      ) : !shown ? (
        <EmptyState
          size="large"
          icon={<Calendar />}
          title={t("exams.emptyTitle")}
          description={t("exams.emptyBody")}
          action={<Button variant="primary" icon={<Plus size={15} />} onClick={() => setShowForm(true)}>{t("exams.newTerm")}</Button>}
        />
      ) : (
        <ListDetail
          chosen={selectedId !== null}
          list={(
            <SelectList
              items={terms.map((term) => ({
                id: term.id,
                title: term.name,
                meta: formatDateTime(term.examAt),
                badge: new Date(term.examAt) < new Date() ? <StatusBadge variant="inactive" label={t("exams.card.closed")} /> : undefined,
              }))}
              selectedId={shown.id}
              onSelect={setSelectedId}
            />
          )}
          detail={(
            <ExamTermDetail
              key={shown.id}
              term={shown}
              subjectName={subjectName}
              onBack={() => setSelectedId(null)}
              onEdit={() => { setShowForm(false); setEditTerm(shown); }}
              onDelete={() => setConfirmDelete(shown)}
            />
          )}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("exams.deleteTitle")}
          description={t("exams.deleteDesc")}
          confirmLabel={t("exams.delete")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          loading={deleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
