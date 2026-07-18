import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { PracticalActivityDetail } from "./PracticalActivityDetail";
import {
  PracticalActivitiesEmptyState,
  PracticalActivityForm,
  PracticalActivityListSkeleton,
  PracticalActivityRow,
  type PracticalActivityListProps,
  usePracticalActivityListManager,
} from "./practical-activity-list";

export function PracticalActivityList({ subjectId, initialActivityId }: PracticalActivityListProps) {
  const { t } = useTranslation("knowledge");
  const manager = usePracticalActivityListManager({ subjectId, initialActivityId });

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
        {activity && (
          <PracticalActivityDetail
            activityId={manager.selectedId}
            subjectId={subjectId}
            autoOpenSubmissions={manager.selectedId === manager.autoOpenSubmissionsId}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        {!manager.formMode && (
          <Button size="sm" icon={<Icon.Plus size={15} />} onClick={manager.openCreate}>
            {t("practical.new")}
          </Button>
        )}
      </div>

      {manager.formMode && (
        <PracticalActivityForm
          isOpen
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
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {manager.activities.map((activity, index) => (
            <PracticalActivityRow
              key={activity.id}
              activity={activity}
              index={index + 1}
              isEditLoading={manager.loadingEditId === activity.id}
              onOpen={() => manager.setSelectedId(activity.id)}
              onGrade={() => manager.openGrading(activity.id)}
              onEdit={() => void manager.openEdit(activity.id)}
              onDelete={() => manager.setConfirmDelete(activity)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

