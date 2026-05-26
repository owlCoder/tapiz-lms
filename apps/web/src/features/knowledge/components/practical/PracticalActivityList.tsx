import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../../../shared/components/icons";
import { PracticalActivityDetail } from "./PracticalActivityDetail";
import {
  PracticalActivitiesEmptyState,
  PracticalActivityForm,
  PracticalActivityListSkeleton,
  PracticalActivityRow,
  type PracticalActivityListProps,
  usePracticalActivityListManager,
} from "./practical-activity-list";

export function PracticalActivityList({ subjectId }: PracticalActivityListProps) {
  const { t } = useTranslation("knowledge");
  const manager = usePracticalActivityListManager({ subjectId });

  if (manager.isLoading) return <PracticalActivityListSkeleton />;

  if (manager.selectedId) {
    const activity = manager.activities.find((item) => item.id === manager.selectedId);
    return (
      <div className="space-y-4">
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon.ChevronLeft size={13} />}
          onClick={() => manager.setSelectedId(null)}
        >
          {t("practical.allActivities")}
        </Button>
        {activity && <PracticalActivityDetail activityId={manager.selectedId} subjectId={subjectId} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--color-txt-2)]">
          {t("practical.title", { count: manager.activities.length })}
        </h3>
        {!manager.formMode && (
          <Button icon={<Icon.Plus size={15} />} onClick={manager.openCreate}>
            {t("practical.new")}
          </Button>
        )}
      </div>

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
          icon={<Icon.Trash size={16} />}
          loading={manager.isDeletePending}
          onConfirm={manager.confirmDeleteActivity}
          onCancel={() => manager.setConfirmDelete(null)}
        />
      )}

      {manager.activities.length === 0 && !manager.formMode ? (
        <PracticalActivitiesEmptyState />
      ) : (
        <div className="space-y-2">
          {manager.activities.map((activity) => (
            <PracticalActivityRow
              key={activity.id}
              activity={activity}
              isEditLoading={manager.loadingEditId === activity.id}
              onOpen={() => manager.setSelectedId(activity.id)}
              onEdit={() => void manager.openEdit(activity.id)}
              onDelete={() => manager.setConfirmDelete(activity)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
