import { useTranslation } from "react-i18next";
import { Button, ConfirmDialog, EmptyState, FileUpload, Plus, Trash } from "@tapizlabs/ui";
import { ListDetail } from "../../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { SelectList } from "../../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { PracticalActivityDetail } from "./PracticalActivityDetail";
import {
  PracticalActivityForm,
  type PracticalActivityListProps,
  usePracticalActivityListManager,
} from "./practical-activity-list";

export function PracticalWorkspace({ subjectId, initialActivityId }: PracticalActivityListProps) {
  const { t } = useTranslation("knowledge");
  const manager = usePracticalActivityListManager({ subjectId, initialActivityId });
  // On a wide screen the first activity is open from the start.
  const shown = manager.activities.find((activity) => activity.id === manager.selectedId) ?? manager.activities[0] ?? null;

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("tabs.practical")}>
        <Button icon={<Plus size={15} />} onClick={manager.openCreate}>{t("practical.new")}</Button>
      </ScreenTitle>

      {manager.isLoading ? <PageLoadingState /> : !shown ? (
        <EmptyState icon={<FileUpload />} title={t("practical.empty")} />
      ) : (
        <ListDetail
          chosen={manager.selectedId !== null}
          list={(
            <SelectList
              items={manager.activities.map((activity) => ({
                id: activity.id,
                title: activity.title,
                meta: t("practical.submissions", { count: activity.submissionCount }),
              }))}
              selectedId={shown.id}
              onSelect={manager.setSelectedId}
              search={{ placeholder: t("practical.search"), noMatches: t("practical.noMatches") }}
            />
          )}
          detail={(
            <PracticalActivityDetail
              key={shown.id}
              summary={shown}
              subjectId={subjectId}
              loadingEdit={manager.loadingEditId === shown.id}
              onBack={() => manager.setSelectedId(null)}
              onEdit={() => void manager.openEdit(shown.id)}
              onDelete={() => manager.setConfirmDelete(shown)}
            />
          )}
        />
      )}

      {manager.formMode && (
        <PracticalActivityForm
          mode={manager.formMode}
          form={manager.form}
          isPending={manager.isFormPending}
          canSubmit={manager.hasFormTitle}
          onChange={manager.setForm}
          onCancel={manager.cancelForm}
          onSubmit={manager.submitForm}
        />
      )}

      {manager.confirmDelete && (
        <ConfirmDialog
          title={t("practical.deleteTitle")}
          description={t("practical.deleteDesc", { name: manager.confirmDelete.title })}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Trash size={20} className="text-warn" />}
          loading={manager.isDeletePending}
          onConfirm={manager.confirmDeleteActivity}
          onCancel={() => manager.setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
