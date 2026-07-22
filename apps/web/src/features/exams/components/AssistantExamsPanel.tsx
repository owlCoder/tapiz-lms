import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExamTerm } from "@tapizlabs/sdk/exams";
import { ConfirmDialog, EmptyState, Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useDeleteExamTerm, useExamTerms } from "../hooks/useExams";
import { ExamTermForm } from "./ExamTermForm";
import { ExamTermCard } from "./ExamTermCard";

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

  const { data: terms = [], isLoading } = useExamTerms(subjectId);
  const { mutate: deleteTerm, isPending: deleting } = useDeleteExamTerm(subjectId);
  const showForm = createOpen ?? internalShowForm;
  const setShowForm = onCreateOpenChange ?? setInternalShowForm;

  const handleDeleteConfirm = () => {
    if (!confirmDelete) return;
    deleteTerm(confirmDelete.id, {
      onSuccess: () => {
        showToast(t("exams.deleteSuccess"), true);
        setConfirmDelete(null);
      },
      onError: () => {
        showToast(t("exams.deleteError"), false);
        setConfirmDelete(null);
      },
    });
  };

  return (
    <div className="space-y-5">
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

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      )}

      {!isLoading && terms.length === 0 && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.Calendar size={22} />} message={t("exams.empty")} />
        </Surface>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {terms.map((term) => (
          <ExamTermCard
            key={term.id}
            term={term}
            subjectName={subjectName}
            onEdit={() => { setShowForm(false); setEditTerm(term); }}
            onDelete={() => setConfirmDelete(term)}
          />
        ))}
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t("exams.deleteTitle")}
          description={t("exams.deleteDesc")}
          confirmLabel={t("exams.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
