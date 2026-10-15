import { useMemo, useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { SyllabusWeek } from "@tapizlabs/sdk/syllabus";
import { ConfirmDialog, EmptyState, Surface } from "@tapizlabs/ui";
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
        <PageLoadingState />
      )}

      {!isLoading && weeks.length === 0 && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState glyph="knowledge" icon={<Icon.Book size={22} />} title={t("syllabus.emptyTitle")} description={t("syllabus.emptyBody")} size="large" surface={false} />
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
