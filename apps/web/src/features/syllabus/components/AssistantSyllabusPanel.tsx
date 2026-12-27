import { useState } from "react";
import type { SyllabusWeek } from "@tapizlabs/sdk/syllabus";
import { Book, Button, ConfirmDialog, EmptyState, Panel, Plus, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../../shared/hooks/useToast";
import { useDeleteSyllabusWeek, useSyllabusWeeks } from "../hooks/useSyllabus";
import { SyllabusWeekDialog } from "./SyllabusWeekDialog";
import { SyllabusWeekList } from "./SyllabusWeekList";

interface AssistantSyllabusPanelProps {
  subjectId: number;
  subjectName: string;
}

/** The work plan of one subject, week by week. */
export function AssistantSyllabusPanel({ subjectId, subjectName }: AssistantSyllabusPanelProps) {
  const { t } = useNamespace("subjects");
  const { showToast } = useToast();
  const { data: weeks = [], isLoading } = useSyllabusWeeks(subjectId);
  const { mutate: deleteWeek, isPending: deleting } = useDeleteSyllabusWeek(subjectId);
  /** `"new"` for a new week, a week to change it, `null` when closed. */
  const [editing, setEditing] = useState<SyllabusWeek | "new" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SyllabusWeek | null>(null);

  const ordered = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber);
  const nextNumber = Math.max(0, ...weeks.map((w) => w.weekNumber)) + 1;
  const add = <Button variant="primary" icon={<Plus size={16} />} onClick={() => setEditing("new")}>{t("syllabus.newWeek")}</Button>;

  const remove = () => {
    if (!confirmDelete) return;
    deleteWeek(confirmDelete.id, {
      onSuccess: () => showToast(t("syllabus.deleteSuccess"), true),
      onError: () => showToast(t("syllabus.deleteError"), false),
      onSettled: () => setConfirmDelete(null),
    });
  };

  return (
    <>
      <ScreenTitle
        title={t("syllabusPage.title")}
        subtitle={isLoading ? subjectName : `${subjectName} · ${t("syllabusPage.weekCount", { count: weeks.length })}`}
      >
        {add}
      </ScreenTitle>

      {isLoading ? (
        <PageLoadingState />
      ) : weeks.length === 0 ? (
        <EmptyState size="large" icon={<Book />} title={t("syllabus.emptyTitle")} description={t("syllabus.emptyBody")} action={add} />
      ) : (
        <div data-help="list">
          <Panel title={t("syllabusPage.panelTitle")} icon={<Book size={17} />} count={weeks.length}>
            <div className="border-t border-(--tapiz-card-border)">
              <SyllabusWeekList subjectId={subjectId} weeks={ordered} onEdit={setEditing} onDelete={setConfirmDelete} />
            </div>
          </Panel>
        </div>
      )}

      {editing !== null && (
        <SyllabusWeekDialog
          subjectId={subjectId}
          week={editing === "new" ? null : editing}
          suggestedWeekNumber={Math.min(nextNumber, 52)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            showToast(t(editing === "new" ? "syllabus.createSuccess" : "syllabus.updateSuccess"), true);
            setEditing(null);
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("syllabus.deleteTitle")}
          description={t("syllabus.deleteDesc", { week: confirmDelete.weekNumber })}
          confirmLabel={t("syllabus.delete")}
          danger
          icon={<Trash size={16} />}
          loading={deleting}
          onConfirm={remove}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </>
  );
}
