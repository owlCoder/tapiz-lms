import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SyllabusWeek } from "@tapizlabs/sdk/syllabus";
import { ConfirmDialog, EmptyState, Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useDeleteSyllabusWeek, useSyllabusWeeks } from "../hooks/useSyllabus";
import { SyllabusWeekForm } from "./SyllabusWeekForm";
import { SyllabusWeekList } from "./SyllabusWeekList";

interface AssistantSyllabusPanelProps {
  subjectId: number;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function AssistantSyllabusPanel({ subjectId, createOpen, onCreateOpenChange }: AssistantSyllabusPanelProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();

  const [internalShowForm, setInternalShowForm] = useState(false);
  const [editWeek, setEditWeek] = useState<SyllabusWeek | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SyllabusWeek | null>(null);

  const { data: weeks = [], isLoading } = useSyllabusWeeks(subjectId);
  const { mutate: deleteWeek, isPending: deleting } = useDeleteSyllabusWeek(subjectId);
  const showForm = createOpen ?? internalShowForm;
  const setShowForm = onCreateOpenChange ?? setInternalShowForm;

  const suggestedWeekNumber = useMemo(
    () => (weeks.length > 0 ? Math.max(...weeks.map((w) => w.weekNumber)) + 1 : 1),
    [weeks],
  );

  const handleDeleteConfirm = () => {
    if (!confirmDelete) return;
    deleteWeek(confirmDelete.id, {
      onSuccess: () => {
        showToast(t("syllabus.deleteSuccess"), true);
        setConfirmDelete(null);
      },
      onError: () => {
        showToast(t("syllabus.deleteError"), false);
        setConfirmDelete(null);
      },
    });
  };

  return (
    <div className="space-y-5">
      <SyllabusWeekForm
        subjectId={subjectId}
        week={editWeek}
        suggestedWeekNumber={suggestedWeekNumber}
        isOpen={showForm || editWeek !== null}
        onDone={(ok) => {
          const wasEdit = editWeek !== null;
          setShowForm(false);
          setEditWeek(null);
          if (ok) showToast(wasEdit ? t("syllabus.updateSuccess") : t("syllabus.createSuccess"), true);
        }}
      />

      {isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      )}

      {!isLoading && weeks.length === 0 && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.Book size={22} />} message={t("syllabus.empty")} />
        </Surface>
      )}

      {weeks.length > 0 && (
        <SyllabusWeekList
          subjectId={subjectId}
          weeks={weeks}
          onEdit={(week) => { setShowForm(false); setEditWeek(week); }}
          onDelete={setConfirmDelete}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("syllabus.deleteTitle")}
          description={t("syllabus.deleteDesc", { week: confirmDelete.weekNumber })}
          confirmLabel={t("syllabus.delete")}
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
